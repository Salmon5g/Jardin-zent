<script setup lang="ts">
const { settings, readings, updateHistoryFrequency, recordReading } = useGreenhouse()

const frequencyOptions = [
  { label: 'Cada 1 minuto (demo/pruebas)', value: 1 },
  { label: 'Cada 15 minutos', value: 15 },
  { label: 'Cada 30 minutos', value: 30 },
  { label: 'Cada 1 hora (referencia caso)', value: 60 },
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
  savedMessage.value = `Frecuencia actualizada: se guardará un registro cada ${selectedFrequency.value} min.`
}

function addSamplePoint() {
  const hum = 76 + Math.random() * 8
  const temp = 18.5 + Math.random() * 5
  recordReading(hum, temp, { source: 'simulated', forceHistory: true })
}

const orderedReadings = computed(() => [...readings.value].slice(-20))
const reversedReadings = computed(() => [...readings.value].reverse())

const chartWidth = 720
const chartHeight = 220
const pad = 28

const humidityPoints = computed(() => {
  const list = orderedReadings.value
  if (list.length === 0) return ''
  return list
    .map((item, idx) => {
      const x =
        list.length === 1
          ? chartWidth / 2
          : pad + (idx / (list.length - 1)) * (chartWidth - pad * 2)
      const clamped = Math.max(40, Math.min(100, item.humidity))
      const y = chartHeight - pad - ((clamped - 40) / 60) * (chartHeight - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

const temperaturePoints = computed(() => {
  const list = orderedReadings.value
  if (list.length === 0) return ''
  return list
    .map((item, idx) => {
      const x =
        list.length === 1
          ? chartWidth / 2
          : pad + (idx / (list.length - 1)) * (chartWidth - pad * 2)
      const clamped = Math.max(10, Math.min(35, item.temperature))
      const y = chartHeight - pad - ((clamped - 10) / 25) * (chartHeight - pad * 2)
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
        <h1>Historial de Condiciones Ambientales</h1>
        <p>Configura la frecuencia de registro y consulta la evolución de humedad y temperatura (RF5/RF6).</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" @click="addSamplePoint">Registrar lectura de muestra</button>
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
        <h2 class="card-title" style="margin: 0">Tendencia reciente (últimas {{ orderedReadings.length }} lecturas)</h2>
        <div class="btn-row">
          <span class="pill pill-info">Humedad (% HR · escala 40–100 %)</span>
          <span class="pill pill-warning">Temperatura (°C · escala 10–35 °C)</span>
        </div>
      </div>

      <div style="width: 100%; overflow-x: auto">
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
          <polyline
            v-if="humidityPoints"
            :points="humidityPoints"
            fill="none"
            stroke="#0369a1"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <polyline
            v-if="temperaturePoints"
            :points="temperaturePoints"
            fill="none"
            stroke="#b45309"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">Registros almacenados ({{ reversedReadings.length }})</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Humedad (% HR)</th>
              <th>Temperatura (°C)</th>
              <th>Estado</th>
              <th>Origen</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in reversedReadings" :key="item.id">
              <td>{{ formatDate(item.recordedAt) }}</td>
              <td>{{ item.humidity.toFixed(1) }} %</td>
              <td>{{ item.temperature.toFixed(1) }} °C</td>
              <td>
                <span class="pill" :class="`pill-${item.conditionStatus}`">{{ item.conditionStatus }}</span>
              </td>
              <td>{{ item.source === 'hardware' ? 'Sensor físico' : 'Simulado' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
