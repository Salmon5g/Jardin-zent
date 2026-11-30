import { clearCachedServerSettings, setCachedServerSettings } from '../../utils/settingsCache'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    humidityMin?: number
    humidityMax?: number
    historyIntervalMinutes?: number
  } | null>(event)

  if (
    body &&
    typeof body.humidityMin === 'number' &&
    typeof body.humidityMax === 'number' &&
    typeof body.historyIntervalMinutes === 'number' &&
    body.humidityMin >= 0 &&
    body.humidityMax <= 100 &&
    body.humidityMin < body.humidityMax &&
    body.historyIntervalMinutes >= 1
  ) {
    setCachedServerSettings({
      humidityMin: body.humidityMin,
      humidityMax: body.humidityMax,
      intervalMinutes: body.historyIntervalMinutes,
      fetchedAt: Date.now()
    })
    return { ok: true, mode: 'updated' }
  }

  clearCachedServerSettings()
  return { ok: true, mode: 'cleared' }
})
