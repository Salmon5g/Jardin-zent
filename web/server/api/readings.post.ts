import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore'
import type { GreenhouseSettings, IngestReadingPayload } from '#shared/types/greenhouse'
import { pushIngestedReading } from '../utils/readingsStore'
import { getServerFirestore } from '../utils/firebaseServer'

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
  const temperature = Number(body?.temperature)

  if (!Number.isFinite(humidity) || humidity < 0 || humidity > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El campo humidity debe ser un número entre 0 y 100 (% HR).'
    })
  }

  if (!Number.isFinite(temperature) || temperature < -10 || temperature > 60) {
    throw createError({
      statusCode: 400,
      statusMessage: 'El campo temperature debe ser un número entre -10 y 60 (°C).'
    })
  }

  const nowIso = new Date().toISOString()
  let humidityMin = 75
  let humidityMax = 85
  let tempMin = 18
  let tempMax = 24
  let intervalMinutes = 60

  const db = getServerFirestore(event)
  let firestoreSynced = false
  let historySaved = false
  let firestoreError: string | null = null

  if (db) {
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'greenhouse'))
      if (settingsSnap.exists()) {
        const s = settingsSnap.data() as Partial<GreenhouseSettings>
        if (typeof s.humidityMin === 'number') humidityMin = s.humidityMin
        if (typeof s.humidityMax === 'number') humidityMax = s.humidityMax
        if (typeof s.tempMin === 'number') tempMin = s.tempMin
        if (typeof s.tempMax === 'number') tempMax = s.tempMax
        if (typeof s.historyIntervalMinutes === 'number' && s.historyIntervalMinutes >= 1) {
          intervalMinutes = s.historyIntervalMinutes
        }
      }
    } catch {
      // Si falla lectura de settings, usamos valores por defecto del caso.
    }
  }

  const outOfRange =
    humidity < humidityMin || humidity > humidityMax || temperature < tempMin || temperature > tempMax
  const entry = {
    id: `hw-${Date.now()}`,
    sensorId,
    humidity: Number(humidity.toFixed(1)),
    temperature: Number(temperature.toFixed(1)),
    conditionStatus: outOfRange ? ('warning' as const) : ('optimal' as const),
    source: 'hardware' as const,
    intervalMinutes,
    recordedAt: nowIso
  }

  pushIngestedReading(entry)

  if (db) {
    try {
      await setDoc(
        doc(db, 'sensors', sensorId),
        {
          id: sensorId,
          status: 'online',
          connectionType: 'wifi',
          lastReading: {
            humidity: entry.humidity,
            temperature: entry.temperature,
            recordedAt: nowIso
          },
          lastSeenAt: nowIso,
          lastError: null
        },
        { merge: true }
      )

      const latestHistorySnap = await getDocs(
        query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(1))
      )
      const lastRecordedAt = latestHistorySnap.docs[0]?.data()?.recordedAt as string | undefined
      const elapsedMs = lastRecordedAt ? Date.now() - new Date(lastRecordedAt).getTime() : Infinity

      if (elapsedMs >= intervalMinutes * 60 * 1000) {
        const { id, ...rest } = entry
        await setDoc(doc(db, 'readings', id), rest)
        historySaved = true
      }

      if (outOfRange) {
        await setDoc(doc(db, 'alerts', `alt-hw-${Date.now()}`), {
          type: humidity < humidityMin || humidity > humidityMax ? 'humidity' : 'temperature',
          severity: 'warning',
          sensorId,
          scheduleId: null,
          message: `Lectura de sensor fuera de rango: ${entry.humidity} % HR / ${entry.temperature} °C.`,
          acknowledged: false,
          createdAt: nowIso
        })
      }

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
