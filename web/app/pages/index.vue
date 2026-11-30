<script setup lang="ts">
const { settings, sensor, schedules, recordReading } = useGreenhouse()

const latest = computed(() => sensor.value.lastReading)

const evaluation = computed(() => {
  if (!latest.value) {
    return {
      status: 'warning' as const,
      reasons: ['Aún no se reciben lecturas del sensor.'],
      advice: 'Verifica la conexión en el módulo Conectar Sensores.'
    }
  }
  return evaluateCondition(latest.value.humidity, latest.value.temperature, settings.value)
})

const statusLabel = computed(() => {
  if (evaluation.value.status === 'optimal') return 'Condiciones óptimas'
  if (evaluation.value.status === 'warning') return 'Precaución: fuera de rango'
  return 'Crítico: atención inmediata'
})

const sensorStatusLabel = computed(() => {
  switch (sensor.value.status) {
    case 'online':
      return 'Conectado'
    case 'stale':
      return 'Datos desactualizados'
    case 'error':
      return 'Error de conexión'
    default:
      return 'Desconectado'
  }
})

const activeSchedulesCount = computed(() => schedules.value.filter((s) => s.enabled).length)

function formatTime(iso: string | null | undefined) {
  if (!iso) return 'Sin registro'
  return new Date(iso).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function simulateOptimal() {
  const hum = 78 + Math.random() * 4
  const temp = 19.5 + Math.random() * 3
  recordReading(hum, temp, { source: 'simulated', forceHistory: true })
}

function simulateOutOfRange() {
  recordReading(64.5, 26.8, { source: 'simulated', forceHistory: true })
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Datos en Tiempo Real</h1>
        <p>Monitoreo ambiental del invernadero de orquídeas (RF4 y RF7/RF8).</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" @click="simulateOptimal">Simular lectura óptima</button>
        <button type="button" class="btn" @click="simulateOutOfRange">Probar alerta fuera de rango</button>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom: 1rem">
      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title">Humedad relativa del aire</h2>
          <span
            class="pill"
            :class="
              latest && latest.humidity >= settings.humidityMin && latest.humidity <= settings.humidityMax
                ? 'pill-optimal'
                : 'pill-warning'
            "
          >
            Meta ~{{ settings.humidityTarget }} %
          </span>
        </div>
        <p class="metric-value">{{ latest ? `${latest.humidity.toFixed(1)} %` : '-- %' }}</p>
        <p class="muted">Rango óptimo configurado: {{ settings.humidityMin }} % – {{ settings.humidityMax }} %</p>
      </article>

      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title">Temperatura ambiental</h2>
          <span
            class="pill"
            :class="
              latest && latest.temperature >= settings.tempMin && latest.temperature <= settings.tempMax
                ? 'pill-optimal'
                : 'pill-warning'
            "
          >
            {{ settings.tempMin }}–{{ settings.tempMax }} °C
          </span>
        </div>
        <p class="metric-value">{{ latest ? `${latest.temperature.toFixed(1)} °C` : '-- °C' }}</p>
        <p class="muted">Referencia noche–día: {{ settings.tempNightTarget }} °C noche / {{ settings.tempDayTarget }} °C día</p>
      </article>

      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title">Estado del sensor</h2>
          <span
            class="pill"
            :class="
              sensor.status === 'online'
                ? 'pill-optimal'
                : sensor.status === 'stale'
                  ? 'pill-warning'
                  : 'pill-critical'
            "
          >
            {{ sensorStatusLabel }}
          </span>
        </div>
        <p style="margin: 0.45rem 0 0.2rem; font-weight: 700">{{ sensor.name }}</p>
        <p class="muted" style="margin: 0">
          {{ sensor.hardwareModel }} · Modo: {{ sensor.connectionType.toUpperCase() }}
        </p>
        <p class="muted" style="margin: 0.45rem 0 0">Última lectura: {{ formatTime(latest?.recordedAt) }}</p>
      </article>
    </div>

    <div class="grid grid-2">
      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem">
          <h2 class="card-title" style="margin: 0">Evaluación del microclima</h2>
          <span class="pill" :class="`pill-${evaluation.status}`">{{ statusLabel }}</span>
        </div>
        <p style="margin: 0.4rem 0 0.6rem">{{ evaluation.advice }}</p>
        <ul v-if="evaluation.reasons.length > 0" style="margin: 0; padding-left: 1.2rem; color: var(--danger)">
          <li v-for="reason in evaluation.reasons" :key="reason">{{ reason }}</li>
        </ul>
      </article>

      <article class="card">
        <h2 class="card-title">Resumen operativo</h2>
        <p class="muted" style="margin: 0.35rem 0">
          Horarios de riego activos: <strong>{{ activeSchedulesCount }}</strong>
        </p>
        <p class="muted" style="margin: 0.35rem 0">
          Frecuencia de guardado histórico: <strong>cada {{ settings.historyIntervalMinutes }} min</strong>
        </p>
        <div class="btn-row" style="margin-top: 0.9rem">
          <NuxtLink to="/calendario" class="btn">Ir a Calendario de Riego</NuxtLink>
          <NuxtLink to="/sensores" class="btn">Ir a Conectar Sensores</NuxtLink>
          <NuxtLink to="/historial" class="btn">Ver Historial</NuxtLink>
        </div>
      </article>
    </div>
  </div>
</template>
