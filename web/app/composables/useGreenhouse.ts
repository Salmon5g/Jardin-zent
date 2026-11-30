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

const STORAGE_KEY = 'jardin-zent-state-v1'

export type FirestoreSyncStatus = 'local' | 'connecting' | 'connected' | 'error'

interface PersistedState {
  settings: GreenhouseSettings
  schedules: WateringSchedule[]
  sensor: SensorDevice
  readings: EnvironmentalReading[]
  alerts: GreenhouseAlert[]
}

function buildInitialReadings(): EnvironmentalReading[] {
  const now = Date.now()
  const samples = [
    { hoursAgo: 6, humidity: 78.5, temperature: 19.4 },
    { hoursAgo: 5, humidity: 79.2, temperature: 20.1 },
    { hoursAgo: 4, humidity: 80.4, temperature: 21.3 },
    { hoursAgo: 3, humidity: 81.1, temperature: 22.4 },
    { hoursAgo: 2, humidity: 79.8, temperature: 22.8 },
    { hoursAgo: 1, humidity: 80.2, temperature: 21.9 },
    { hoursAgo: 0, humidity: 79.6, temperature: 21.2 }
  ]

  return samples.map((sample, index) => ({
    id: `seed-${index + 1}`,
    sensorId: 'sensor-principal',
    humidity: sample.humidity,
    temperature: sample.temperature,
    conditionStatus: 'optimal',
    source: 'simulated',
    intervalMinutes: 60,
    recordedAt: new Date(now - sample.hoursAgo * 60 * 60 * 1000).toISOString()
  }))
}

function defaultState(): PersistedState {
  const nowIso = new Date().toISOString()
  const initialReadings = buildInitialReadings()
  const latest = initialReadings[initialReadings.length - 1]!

  return {
    settings: {
      humidityTarget: 80,
      humidityMin: 75,
      humidityMax: 85,
      tempMin: 18,
      tempMax: 24,
      tempNightTarget: 18,
      tempDayTarget: 24,
      historyIntervalMinutes: 60,
      staleThresholdSeconds: 120,
      simulationEnabled: true,
      updatedAt: nowIso
    },
    schedules: [
      {
        id: 'sch-1',
        label: 'Riego matutino orquídeas',
        daysOfWeek: [1, 3, 5],
        time: '08:30',
        enabled: true,
        notes: 'Aplicar humedad pareja sin encharcar las raíces.',
        lastTriggeredAt: null,
        createdAt: nowIso,
        updatedAt: nowIso
      },
      {
        id: 'sch-2',
        label: 'Revisión de sustrato fin de semana',
        daysOfWeek: [6],
        time: '10:00',
        enabled: false,
        notes: 'Verificar ventilación y drenaje.',
        lastTriggeredAt: null,
        createdAt: nowIso,
        updatedAt: nowIso
      }
    ],
    sensor: {
      id: 'sensor-principal',
      name: 'Invernadero Principal — Zona A',
      hardwareModel: 'DHT22 (simulado)',
      boardModel: 'ESP32',
      connectionType: 'simulated',
      status: 'online',
      lastReading: {
        humidity: latest.humidity,
        temperature: latest.temperature,
        recordedAt: latest.recordedAt
      },
      lastSeenAt: latest.recordedAt,
      lastError: null
    },
    readings: initialReadings,
    alerts: []
  }
}

export function evaluateCondition(
  humidity: number,
  temperature: number,
  settings: GreenhouseSettings
): { status: ConditionStatus; reasons: string[]; advice: string } {
  const reasons: string[] = []
  let critical = false

  if (humidity < settings.humidityMin) {
    reasons.push(`Humedad baja (${humidity.toFixed(1)} %, mínimo ${settings.humidityMin} %)`)
    if (humidity < settings.humidityMin - 8) critical = true
  } else if (humidity > settings.humidityMax) {
    reasons.push(`Humedad alta (${humidity.toFixed(1)} %, máximo ${settings.humidityMax} %)`)
    if (humidity > settings.humidityMax + 8) critical = true
  }

  if (temperature < settings.tempMin) {
    reasons.push(`Temperatura baja (${temperature.toFixed(1)} °C, mínimo ${settings.tempMin} °C)`)
    if (temperature < settings.tempMin - 3) critical = true
  } else if (temperature > settings.tempMax) {
    reasons.push(`Temperatura alta (${temperature.toFixed(1)} °C, máximo ${settings.tempMax} °C)`)
    if (temperature > settings.tempMax + 3) critical = true
  }

  if (reasons.length === 0) {
    const hour = new Date().getHours()
    const isDay = hour >= 7 && hour < 20
    const advice = isDay
      ? 'Microclima diurno estable. Mantener ventilación suave y objetivo cercano a 80 % HR / 21–24 °C.'
      : 'Microclima nocturno estable. Temperatura fresca adecuada para el descanso de las orquídeas (18–20 °C).'
    return { status: 'optimal', reasons: [], advice }
  }

  const advice =
    humidity < settings.humidityMin
      ? 'Recomendación: aumentar humedad ambiental mediante nebulización o bandejas de agua.'
      : humidity > settings.humidityMax
        ? 'Recomendación: mejorar ventilación para evitar condensación y hongos.'
        : temperature > settings.tempMax
          ? 'Recomendación: ventilar y revisar malla sombra del invernadero.'
          : 'Recomendación: resguardar corrientes frías para evitar estrés térmico.'

  return {
    status: critical ? 'critical' : 'warning',
    reasons,
    advice
  }
}

let firestoreListenersAttached = false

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
          settings.value = { ...settings.value, ...(snap.data() as Partial<GreenhouseSettings>) }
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
          sensor.value = { ...sensor.value, ...(snap.data() as Partial<SensorDevice>), id: snap.id }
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
      query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(60)),
      (snap) => {
        dbStatus.value = 'connected'
        if (!snap.empty) {
          readings.value = snap.docs
            .map((d) => ({ ...(d.data() as Omit<EnvironmentalReading, 'id'>), id: d.id }))
            .reverse()
          persistLocal()
        }
      },
      onFirestoreError
    )

    onSnapshot(
      query(collection(db, 'alerts'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) => {
        dbStatus.value = 'connected'
        alerts.value = snap.docs.map((d) => ({ ...(d.data() as Omit<GreenhouseAlert, 'id'>), id: d.id }))
        persistLocal()
      },
      onFirestoreError
    )
  }

  function hydrate() {
    if (!import.meta.client || hydrated.value) return
    hydrated.value = true
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>
        if (parsed.settings) settings.value = { ...settings.value, ...parsed.settings }
        if (Array.isArray(parsed.schedules)) schedules.value = parsed.schedules
        if (parsed.sensor) sensor.value = { ...sensor.value, ...parsed.sensor }
        if (Array.isArray(parsed.readings) && parsed.readings.length > 0) readings.value = parsed.readings
        if (Array.isArray(parsed.alerts)) alerts.value = parsed.alerts
      }
    } catch {
      // Si el almacenamiento local está dañado, se conserva el estado por defecto.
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
    alerts.value = [newAlert, ...alerts.value].slice(0, 40)
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      const { id, ...rest } = newAlert
      void syncWrite(() => setDoc(doc(db, 'alerts', id), rest))
    }

    if (import.meta.client && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Jardín Zent', { body: alert.message })
    }
  }

  function acknowledgeAlert(id: string) {
    alerts.value = alerts.value.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => updateDoc(doc(db, 'alerts', id), { acknowledged: true }))
    }
  }

  function recordReading(
    humidity: number,
    temperature: number,
    options?: { source?: 'hardware' | 'simulated'; forceHistory?: boolean }
  ) {
    const nowIso = new Date().toISOString()
    const evaluation = evaluateCondition(humidity, temperature, settings.value)

    sensor.value = {
      ...sensor.value,
      status: 'online',
      lastError: null,
      lastSeenAt: nowIso,
      lastReading: {
        humidity: Number(humidity.toFixed(1)),
        temperature: Number(temperature.toFixed(1)),
        recordedAt: nowIso
      }
    }

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), sensor.value, { merge: true }))
    }

    const lastRecorded = readings.value[readings.value.length - 1]
    const elapsedMs = lastRecorded ? Date.now() - new Date(lastRecorded.recordedAt).getTime() : Infinity
    const intervalMs = settings.value.historyIntervalMinutes * 60 * 1000

    if (options?.forceHistory || elapsedMs >= intervalMs) {
      const newReading: EnvironmentalReading = {
        id: `rd-${Date.now()}`,
        sensorId: sensor.value.id,
        humidity: Number(humidity.toFixed(1)),
        temperature: Number(temperature.toFixed(1)),
        conditionStatus: evaluation.status,
        source: options?.source || 'simulated',
        intervalMinutes: settings.value.historyIntervalMinutes,
        recordedAt: nowIso
      }
      readings.value = [...readings.value, newReading].slice(-120)

      if (db) {
        const { id, ...rest } = newReading
        void syncWrite(() => setDoc(doc(db, 'readings', id), rest))
      }
    }

    if (evaluation.status !== 'optimal') {
      pushAlert({
        type: humidity < settings.value.humidityMin || humidity > settings.value.humidityMax ? 'humidity' : 'temperature',
        severity: evaluation.status === 'critical' ? 'critical' : 'warning',
        sensorId: sensor.value.id,
        scheduleId: null,
        message: evaluation.reasons.join(' · ')
      })
    }

    persistLocal()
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
    const nowIso = new Date().toISOString()
    sensor.value = {
      ...sensor.value,
      connectionType,
      hardwareModel: connectionType === 'simulated' ? 'DHT22 (simulado)' : 'DHT22 / SHT31',
      status: connectionType === 'simulated' ? 'online' : sensor.value.status
    }
    settings.value = {
      ...settings.value,
      simulationEnabled: connectionType === 'simulated',
      updatedAt: nowIso
    }
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), sensor.value, { merge: true }))
      void syncWrite(() => setDoc(doc(db, 'settings', 'greenhouse'), settings.value, { merge: true }))
    }
  }

  function simulateConnectionFailure(reason = 'No se recibió respuesta del sensor en los últimos 15 segundos.') {
    sensor.value = {
      ...sensor.value,
      status: 'error',
      lastError: reason
    }
    pushAlert({
      type: 'disconnect',
      severity: 'critical',
      sensorId: sensor.value.id,
      scheduleId: null,
      message: `Fallo de conexión con el sensor: ${reason}`
    })
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'sensors', sensor.value.id), sensor.value, { merge: true }))
    }
  }

  async function verifySensorConnection(): Promise<{ ok: boolean; detail: string }> {
    if (sensor.value.connectionType === 'simulated') {
      const hum = 78 + Math.random() * 4.5
      const temp = 20 + Math.random() * 2.5
      recordReading(hum, temp, { source: 'simulated', forceHistory: false })
      return {
        ok: true,
        detail: 'Conexión simulada verificada correctamente. Lecturas en tiempo real activas.'
      }
    }

    try {
      const res = await $fetch<{ latest: { humidity: number; temperature: number; recordedAt: string } | null }>(
        '/api/readings'
      )
      if (!res.latest) {
        simulateConnectionFailure(
          'El servidor no ha recibido lecturas desde la placa. Verifica Wi-Fi/Bluetooth y el token de ingesta.'
        )
        return { ok: false, detail: sensor.value.lastError || 'Sin lecturas del hardware.' }
      }
      recordReading(res.latest.humidity, res.latest.temperature, { source: 'hardware' })
      return { ok: true, detail: 'Conexión con el sensor físico verificada vía /api/readings.' }
    } catch {
      simulateConnectionFailure('No fue posible consultar el endpoint de lecturas del servidor.')
      return { ok: false, detail: sensor.value.lastError || 'Error de verificación.' }
    }
  }

  function updateHistoryFrequency(minutes: number) {
    settings.value = {
      ...settings.value,
      historyIntervalMinutes: minutes,
      updatedAt: new Date().toISOString()
    }
    persistLocal()

    const { db } = getFirebaseClient()
    if (db) {
      void syncWrite(() => setDoc(doc(db, 'settings', 'greenhouse'), settings.value, { merge: true }))
    }
  }

  function checkStaleSensor() {
    if (!sensor.value.lastSeenAt || sensor.value.status === 'error') return
    const ageSeconds = (Date.now() - new Date(sensor.value.lastSeenAt).getTime()) / 1000
    if (ageSeconds > settings.value.staleThresholdSeconds && sensor.value.status === 'online') {
      sensor.value = {
        ...sensor.value,
        status: 'stale',
        lastError: `Datos sin actualizar hace más de ${Math.round(ageSeconds)} s.`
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
    recordReading,
    addOrUpdateSchedule,
    toggleSchedule,
    deleteSchedule,
    checkWateringReminders,
    updateConnectionMode,
    simulateConnectionFailure,
    verifySensorConnection,
    updateHistoryFrequency,
    checkStaleSensor
  }
}
