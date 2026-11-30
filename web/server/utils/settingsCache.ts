export interface CachedGreenhouseSettings {
  humidityMin: number
  humidityMax: number
  intervalMinutes: number
  fetchedAt: number
}

let cachedSettings: CachedGreenhouseSettings | null = null

export function getCachedServerSettings() {
  return cachedSettings
}

export function setCachedServerSettings(next: CachedGreenhouseSettings) {
  cachedSettings = next
}

export function clearCachedServerSettings() {
  cachedSettings = null
}
