<script setup lang="ts">
import type { EnvironmentalReading } from '#shared/types/greenhouse'

const { settings, readings, updateHistoryFrequency } = useGreenhouse()

const frequencyOptions = [
  { label: 'Cada 1 minuto', value: 1 },
  { label: 'Cada 15 minutos', value: 15 },
  { label: 'Cada 30 minutos', value: 30 },
  { label: 'Cada 1 hora', value: 60 },
  { label: 'Cada 2 horas', value: 120 }
]

type PeriodFilter = 'all' | '1h' | '24h' | '7d'
const periodOptions: { value: PeriodFilter; label: string }[] = [
  { value: 'all', label: 'Todo' },
  { value: '1h', label: 'Última hora' },
  { value: '24h', label: 'Últimas 24 h' },
  { value: '7d', label: 'Últimos 7 días' }
]

const selectedFrequency = ref<number>(settings.value.historyIntervalMinutes)
const selectedPeriod = ref<PeriodFilter>('all')
const hoveredReading = ref<EnvironmentalReading | null>(null)
const savedMessage = ref('')

watch(
  () => settings.value.historyIntervalMinutes,
  (val) => {
    selectedFrequency.value = val
  }
)

function saveFrequency() {
  updateHistoryFrequency(selectedFrequency.value)
  savedMessage.value = `Frecuencia guardada: se registrará el historial cada ${selectedFrequency.value} min (aplicado de inmediato).`
}

const filteredReadings = computed(() => {
  if (selectedPeriod.value === 'all') return readings.value
  const now = Date.now()
  const cutoffMs =
    selectedPeriod.value === '1h'
      ? now - 60 * 60 * 1000
      : selectedPeriod.value === '24h'
        ? now - 24 * 60 * 60 * 1000
        : now - 7 * 24 * 60 * 60 * 1000
  return readings.value.filter((item) => new Date(item.recordedAt).getTime() >= cutoffMs)
})

const orderedReadings = computed(() => [...filteredReadings.value].slice(-30))
const reversedReadings = computed(() => [...filteredReadings.value].reverse())

const stats = computed(() => {
  const list = filteredReadings.value
  if (list.length === 0) return null
  const values = list.map((r) => r.humidity)
  const sum = values.reduce((acc, v) => acc + v, 0)
  const optimalCount = list.filter((r) => r.conditionStatus === 'optimal').length
  return {
    avg: sum / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    optimalPct: Math.round((optimalCount / list.length) * 100)
  }
})

const chartWidth = 760
const chartHeight = 250
const padLeft = 46
const padRight = 20
const padTop = 20
const padBottom = 34

function humidityToY(value: number) {
  const clamped = Math.max(0, Math.min(100, value))
  return chartHeight - padBottom - (clamped / 100) * (chartHeight - padTop - padBottom)
}

const optimalBandY = computed(() => humidityToY(settings.value.humidityMax))
const optimalBandHeight = computed(() =>
  Math.max(4, humidityToY(settings.value.humidityMin) - humidityToY(settings.value.humidityMax))
)

const yTicks = [0, 25, 50, 75, 100]

const chartPoints = computed(() => {
  const list = orderedReadings.value
  return list.map((item, idx) => {
    const x =
      list.length <= 1
        ? padLeft + (chartWidth - padLeft - padRight) / 2
        : padLeft + (idx / (list.length - 1)) * (chartWidth - padLeft - padRight)
    const y = humidityToY(item.humidity)
    return { item, x, y }
  })
})

const humidityPolyline = computed(() => chartPoints.value.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatShortTime(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function exportCsv() {
  if (!import.meta.client || reversedReadings.value.length === 0) return
  const headers = ['Fecha y hora', 'Sensor ID', 'Humedad (%)', 'ADC crudo', 'Estado', 'Intervalo (min)']
  const rows = reversedReadings.value.map((r) => [
    formatDate(r.recordedAt),
    r.sensorId,
    r.humidity.toFixed(1),
    r.rawAdc ?? '',
    r.conditionStatus,
    r.intervalMinutes
  ])
  const csv = [headers, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `jardin-zent-historial-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Historial de Humedad</h1>
        <p>Configura la frecuencia de registro y consulta la evolución real almacenada en Firestore (RF5/RF6).</p>
      </div>
      <div class="btn-row">
        <button
          type="button"
          class="btn"
          :disabled="reversedReadings.length === 0"
          @click="exportCsv"
        >
          Exportar CSV
        </button>
      </div>
    </div>

    <section class="card" style="margin-bottom: 1rem">
      <div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem">
        <div class="field" style="margin-bottom: 0; min-width: 240px; flex: 1">
          <label for="freq-select">Frecuencia de registro histórico</label>
          <select id="freq-select" v-model.number="selectedFrequency" class="select">
            <option v-for="opt in frequencyOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>
        <button type="button" class="btn btn-primary" @click="saveFrequency">Guardar frecuencia</button>
      </div>
      <p v-if="savedMessage" class="muted" style="margin: 0.6rem 0 0; color: var(--primary)">
        {{ savedMessage }}
      </p>
    </section>

    <section class="card" style="margin-bottom: 1rem">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.85rem">
        <div class="btn-row">
          <button
            v-for="opt in periodOptions"
            :key="opt.value"
            type="button"
            class="btn"
            :class="{ 'btn-primary': selectedPeriod === opt.value }"
            @click="selectedPeriod = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
        <div class="btn-row">
          <span class="pill pill-info">Humedad (%)</span>
          <span class="pill pill-optimal">
            Franja óptima ({{ settings.humidityMin }}–{{ settings.humidityMax }} %)
          </span>
        </div>
      </div>

      <div v-if="stats" class="stat-grid" style="margin-bottom: 1rem">
        <div class="stat-box">
          <p class="stat-label">Promedio</p>
          <p class="stat-value">{{ stats.avg.toFixed(1) }} %</p>
        </div>
        <div class="stat-box">
          <p class="stat-label">Mínimo</p>
          <p class="stat-value">{{ stats.min.toFixed(1) }} %</p>
        </div>
        <div class="stat-box">
          <p class="stat-label">Máximo</p>
          <p class="stat-value">{{ stats.max.toFixed(1) }} %</p>
        </div>
        <div class="stat-box">
          <p class="stat-label">En rango óptimo</p>
          <p class="stat-value">{{ stats.optimalPct }} %</p>
        </div>
      </div>

      <p v-if="orderedReadings.length === 0" class="muted" style="margin: 0.5rem 0">
        No hay registros históricos en el período seleccionado. El sistema guardará nuevas lecturas automáticamente
        cada {{ settings.historyIntervalMinutes }} min.
      </p>

      <div v-else>
        <p class="muted" style="margin: 0 0 0.45rem; min-height: 1.3rem">
          <template v-if="hoveredReading">
            Punto seleccionado: <strong>{{ hoveredReading.humidity.toFixed(1) }} %</strong> ·
            {{ formatDate(hoveredReading.recordedAt) }}
            <span v-if="hoveredReading.rawAdc !== null && hoveredReading.rawAdc !== undefined">
              · ADC {{ hoveredReading.rawAdc }}
            </span>
          </template>
          <template v-else>
            Pasa el mouse sobre un punto de la gráfica para ver el detalle exacto.
          </template>
        </p>

        <div style="width: 100%; overflow-x: auto">
          <svg :viewBox="`0 0 ${chartWidth} ${chartHeight}`" style="width: 100%; min-width: 500px; height: auto">
            <rect
              :x="padLeft"
              :y="padTop"
              :width="chartWidth - padLeft - padRight"
              :height="chartHeight - padTop - padBottom"
              fill="#f8fbf9"
              stroke="#d8e3da"
              rx="8"
            />

            <rect
              :x="padLeft"
              :y="optimalBandY"
              :width="chartWidth - padLeft - padRight"
              :height="optimalBandHeight"
              fill="#dff2e8"
              opacity="0.85"
            />

            <g v-for="tick in yTicks" :key="tick">
              <line
                :x1="padLeft"
                :x2="chartWidth - padRight"
                :y1="humidityToY(tick)"
                :y2="humidityToY(tick)"
                stroke="#d8e3da"
                stroke-dasharray="4 4"
              />
              <text
                :x="padLeft - 8"
                :y="humidityToY(tick) + 4"
                text-anchor="end"
                font-size="11"
                fill="#53665b"
              >
                {{ tick }}%
              </text>
            </g>

            <polyline
              v-if="humidityPolyline"
              :points="humidityPolyline"
              fill="none"
              stroke="#0369a1"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <circle
              v-for="point in chartPoints"
              :key="point.item.id"
              :cx="point.x"
              :cy="point.y"
              :r="hoveredReading?.id === point.item.id ? 6 : 4"
              fill="#0369a1"
              stroke="#ffffff"
              stroke-width="2"
              style="cursor: pointer"
              @mouseenter="hoveredReading = point.item"
              @mouseleave="hoveredReading = null"
            >
              <title>{{ `${formatDate(point.item.recordedAt)} — ${point.item.humidity.toFixed(1)} %` }}</title>
            </circle>

            <text
              v-if="orderedReadings.length > 0"
              :x="padLeft"
              :y="chartHeight - 10"
              text-anchor="start"
              font-size="11"
              fill="#53665b"
            >
              {{ formatShortTime(orderedReadings[0]!.recordedAt) }}
            </text>
            <text
              v-if="orderedReadings.length > 2"
              :x="padLeft + (chartWidth - padLeft - padRight) / 2"
              :y="chartHeight - 10"
              text-anchor="middle"
              font-size="11"
              fill="#53665b"
            >
              {{ formatShortTime(orderedReadings[Math.floor(orderedReadings.length / 2)]!.recordedAt) }}
            </text>
            <text
              v-if="orderedReadings.length > 1"
              :x="chartWidth - padRight"
              :y="chartHeight - 10"
              text-anchor="end"
              font-size="11"
              fill="#53665b"
            >
              {{ formatShortTime(orderedReadings[orderedReadings.length - 1]!.recordedAt) }}
            </text>
          </svg>
        </div>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">Registros almacenados ({{ reversedReadings.length }})</h2>
      <p v-if="reversedReadings.length === 0" class="muted">
        Sin registros históricos en este período.
      </p>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Humedad (%)</th>
              <th>ADC crudo</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in reversedReadings" :key="item.id">
              <td>{{ formatDate(item.recordedAt) }}</td>
              <td>{{ item.humidity.toFixed(1) }} %</td>
              <td>{{ item.rawAdc ?? '—' }}</td>
              <td>
                <span class="pill" :class="`pill-${item.conditionStatus}`">{{ item.conditionStatus }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
