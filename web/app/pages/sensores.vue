<script setup lang="ts">
import type { ConnectionType } from '#shared/types/greenhouse'

const {
  sensor,
  settings,
  updateConnectionMode,
  verifySensorConnection,
  updateSensorMetadata,
  updateSettings
} = useGreenhouse()

const checking = ref(false)
const verificationResult = ref<{ ok: boolean; detail: string } | null>(null)
const nowMs = ref(Date.now())

const sensorNameInput = ref(sensor.value.name)
const staleThresholdInput = ref(settings.value.staleThresholdSeconds)
const configSavedMsg = ref('')

watch(
  () => sensor.value.name,
  (val) => {
    sensorNameInput.value = val
  }
)

watch(
  () => settings.value.staleThresholdSeconds,
  (val) => {
    staleThresholdInput.value = val
  }
)

onMounted(() => {
  const tickId = window.setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)
  onUnmounted(() => window.clearInterval(tickId))
})

const lastHeartbeatText = computed(() => {
  if (!sensor.value.lastSeenAt) return 'Sin latido registrado'
  const secs = Math.max(0, Math.floor((nowMs.value - new Date(sensor.value.lastSeenAt).getTime()) / 1000))
  return secs < 60 ? `hace ${secs} s` : `hace ${Math.floor(secs / 60)} min ${secs % 60} s`
})

const stepsByMode: Record<ConnectionType, string[]> = {
  wifi: [
    'Conecta el sensor HW-390 al NodeMCU ESP8266: Amarillo (AUOT) → A0, Negro (GND) → GND, Rojo (VCC) → 3V3.',
    'Verifica en secrets.h tu red Wi-Fi 2.4 GHz, la IP local del servidor y el token del dispositivo.',
    'Inicia el servidor en red local con "npm run dev:lan" y carga el sketch desde Arduino IDE 2 (NodeMCU 1.0 ESP-12E).',
    'Presiona "Verificar conexión" para comprobar la última lectura recibida en vivo.'
  ],
  bluetooth: [
    'Enciende el microcontrolador con módulo Bluetooth cerca del equipo.',
    'Empareja el dispositivo desde Bluetooth e inicia el puente local hacia el servidor.',
    'Confirma en el Monitor Serie (115200 baud) que el sensor entrega lecturas válidas de humedad (%).',
    'Presiona "Verificar conexión" para validar la recepción de datos en vivo.'
  ]
}

const troubleshootingSteps = [
  'Verifica que el NodeMCU ESP8266 esté encendido y que el cable USB-C sea de datos (puerto USB-SERIAL CH340).',
  'Revisa el cableado del sensor HW-390 (Amarillo → A0, Rojo → 3V3, Negro → GND) y no sumerjas los componentes sobre la línea blanca.',
  'Abre el Monitor Serie en Arduino IDE 2 a 115200 baud para verificar la conexión Wi-Fi y el código de respuesta HTTP 200.',
  'Comprueba que tu red Wi-Fi sea de 2.4 GHz (en hotspot de iPhone, mantén abierta la pantalla Compartir Internet con Maximizar compatibilidad).',
  'Verifica que la IP en secrets.h coincida con la IP actual de tu PC y que el sitio se haya iniciado con "npm run dev:lan".'
]

async function handleVerify() {
  checking.value = true
  verificationResult.value = await verifySensorConnection()
  checking.value = false
}

function saveSensorConfig() {
  if (sensorNameInput.value.trim()) {
    updateSensorMetadata(sensorNameInput.value)
  }
  const threshold = Math.max(15, Math.min(3600, Number(staleThresholdInput.value) || 120))
  updateSettings({ staleThresholdSeconds: threshold })
  configSavedMsg.value = 'Configuración del sensor guardada correctamente.'
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Conectar Sensores</h1>
        <p>Asistente de emparejamiento, diagnóstico en vivo y guía de solución ante fallos.</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" :disabled="checking" @click="handleVerify">
          {{ checking ? 'Verificando...' : 'Verificar conexión' }}
        </button>
      </div>
    </div>

    <section class="orchid-hero-dark">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem">
        <div style="display: flex; align-items: center; gap: 1rem">
          <div
            style="
              width: 52px;
              height: 52px;
              border-radius: 16px;
              background: rgba(243, 242, 236, 0.16);
              display: grid;
              place-items: center;
              flex-shrink: 0;
            "
          >
            <OrchidLogo :size="34" />
          </div>
          <div>
            <p class="muted" style="margin: 0; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.08em">
              Estado del hardware · {{ sensor.boardModel }}
            </p>
            <p style="margin: 0.2rem 0 0; font-size: 1.18rem; font-weight: 700">
              {{ sensor.name }} · Último latido: {{ lastHeartbeatText }}
            </p>
          </div>
        </div>
        <span class="pill pill-plum" style="font-size: 0.82rem; padding: 0.34rem 0.85rem">
          <span class="live-dot" :class="{ pulsing: sensor.status === 'online' }" />
          {{ sensor.status.toUpperCase() }}
        </span>
      </div>
    </section>

    <div class="grid grid-2" style="margin-bottom: 1.1rem">
      <section class="card card-accent">
        <h2 class="card-title">1. Tipo de conexión y guía</h2>
        <div class="btn-row" style="margin: 0.75rem 0 1.1rem">
          <button
            type="button"
            class="btn"
            :class="{ 'btn-primary': sensor.connectionType === 'wifi' }"
            @click="updateConnectionMode('wifi')"
          >
            Wi-Fi (NodeMCU ESP8266)
          </button>
          <button
            type="button"
            class="btn"
            :class="{ 'btn-primary': sensor.connectionType === 'bluetooth' }"
            @click="updateConnectionMode('bluetooth')"
          >
            Bluetooth
          </button>
        </div>

        <ol class="step-list">
          <li v-for="(step, idx) in stepsByMode[sensor.connectionType]" :key="step" class="step-item">
            <span class="step-num">{{ idx + 1 }}</span>
            <span>{{ step }}</span>
          </li>
        </ol>
      </section>

      <section class="card card-accent">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title" style="margin: 0">2. Diagnóstico del dispositivo</h2>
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
            {{ sensor.status.toUpperCase() }}
          </span>
        </div>

        <div class="kv-list">
          <div class="kv-row">
            <span class="muted">Identificador</span>
            <strong>{{ sensor.id }}</strong>
          </div>
          <div class="kv-row">
            <span class="muted">Sensor conectado</span>
            <strong>{{ sensor.hardwareModel }}</strong>
          </div>
          <div class="kv-row">
            <span class="muted">Microcontrolador</span>
            <strong>{{ sensor.boardModel }}</strong>
          </div>
          <div class="kv-row">
            <span class="muted">Último latido</span>
            <strong>{{ lastHeartbeatText }}</strong>
          </div>
          <div class="kv-row">
            <span class="muted">Ruta de ingesta</span>
            <code>POST /api/readings</code>
          </div>
        </div>

        <div
          v-if="verificationResult"
          class="alert-banner"
          :class="verificationResult.ok ? 'info' : 'critical'"
          style="margin-top: 0.95rem; margin-bottom: 0"
        >
          <span>{{ verificationResult.detail }}</span>
        </div>
      </section>
    </div>

    <section class="card" style="margin-bottom: 0.9rem">
      <h2 class="card-title">3. Identificación y umbral de desconexión</h2>
      <form @submit.prevent="saveSensorConfig">
        <div class="inline-form-row">
          <div class="field" style="margin-bottom: 0">
            <label for="sensor-name">Nombre / ubicación del sensor</label>
            <input id="sensor-name" v-model="sensorNameInput" class="input" type="text" required>
          </div>
          <div class="field" style="margin-bottom: 0">
            <label for="stale-threshold">Marcar como desactualizado tras (segundos)</label>
            <input
              id="stale-threshold"
              v-model.number="staleThresholdInput"
              class="input"
              type="number"
              min="15"
              max="3600"
              required
            >
          </div>
          <button type="submit" class="btn btn-primary">Guardar configuración</button>
        </div>
        <p v-if="configSavedMsg" class="muted" style="margin: 0.55rem 0 0; color: var(--royal); font-weight: 600">
          {{ configSavedMsg }}
        </p>
      </form>
    </section>

    <section
      v-if="sensor.status === 'error' || sensor.status === 'offline' || sensor.status === 'stale'"
      class="card"
      style="border-color: #e59ab4; background: #fff9fb"
    >
      <h2 class="card-title" style="color: var(--danger)">Instrucciones de solución de problemas</h2>
      <p class="muted" style="margin-top: 0">
        Detalle reportado: <strong>{{ sensor.lastError || 'El sensor no está enviando lecturas actualmente.' }}</strong>
      </p>
      <ol class="step-list">
        <li v-for="(tip, idx) in troubleshootingSteps" :key="tip" class="step-item">
          <span class="step-num" style="background: var(--danger)">{{ idx + 1 }}</span>
          <span>{{ tip }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>
