import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore'
import type {
  EnvironmentalReading,
  GreenhouseSettings,
  IngestReadingPayload,
  SensorKind
} from '#shared/types/greenhouse'
import { pushIngestedReading } from '../utils/readingsStore'
import { getServerFirestore } from '../utils/firebaseServer'

let cachedSettings: {
  humidityMin: number
  humidityMax: number
  intervalMinutes: number
  fetchedAt: number
} | null = null

let lastHistoryTimestampMs: number | null = null
let lastHardwareAlertMs = 0

const SETTINGS_CACHE_TTL_MS = 60 * 1000
const ALERT_COOLDOWN_MS = 2 * 60 * 1000

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const token = getHeader(event, 'x-device-token')

  if (token !== config.deviceIngestToken) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Token de dispositivo inválido.'
    })
  }

  const body = await readBody<Partial<IngestReadingPayload>>(event)
  const sensorId =
    typeof body?.sensorId === 'string' && body.sensorId.trim() ? body.sensorId.trim() : 'sensor-principal'
  const humidity = Number(body?.humidity)
  const rawAdc = body?.rawAdc !== null && body?.rawAdc !== undefined ? Number(body.rawAdc) : null
  const sensorKind: SensorKind =
    body?.sensorKind === 'soil-capacitive' || body?.sensorKind === 'air-ambient'
      ? body.sensorKind
      : 'soil-capacitive'
  const hardwareModel =
    typeof body?.hardwareModel === 'string' && body.hardwareModel.trim()
      ? body.hardwareModel.trim()
      : 'HW-390 Capacitive v2.0.0'
  const boardModel =
    typeof body?.boardModel === 'string' && body.boardModel.trim() ? body.boardModel.trim() : 'NodeMCU ESP8266'

  if (!Number.isFinite(humidity) || humidity < 0 || humidity > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El campo humidity debe ser un número entre 0 y 100 (%).'
    })
  }

  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()

  let humidityMin = cachedSettings?.humidityMin ?? 75
  let humidityMax = cachedSettings?.humidityMax ?? 85
  let intervalMinutes = cachedSettings?.intervalMinutes ?? 60

  const db = await getServerFirestore(event)
  let firestoreSynced = false
  let historySaved = false
  let firestoreError: string | null = null

  if (db && (!cachedSettings || nowMs - cachedSettings.fetchedAt > SETTINGS_CACHE_TTL_MS)) {
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'greenhouse'))
      if (settingsSnap.exists()) {
        const s = settingsSnap.data() as Partial<GreenhouseSettings>
        if (typeof s.humidityMin === 'number') humidityMin = s.humidityMin
        if (typeof s.humidityMax === 'number') humidityMax = s.humidityMax
        if (typeof s.historyIntervalMinutes === 'number' && s.historyIntervalMinutes >= 1) {
          intervalMinutes = s.historyIntervalMinutes
        }
      }
      cachedSettings = {
        humidityMin,
        humidityMax,
        intervalMinutes,
        fetchedAt: nowMs
      }
    } catch {
      // Si falla lectura de settings, usamos caché o valores por defecto.
    }
  }

  const outOfRange = humidity < humidityMin || humidity > humidityMax
  const critical = humidity < humidityMin - 15 || humidity > humidityMax + 10

  const entry: EnvironmentalReading = {
    id: `hw-${nowMs}`,
    sensorId,
    humidity: Number(humidity.toFixed(1)),
    rawAdc: rawAdc !== null && Number.isFinite(rawAdc) ? Math.round(rawAdc) : null,
    sensorKind,
    conditionStatus: outOfRange ? (critical ? 'critical' : 'warning') : 'optimal',
    source: 'hardware',
    intervalMinutes,
    recordedAt: nowIso
  }

  pushIngestedReading(entry)

  if (db) {
    try {
      if (lastHistoryTimestampMs === null) {
        const latestHistorySnap = await getDocs(
          query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(10))
        )
        const latestHardwareDoc = latestHistorySnap.docs.find((d) => d.data()?.source === 'hardware')
        const lastRecordedAt = latestHardwareDoc?.data()?.recordedAt as string | undefined
        lastHistoryTimestampMs = lastRecordedAt ? new Date(lastRecordedAt).getTime() : 0
      }

      const writes: Promise<unknown>[] = [
        setDoc(
          doc(db, 'sensors', sensorId),
          {
            id: sensorId,
            hardwareModel,
            boardModel,
            sensorKind,
            status: 'online',
            connectionType: 'wifi',
            lastReading: {
              humidity: entry.humidity,
              rawAdc: entry.rawAdc ?? null,
              recordedAt: nowIso
            },
            lastSeenAt: nowIso,
            lastError: null
          },
          { merge: true }
        )
      ]

      if (nowMs - lastHistoryTimestampMs >= intervalMinutes * 60 * 1000) {
        const { id, ...rest } = entry
        lastHistoryTimestampMs = nowMs
        historySaved = true
        writes.push(setDoc(doc(db, 'readings', id), rest))
      }

      if (outOfRange && nowMs - lastHardwareAlertMs >= ALERT_COOLDOWN_MS) {
        lastHardwareAlertMs = nowMs
        writes.push(
          setDoc(doc(db, 'alerts', `alt-hw-${nowMs}`), {
            type: 'humidity',
            severity: critical ? 'critical' : 'warning',
            sensorId,
            scheduleId: null,
            message: `Humedad del sensor físico fuera de rango: ${entry.humidity} % (objetivo ${humidityMin} % – ${humidityMax} %).`,
            acknowledged: false,
            createdAt: nowIso
          })
        )
      }

      await Promise.all(writes)
      firestoreSynced = true
    } catch (err) {
      firestoreError = err instanceof Error ? err.message : 'Error escribiendo en Firestore.'
    }
  }

  return {
    ok: true,
    firestoreSynced,
    historySaved,
    firestoreError,
    reading: entry
  }
})
