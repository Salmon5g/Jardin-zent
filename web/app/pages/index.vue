<script setup lang="ts">
const { settings, sensor, schedules, verifySensorConnection } = useGreenhouse()

const checking = ref(false)
const latest = computed(() => sensor.value.lastReading)

const evaluation = computed(() => {
  if (!latest.value) {
    return {
      status: 'warning' as const,
      reasons: ['Esperando la primera lectura desde el sensor físico (NodeMCU ESP8266).'],
      advice: 'Verifica que el NodeMCU esté encendido y conectado en el módulo Conectar Sensores.'
    }
  }
  return evaluateHumidityCondition(latest.value.humidity, settings.value)
})

const statusLabel = computed(() => {
  if (!latest.value) return 'Esperando sensor'
  if (evaluation.value.status === 'optimal') return 'Condición óptima'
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
  if (!iso) return 'Sin lecturas aún'
  return new Date(iso).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

async function refreshConnection() {
  checking.value = true
  await verifySensorConnection()
  checking.value = false
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Datos en Tiempo Real</h1>
        <p>Monitoreo en vivo de humedad con sensor físico conectado a Firestore (RF4 y RF7/RF8).</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" :disabled="checking" @click="refreshConnection">
          {{ checking ? 'Verificando...' : 'Verificar sensor' }}
        </button>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 1rem">
      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title">Humedad medida</h2>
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
        <p class="muted">
          Rango objetivo: {{ settings.humidityMin }} % – {{ settings.humidityMax }} %
          <span v-if="latest?.rawAdc !== null && latest?.rawAdc !== undefined"> · ADC crudo: {{ latest.rawAdc }}</span>
        </p>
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
          {{ sensor.hardwareModel }} · {{ sensor.boardModel }} · {{ sensor.connectionType.toUpperCase() }}
        </p>
        <p class="muted" style="margin: 0.45rem 0 0">Última lectura: {{ formatTime(latest?.recordedAt) }}</p>
      </article>
    </div>

    <div class="grid grid-2">
      <article class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem">
          <h2 class="card-title" style="margin: 0">Evaluación de humedad</h2>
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
