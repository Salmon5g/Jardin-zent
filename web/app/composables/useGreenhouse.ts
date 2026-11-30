import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import type {
  ConditionStatus,
  ConnectionType,
  EnvironmentalReading,
  GreenhouseAlert,
  GreenhouseSettings,
  SensorDevice,
  WateringSchedule
} from '#shared/types/greenhouse'
import { ensureOptionalAnonymousAuth, getFirebaseClient } from '~/utils/firebase'

const LEGACY_STORAGE_KEY = 'jardin-zent-state-v1'
const STORAGE_KEY = 'jardin-zent-state-v2'

export type FirestoreSyncStatus = 'local' | 'connecting' | 'connected' | 'error'

export interface NextWateringInfo {
  schedule: WateringSchedule
  nextDate: Date
  dayLabel: string
  countdown: string
}

interface PersistedState {
  settings: GreenhouseSettings
  schedules: WateringSchedule[]
  sensor: SensorDevice
  readings: EnvironmentalReading[]
  alerts: GreenhouseAlert[]
}

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export function getNextWateringSchedule(schedules: WateringSchedule[], now = new Date()): NextWateringInfo | null {
  let best: { schedule: WateringSchedule; nextDate: Date } | null = null

  for (const schedule of schedules) {
    if (!schedule.enabled || schedule.daysOfWeek.length === 0) continue
    const [hhRaw, mmRaw] = schedule.time.split(':')
    const hours = Number(hhRaw)
    const minutes = Number(mmRaw)
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) continue

    for (let offset = 0; offset <= 7; offset++) {
      const candidate = new Date(now)
      candidate.setDate(now.getDate() + offset)
      candidate.setHours(hours, minutes, 0, 0)

      if (!schedule.daysOfWeek.includes(candidate.getDay())) continue
      if (candidate.getTime() <= now.getTime()) continue

      if (!best || candidate.getTime() < best.nextDate.getTime()) {
        best = { schedule, nextDate: candidate }
      }
      break
    }
  }

  if (!best) return null

  const diffMinutes = Math.max(0, Math.round((best.nextDate.getTime() - now.getTime()) / 60000))
  const days = Math.floor(diffMinutes / (60 * 24))
  const hours = Math.floor((diffMinutes % (60 * 24)) / 60)
  const mins = diffMinutes % 60

  let countdown = 'en menos de 1 min'
  if (days > 0) {
    countdown = `en ${days} d ${hours} h`
  } else if (hours > 0) {
    countdown = `en ${hours} h ${mins} min`
  } else if (mins > 0) {
    countdown = `en ${mins} min`
  }

  const isToday = best.nextDate.toDateString() === now.toDateString()
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  const isTomorrow = best.nextDate.toDateString() === tomorrow.toDateString()
  const dayLabel = isToday ? 'Hoy' : isTomorrow ? 'Mañana' : DAY_NAMES[best.nextDate.getDay()] || ''

  return {
    schedule: best.schedule,
    nextDate: best.nextDate,
    dayLabel,
    countdown
  }
}

function defaultState(): PersistedState {
  const nowIso = new Date().toISOString()

  return {
    settings: {
      humidityTarget: 80,
      humidityMin: 75,
      humidityMax: 85,
      historyIntervalMinutes: 60,
      staleThresholdSeconds: 120,
      updatedAt: nowIso
    },
    schedules: [],
    sensor: {
      id: 'sensor-principal',
      name: 'Invernadero Principal — Zona A',
      hardwareModel: 'HW-390 Capacitive v2.0.0',
      boardModel: 'NodeMCU ESP8266',
      sensorKind: 'soil-capacitive',
      connectionType: 'wifi',
      status: 'offline',
      lastReading: null,
      lastSeenAt: null,
      lastError: null
    },
    readings: [],
    alerts: []
  }
}

export function evaluateHumidityCondition(
  humidity: number,
  settings: GreenhouseSettings
): { status: ConditionStatus; reasons: string[]; advice: string } {
  const reasons: string[] = []
  let critical = false

  if (humidity < settings.humidityMin) {
    reasons.push(`Humedad baja (${humidity.toFixed(1)} %, mínimo ${settings.humidityMin} %)`)
    if (humidity < settings.humidityMin - 15) critical = true
  } else if (humidity > settings.humidityMax) {
    reasons.push(`Humedad alta (${humidity.toFixed(1)} %, máximo ${settings.humidityMax} %)`)
    if (humidity > settings.humidityMax + 10) critical = true
  }

  if (reasons.length === 0) {
    return {
      status: 'optimal',
      reasons: [],
      advice: `Humedad dentro del rango óptimo (${settings.humidityMin} % – ${settings.humidityMax} %). Mantener el calendario de riego actual.`
    }
  }

  const advice =
    humidity < settings.humidityMin
      ? 'Recomendación: aplicar riego ligero o nebulización para acercar la humedad al objetivo.'
      : 'Recomendación: mejorar ventilación y drenaje para evitar exceso de humedad y aparición de hongos.'

  return {
    status: critical ? 'critical' : 'warning',
    reasons,
    advice
  }
}

let firestoreListenersAttached = false
let alertsSnapshotInitialized = false
const seenAlertIds = new Set<string>()

function sendBrowserNotification(message: string) {
  if (import.meta.client && 'Notification' in window && Notification.permission === 'granted') {
    new Notification('Jardín Zent', { body: message })
  }
}

export function useGreenhouse() {
  const initial = defaultState()
  const hydrated = useState<boolean>('greenhouse-hydrated', () => false)
  const dbStatus = useState<FirestoreSyncStatus>('greenhouse-db-status', () => 'local')
  const dbError = useState<string | null>('greenhouse-db-error', () => null)
  const dbProjectId = useState<string>('greenhouse-db-project', () => '')

  const settings = useState<GreenhouseSettings>('greenhouse-settings', () => initial.settings)
  const schedules = useState<WateringSchedule[]>('greenhouse-schedules', () => initial.schedules)
  const sensor = useState<SensorDevice>('greenhouse-sensor', () => initial.sensor)
  const readings = useState<EnvironmentalReading[]>('greenhouse-readings', () => initial.readings)
  const alerts = useState<GreenhouseAlert[]>('greenhouse-alerts', () => initial.alerts)

  function persistLocal() {
    if (!import.meta.client) return
    const payload: PersistedState = {
      settings: settings.value,
      schedules: schedules.value,
      sensor: sensor.value,
      readings: readings.value.slice(-120),
      alerts: alerts.value.slice(0, 40)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }

  async function syncWrite(operation: () => Promise<void>) {
    if (!import.meta.client) return
    const { db } = getFirebaseClient()
    if (!db) return
    try {
      await ensureOptionalAnonymousAuth()
      await operation()
      if (dbStatus.value !== 'connected') {
        dbStatus.value = 'connected'
        dbError.value = null
      }
    } catch (err) {
      dbStatus.value = 'error'
      dbError.value = err instanceof Error ? err.message : 'Error escribiendo en Firestore.'
    }
  }

  async function refreshServerSettingsCache() {
    if (!import.meta.client) return
    try {
      await $fetch('/api/settings/refresh', {
        method: 'POST',
        body: {
          humidityMin: settings.value.humidityMin,
          humidityMax: settings.value.humidityMax,
          historyIntervalMinutes: settings.value.historyIntervalMinutes
        }
      })
    } catch {
      // No bloquea la UI si el servidor se está reiniciando.
    }
  }

  async function connectFirestore() {
    if (!import.meta.client || firestoreListenersAttached) return

    const { db, configured, projectId } = getFirebaseClient()
    if (!configured || !db) {
      dbStatus.value = 'local'
      return
    }

    firestoreListenersAttached = true
    dbStatus.value = 'connecting'
    dbProjectId.value = projectId

    await ensureOptionalAnonymousAuth()

    const onFirestoreError = (err: Error) => {
      dbStatus.value = 'error'
      dbError.value = err.message
    }

    onSnapshot(
      doc(db, 'settings', 'greenhouse'),
      (snap) => {
        dbStatus.value = 'connected'
        dbError.value = null
        if (snap.exists()) {
          const data = snap.data() as Partial<GreenhouseSettings>
          settings.value = {
            humidityTarget: typeof data.humidityTarget === 'number' ? data.humidityTarget : settings.value.humidityTarget,
            humidityMin: typeof data.humidityMin === 'number' ? data.humidityMin : settings.value.humidityMin,
            humidityMax: typeof data.humidityMax === 'number' ? data.humidityMax : settings.value.humidityMax,
            historyIntervalMinutes:
              typeof data.historyIntervalMinutes === 'number'
                ? data.historyIntervalMinutes
                : settings.value.historyIntervalMinutes,
            staleThresholdSeconds:
              typeof data.staleThresholdSeconds === 'number'
                ? data.staleThresholdSeconds
                : settings.value.staleThresholdSeconds,
            updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : settings.value.updatedAt
          }
          persistLocal()
        } else {
          void syncWrite(() => setDoc(doc(db, 'settings', 'greenhouse'), settings.value))
        }
      },
      onFirestoreError
    )

    onSnapshot(
      doc(db, 'sensors', sensor.value.id),
      (snap) => {
        dbStatus.value = 'connected'
        if (snap.exists()) {
          const raw = snap.data() as Partial<SensorDevice>
          sensor.value = {
            ...sensor.value,
            ...raw,
            connectionType: raw.connectionType === 'bluetooth' ? 'bluetooth' : 'wifi',
            id: snap.id
          }
          checkStaleSensor()
          persistLocal()
        } else {
          void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), sensor.value))
        }
      },
      onFirestoreError
    )

    onSnapshot(
      collection(db, 'wateringSchedules'),
      (snap) => {
        dbStatus.value = 'connected'
        const list: WateringSchedule[] = snap.docs
          .map((d) => ({ ...(d.data() as Omit<WateringSchedule, 'id'>), id: d.id }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        schedules.value = list
        persistLocal()
      },
      onFirestoreError
    )

    onSnapshot(
      query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(120)),
      (snap) => {
        dbStatus.value = 'connected'
        const hardwareOnly: EnvironmentalReading[] = snap.docs
          .map((d) => ({ ...(d.data() as Omit<EnvironmentalReading, 'id'>), id: d.id }))
          .filter((item) => item.source === 'hardware')
          .reverse()
        readings.value = hardwareOnly
        persistLocal()
      },
      onFirestoreError
    )

    onSnapshot(
      query(collection(db, 'alerts'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        dbStatus.value = 'connected'
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<GreenhouseAlert, 'id'>), id: d.id }))
          .filter((a) => (a.type as string) !== 'temperature')

        if (!alertsSnapshotInitialized) {
          list.forEach((a) => seenAlertIds.add(a.id))
          alertsSnapshotInitialized = true
        } else {
          for (const item of list) {
            if (!seenAlertIds.has(item.id)) {
              seenAlertIds.add(item.id)
              if (!item.acknowledged) {
                sendBrowserNotification(item.message)
              }
            }
          }
        }

        alerts.value = list
        persistLocal()
      },
      onFirestoreError
    )
  }

  function hydrate() {
    if (!import.meta.client || hydrated.value) return
    hydrated.value = true

    localStorage.removeItem(LEGACY_STORAGE_KEY)

    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>
        if (parsed.settings) settings.value = { ...settings.value, ...parsed.settings }
        if (Array.isArray(parsed.schedules)) schedules.value = parsed.schedules
        if (parsed.sensor) sensor.value = { ...sensor.value, ...parsed.sensor }
        if (Array.isArray(parsed.readings)) {
          readings.value = parsed.readings.filter((r) => r.source === 'hardware')
        }
        if (Array.isArray(parsed.alerts)) alerts.value = parsed.alerts
      }
    } catch {
      // Si el almacenamiento local está dañado, se inicia limpio.
    }

    void connectFirestore()
  }

  function pushAlert(alert: Omit<GreenhouseAlert, 'id' | 'acknowledged' | 'createdAt'>) {
    const newAlert: GreenhouseAlert = {
      ...alert,
      id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      acknowledged: false,
      createdAt: new Date().toISOString()
    }
    seenAlertIds.add(newAlert.id)
    alerts.value = [newAlert, ...alerts.value].slice(0, 40)
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      const { id, ...rest } = newAlert
      void syncWrite(() => setDoc(doc(db, 'alerts', id), rest))
    }

    sendBrowserNotification(alert.message)
  }

  function acknowledgeAlert(id: string) {
    alerts.value = alerts.value.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => updateDoc(doc(db, 'alerts', id), { acknowledged: true }))
    }
  }

  function acknowledgeAllAlerts() {
    const unreadIds = alerts.value.filter((a) => !a.acknowledged).map((a) => a.id)
    if (unreadIds.length === 0) return

    alerts.value = alerts.value.map((a) => ({ ...a, acknowledged: true }))
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(async () => {
        await Promise.all(unreadIds.map((id) => updateDoc(doc(db, 'alerts', id), { acknowledged: true })))
      })
    }
  }

  function updateSettings(partial: Partial<Omit<GreenhouseSettings, 'updatedAt'>>) {
    const next: GreenhouseSettings = {
      ...settings.value,
      ...partial,
      updatedAt: new Date().toISOString()
    }
    settings.value = next
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'settings', 'greenhouse'), next, { merge: true }))
    }
    void refreshServerSettingsCache()
  }

  function updateSensorMetadata(name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    sensor.value = {
      ...sensor.value,
      name: trimmed
    }
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), { name: trimmed }, { merge: true }))
    }
  }

  function addOrUpdateSchedule(input: {
    id?: string
    label: string
    daysOfWeek: number[]
    time: string
    enabled: boolean
    notes: string
  }) {
    const nowIso = new Date().toISOString()
    const { db } = getFirebaseClient()

    if (input.id) {
      let updatedItem: WateringSchedule | undefined
      schedules.value = schedules.value.map((item) => {
        if (item.id !== input.id) return item
        updatedItem = {
          ...item,
          label: input.label,
          daysOfWeek: [...input.daysOfWeek].sort(),
          time: input.time,
          enabled: input.enabled,
          notes: input.notes,
          updatedAt: nowIso
        }
        return updatedItem
      })
      if (db && updatedItem) {
        const { id, ...rest } = updatedItem
        void syncWrite(() => setDoc(doc(db, 'wateringSchedules', id), rest, { merge: true }))
      }
    } else {
      const createdItem: WateringSchedule = {
        id: `sch-${Date.now()}`,
        label: input.label,
        daysOfWeek: [...input.daysOfWeek].sort(),
        time: input.time,
        enabled: input.enabled,
        notes: input.notes,
        lastTriggeredAt: null,
        createdAt: nowIso,
        updatedAt: nowIso
      }
      schedules.value = [createdItem, ...schedules.value]
      if (db) {
        const { id, ...rest } = createdItem
        void syncWrite(() => setDoc(doc(db, 'wateringSchedules', id), rest))
      }
    }
    persistLocal()
  }

  function toggleSchedule(id: string) {
    const nowIso = new Date().toISOString()
    let nextEnabled: boolean | undefined
    schedules.value = schedules.value.map((item) => {
      if (item.id !== id) return item
      nextEnabled = !item.enabled
      return { ...item, enabled: nextEnabled, updatedAt: nowIso }
    })
    persistLocal()

    const { db } = getFirebaseClient()
    if (db && typeof nextEnabled === 'boolean') {
      void syncWrite(() => updateDoc(doc(db, 'wateringSchedules', id), { enabled: nextEnabled, updatedAt: nowIso }))
    }
  }

  function deleteSchedule(id: string) {
    schedules.value = schedules.value.filter((item) => item.id !== id)
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => deleteDoc(doc(db, 'wateringSchedules', id)))
    }
  }

  function checkWateringReminders() {
    const now = new Date()
    const currentDay = now.getDay()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const currentTime = `${hh}:${mm}`
    const todayKey = now.toISOString().slice(0, 10)
    const { db } = getFirebaseClient()

    let changed = false
    schedules.value = schedules.value.map((item) => {
      if (!item.enabled) return item
      if (!item.daysOfWeek.includes(currentDay) || item.time !== currentTime) return item
      if (item.lastTriggeredAt && item.lastTriggeredAt.startsWith(todayKey)) return item

      changed = true
      const triggeredAt = now.toISOString()
      pushAlert({
        type: 'watering',
        severity: 'info',
        sensorId: null,
        scheduleId: item.id,
        message: `Hora de riego programada (${item.time}): ${item.label}.`
      })
      if (db) {
        void syncWrite(() => updateDoc(doc(db, 'wateringSchedules', item.id), { lastTriggeredAt: triggeredAt }))
      }
      return { ...item, lastTriggeredAt: triggeredAt }
    })

    if (changed) persistLocal()
  }

  function updateConnectionMode(connectionType: ConnectionType) {
    sensor.value = {
      ...sensor.value,
      connectionType
    }
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), sensor.value, { merge: true }))
    }
  }

  async function verifySensorConnection(): Promise<{ ok: boolean; detail: string }> {
    try {
      const res = await $fetch<{
        latest: { humidity: number; rawAdc?: number | null; recordedAt: string } | null
      }>('/api/readings')

      const latestTimestamp = sensor.value.lastSeenAt || res.latest?.recordedAt || null
      if (!latestTimestamp) {
        sensor.value = {
          ...sensor.value,
          status: 'offline',
          lastError: 'El servidor todavía no ha recibido lecturas desde el NodeMCU ESP8266.'
        }
        persistLocal()
        return { ok: false, detail: sensor.value.lastError! }
      }

      const ageSeconds = Math.round((Date.now() - new Date(latestTimestamp).getTime()) / 1000)
      if (ageSeconds > settings.value.staleThresholdSeconds) {
        sensor.value = {
          ...sensor.value,
          status: 'stale',
          lastError: `Última lectura recibida hace ${ageSeconds} segundos (supera el límite de ${settings.value.staleThresholdSeconds} s).`
        }
        persistLocal()
        return { ok: false, detail: sensor.value.lastError! }
      }

      if (res.latest) {
        sensor.value = {
          ...sensor.value,
          status: 'online',
          lastError: null,
          lastSeenAt: res.latest.recordedAt,
          lastReading: {
            humidity: res.latest.humidity,
            rawAdc: res.latest.rawAdc ?? null,
            recordedAt: res.latest.recordedAt
          }
        }
        persistLocal()
      }

      return {
        ok: true,
        detail: `Sensor físico en línea. Última lectura recibida hace ${Math.max(0, ageSeconds)} s.`
      }
    } catch {
      sensor.value = {
        ...sensor.value,
        status: 'error',
        lastError: 'No fue posible consultar el endpoint /api/readings del servidor.'
      }
      persistLocal()
      return { ok: false, detail: sensor.value.lastError! }
    }
  }

  function updateHistoryFrequency(minutes: number) {
    updateSettings({ historyIntervalMinutes: minutes })
  }

  function checkStaleSensor() {
    if (!sensor.value.lastSeenAt) {
      sensor.value = { ...sensor.value, status: 'offline' }
      return
    }
    const ageSeconds = (Date.now() - new Date(sensor.value.lastSeenAt).getTime()) / 1000
    if (ageSeconds > settings.value.staleThresholdSeconds) {
      sensor.value = {
        ...sensor.value,
        status: 'stale',
        lastError: `Datos sin actualizar hace más de ${Math.round(ageSeconds)} s.`
      }
      persistLocal()
    } else if (sensor.value.status !== 'online') {
      sensor.value = {
        ...sensor.value,
        status: 'online',
        lastError: null
      }
      persistLocal()
    }
  }

  return {
    dbStatus,
    dbError,
    dbProjectId,
    settings,
    schedules,
    sensor,
    readings,
    alerts,
    hydrate,
    pushAlert,
    acknowledgeAlert,
    acknowledgeAllAlerts,
    updateSettings,
    updateSensorMetadata,
    addOrUpdateSchedule,
    toggleSchedule,
    deleteSchedule,
    checkWateringReminders,
    updateConnectionMode,
    verifySensorConnection,
    updateHistoryFrequency,
    checkStaleSensor
  }
}
