<script setup lang="ts">
const { settings, readings, updateHistoryFrequency } = useGreenhouse()

const frequencyOptions = [
  { label: 'Cada 1 minuto', value: 1 },
  { label: 'Cada 15 minutos', value: 15 },
  { label: 'Cada 30 minutos', value: 30 },
  { label: 'Cada 1 hora', value: 60 },
  { label: 'Cada 2 horas', value: 120 }
]

const selectedFrequency = ref<number>(settings.value.historyIntervalMinutes)
const savedMessage = ref('')

watch(
  () => settings.value.historyIntervalMinutes,
  (val) => {
    selectedFrequency.value = val
  }
)

function saveFrequency() {
  updateHistoryFrequency(selectedFrequency.value)
  savedMessage.value = `Frecuencia actualizada: se guardará un registro histórico cada ${selectedFrequency.value} min.`
}

const orderedReadings = computed(() => [...readings.value].slice(-25))
const reversedReadings = computed(() => [...readings.value].reverse())

const chartWidth = 720
const chartHeight = 220
const pad = 28

function humidityToY(value: number) {
  const clamped = Math.max(0, Math.min(100, value))
  return chartHeight - pad - (clamped / 100) * (chartHeight - pad * 2)
}

const optimalBandY = computed(() => humidityToY(settings.value.humidityMax))
const optimalBandHeight = computed(() =>
  Math.max(4, humidityToY(settings.value.humidityMin) - humidityToY(settings.value.humidityMax))
)

const humidityPoints = computed(() => {
  const list = orderedReadings.value
  if (list.length === 0) return ''
  return list
    .map((item, idx) => {
      const x =
        list.length === 1
          ? chartWidth / 2
          : pad + (idx / (list.length - 1)) * (chartWidth - pad * 2)
      const y = humidityToY(item.humidity)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Historial de Humedad</h1>
        <p>Configura la frecuencia de registro y consulta la evolución real almacenada en Firestore (RF5/RF6).</p>
      </div>
    </div>

    <section class="card" style="margin-bottom: 1rem">
      <div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem">
        <div class="field" style="margin-bottom: 0; min-width: 260px; flex: 1">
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
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.6rem">
        <h2 class="card-title" style="margin: 0">Tendencia de humedad (últimas {{ orderedReadings.length }} lecturas)</h2>
        <div class="btn-row">
          <span class="pill pill-info">Humedad (% · escala 0–100 %)</span>
          <span class="pill pill-optimal">
            Franja óptima ({{ settings.humidityMin }}–{{ settings.humidityMax }} %)
          </span>
        </div>
      </div>

      <p v-if="orderedReadings.length === 0" class="muted" style="margin: 0.5rem 0">
        Aún no hay registros históricos del sensor físico. El siguiente registro se guardará automáticamente según la
        frecuencia seleccionada.
      </p>

      <div v-else style="width: 100%; overflow-x: auto">
        <svg :viewBox="`0 0 ${chartWidth} ${chartHeight}`" style="width: 100%; min-width: 460px; height: auto">
          <rect
            :x="pad"
            :y="pad"
            :width="chartWidth - pad * 2"
            :height="chartHeight - pad * 2"
            fill="#f8fbf9"
            stroke="#d8e3da"
            rx="8"
          />
          <rect
            :x="pad"
            :y="optimalBandY"
            :width="chartWidth - pad * 2"
            :height="optimalBandHeight"
            fill="#dff2e8"
            opacity="0.8"
          />
          <polyline
            v-if="humidityPoints"
            :points="humidityPoints"
            fill="none"
            stroke="#0369a1"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">Registros almacenados ({{ reversedReadings.length }})</h2>
      <p v-if="reversedReadings.length === 0" class="muted">
        Sin registros históricos todavía.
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
