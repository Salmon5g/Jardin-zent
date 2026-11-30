export type ConnectionType = 'wifi' | 'bluetooth' | 'simulated'
export type SensorStatus = 'online' | 'stale' | 'offline' | 'error'
export type ConditionStatus = 'optimal' | 'warning' | 'critical'
export type AlertType = 'watering' | 'humidity' | 'temperature' | 'disconnect'
export type AlertSeverity = 'info' | 'warning' | 'critical'

export interface GreenhouseSettings {
  humidityTarget: number
  humidityMin: number
  humidityMax: number
  tempMin: number
  tempMax: number
  tempNightTarget: number
  tempDayTarget: number
  historyIntervalMinutes: number
  staleThresholdSeconds: number
  simulationEnabled: boolean
  updatedAt: string
}

export interface WateringSchedule {
  id: string
  label: string
  daysOfWeek: number[] // 0 = Domingo .. 6 = Sábado
  time: string // HH:mm
  enabled: boolean
  notes: string
  lastTriggeredAt: string | null
  createdAt: string
  updatedAt: string
}

export interface SensorReadingSnapshot {
  humidity: number
  temperature: number
  recordedAt: string
}

export interface SensorDevice {
  id: string
  name: string
  hardwareModel: string
  boardModel: string
  connectionType: ConnectionType
  status: SensorStatus
  lastReading: SensorReadingSnapshot | null
  lastSeenAt: string | null
  lastError: string | null
}

export interface EnvironmentalReading {
  id: string
  sensorId: string
  humidity: number
  temperature: number
  conditionStatus: ConditionStatus
  source: 'hardware' | 'simulated'
  intervalMinutes: number
  recordedAt: string
}

export interface GreenhouseAlert {
  id: string
  type: AlertType
  severity: AlertSeverity
  sensorId: string | null
  scheduleId: string | null
  message: string
  acknowledged: boolean
  createdAt: string
}

export interface IngestReadingPayload {
  sensorId: string
  humidity: number
  temperature: number
  uptimeSeconds?: number
}
