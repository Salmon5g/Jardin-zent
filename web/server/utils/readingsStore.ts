import type { EnvironmentalReading } from '#shared/types/greenhouse'

// Almacén temporal en memoria para pruebas locales con el firmware antes de conectar Firebase Admin/Firestore.
const readingsBuffer: EnvironmentalReading[] = []

export function pushIngestedReading(reading: EnvironmentalReading) {
  readingsBuffer.push(reading)
  if (readingsBuffer.length > 200) {
    readingsBuffer.shift()
  }
}

export function getIngestedReadings() {
  return {
    latest: readingsBuffer.length > 0 ? readingsBuffer[readingsBuffer.length - 1] : null,
    items: [...readingsBuffer].reverse()
  }
}
