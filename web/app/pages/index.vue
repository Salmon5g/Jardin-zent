<script setup lang="ts">
const {
  settings,
  sensor,
  schedules,
  alerts,
  verifySensorConnection,
  updateSettings,
  acknowledgeAlert,
  acknowledgeAllAlerts
} = useGreenhouse()

const checking = ref(false)
const nowMs = ref(Date.now())

const minInput = ref(settings.value.humidityMin)
const targetInput = ref(settings.value.humidityTarget)
const maxInput = ref(settings.value.humidityMax)
const rangeFeedback = ref('')

watch(
  () => [settings.value.humidityMin, settings.value.humidityTarget, settings.value.humidityMax],
  ([min, target, max]) => {
    minInput.value = min ?? 75
    targetInput.value = target ?? 80
    maxInput.value = max ?? 85
  }
)

onMounted(() => {
  const tickId = window.setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)
  onUnmounted(() => window.clearInterval(tickId))
})

const latest = computed(() => sensor.value.lastReading)
const nextWatering = computed(() => getNextWateringSchedule(schedules.value, new Date(nowMs.value)))
const recentAlerts = computed(() => alerts.value.slice(0, 12))
const unreadCount = computed(() => alerts.value.filter((a) => !a.acknowledged).length)

const secondsSinceLastReading = computed(() => {
  if (!latest.value?.recordedAt) return null
  return Math.max(0, Math.floor((nowMs.value - new Date(latest.value.recordedAt).getTime()) / 1000))
})

const relativeAgeText = computed(() => {
  if (secondsSinceLastReading.value === null) return 'Sin lecturas aún'
  const s = secondsSinceLastReading.value
  if (s < 60) return `hace ${s} s`
  const m = Math.floor(s / 60)
  return `hace ${m} min ${s % 60} s`
})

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

function saveHumidityRanges() {
  const min = Number(minInput.value)
  const target = Number(targetInput.value)
  const max = Number(maxInput.value)

  if (!Number.isFinite(min) || !Number.isFinite(target) || !Number.isFinite(max)) {
    rangeFeedback.value = 'Ingresa valores numéricos válidos.'
    return
  }
  if (min < 0 || max > 100 || min >= max) {
    rangeFeedback.value = 'El mínimo debe ser menor al máximo (entre 0 y 100 %).'
    return
  }
  if (target < min || target > max) {
    rangeFeedback.value = 'La meta debe estar entre el mínimo y el máximo.'
    return
  }

  updateSettings({
    humidityMin: min,
    humidityTarget: target,
    humidityMax: max
  })
  rangeFeedback.value = `Rangos guardados (${min} % – ${max} %, meta ${target} %). Aplicado de inmediato.`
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

        <div class="gauge-track" aria-label="Medidor visual de humedad">
          <div
            class="gauge-optimal"
            :style="{
              left: `${settings.humidityMin}%`,
              width: `${Math.max(2, settings.humidityMax - settings.humidityMin)}%`
            }"
          />
          <div
            v-if="latest"
            class="gauge-marker"
            :style="{ left: `${Math.max(0, Math.min(100, latest.humidity))}%` }"
          />
        </div>
        <div class="gauge-scale">
          <span>0 %</span>
          <span>Óptimo: {{ settings.humidityMin }}–{{ settings.humidityMax }} %</span>
          <span>100 %</span>
        </div>

        <p class="muted" style="margin: 0.65rem 0 0">
          Actualizado: <strong>{{ relativeAgeText }}</strong>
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
        <p class="muted" style="margin: 0.35rem 0 0">
          Límite de desconexión: <strong>{{ settings.staleThresholdSeconds }} s</strong>
        </p>
      </article>
    </div>

    <div class="grid grid-2" style="margin-bottom: 1rem">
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
          Próximo riego:
          <strong v-if="nextWatering">
            {{ nextWatering.dayLabel }} {{ nextWatering.schedule.time }} ({{ nextWatering.countdown }}) —
            {{ nextWatering.schedule.label }}
          </strong>
          <strong v-else>Sin riegos activos programados</strong>
        </p>
        <p class="muted" style="margin: 0.35rem 0">
          Horarios activos: <strong>{{ activeSchedulesCount }}</strong> · Historial cada
          <strong>{{ settings.historyIntervalMinutes }} min</strong>
        </p>
        <div class="btn-row" style="margin-top: 0.9rem">
          <NuxtLink to="/calendario" class="btn">Calendario de Riego</NuxtLink>
          <NuxtLink to="/sensores" class="btn">Conectar Sensores</NuxtLink>
          <NuxtLink to="/historial" class="btn">Historial</NuxtLink>
        </div>
      </article>
    </div>

    <div class="grid grid-2">
      <section class="card">
        <h2 class="card-title">Configurar rangos óptimos de humedad</h2>
        <p class="muted" style="margin: 0 0 0.85rem">
          Los cambios se guardan en Firestore y se aplican al instante en las alertas del servidor y del panel.
        </p>
        <form @submit.prevent="saveHumidityRanges">
          <div class="field-row">
            <div class="field">
              <label for="hum-min">Mínimo (%)</label>
              <input id="hum-min" v-model.number="minInput" class="input" type="number" min="0" max="99" required>
            </div>
            <div class="field">
              <label for="hum-target">Meta (%)</label>
              <input id="hum-target" v-model.number="targetInput" class="input" type="number" min="1" max="100" required>
            </div>
            <div class="field">
              <label for="hum-max">Máximo (%)</label>
              <input id="hum-max" v-model.number="maxInput" class="input" type="number" min="1" max="100" required>
            </div>
          </div>
          <p v-if="rangeFeedback" class="muted" style="margin: 0 0 0.7rem; color: var(--primary)">
            {{ rangeFeedback }}
          </p>
          <button type="submit" class="btn btn-primary">Guardar rangos</button>
        </form>
      </section>

      <section class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.7rem">
          <h2 class="card-title" style="margin: 0">Centro de alertas recientes ({{ recentAlerts.length }})</h2>
          <button v-if="unreadCount > 0" type="button" class="btn" @click="acknowledgeAllAlerts">
            Marcar todas leídas
          </button>
        </div>

        <p v-if="recentAlerts.length === 0" class="muted" style="margin: 0">
          Sin alertas registradas todavía.
        </p>

        <div v-else class="alert-list">
          <div
            v-for="item in recentAlerts"
            :key="item.id"
            class="alert-item"
            :class="{ unread: !item.acknowledged }"
          >
            <div>
              <div>{{ item.message }}</div>
              <div class="muted" style="font-size: 0.76rem">
                {{ formatTime(item.createdAt) }} · {{ item.acknowledged ? 'Leída' : 'Pendiente' }}
              </div>
            </div>
            <button
              v-if="!item.acknowledged"
              type="button"
              class="btn"
              @click="acknowledgeAlert(item.id)"
            >
              OK
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
