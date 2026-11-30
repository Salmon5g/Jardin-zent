export type ConnectionType = 'wifi' | 'bluetooth'
export type SensorStatus = 'online' | 'stale' | 'offline' | 'error'
export type SensorKind = 'soil-capacitive' | 'air-ambient'
export type ConditionStatus = 'optimal' | 'warning' | 'critical'
export type AlertType = 'watering' | 'humidity' | 'disconnect'
export type AlertSeverity = 'info' | 'warning' | 'critical'

export interface GreenhouseSettings {
  humidityTarget: number
  humidityMin: number
  humidityMax: number
  historyIntervalMinutes: number
  staleThresholdSeconds: number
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
  rawAdc?: number | null
  recordedAt: string
}

export interface SensorDevice {
  id: string
  name: string
  hardwareModel: string
  boardModel: string
  sensorKind?: SensorKind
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
  rawAdc?: number | null
  sensorKind?: SensorKind
  conditionStatus: ConditionStatus
  source: 'hardware'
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
  rawAdc?: number | null
  sensorKind?: SensorKind
  hardwareModel?: string
  boardModel?: string
  uptimeSeconds?: number
}
