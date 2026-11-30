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
    'Verifica en firmware/jardin_zent_sensor/secrets.h tu red Wi-Fi 2.4 GHz, la IP local del servidor y el token.',
    'Inicia el servidor web con "npm run dev:lan" y carga el sketch desde Arduino IDE 2 (NodeMCU 1.0 ESP-12E).',
    'Presiona "Verificar conexión" para comprobar la última lectura recibida en /api/readings.'
  ],
  bluetooth: [
    'Enciende el microcontrolador con módulo Bluetooth cerca del equipo.',
    'Empareja el dispositivo desde Bluetooth e inicia el puente local que reenvía lecturas a /api/readings.',
    'Confirma en el Monitor Serie (115200 baud) que el sensor entrega lecturas válidas de humedad (%).',
    'Presiona "Verificar conexión" para validar la recepción de datos en vivo.'
  ]
}

const troubleshootingSteps = [
  'Verifica que el NodeMCU ESP8266 esté encendido y que el cable USB-C sea de datos (puerto USB-SERIAL CH340).',
  'Revisa el cableado del sensor HW-390 (Amarillo → A0, Rojo → 3V3, Negro → GND) y no sumerjas los componentes sobre la línea blanca.',
  'Abre el Monitor Serie en Arduino IDE 2 a 115200 baud para verificar si se conectó al Wi-Fi y si obtiene código HTTP 200.',
  'Comprueba que tu red Wi-Fi sea de 2.4 GHz (si usas hotspot de iPhone, mantén abierta la pantalla Compartir Internet con Maximizar compatibilidad).',
  'Verifica que la IP en secrets.h coincida con la IP actual de tu PC y que la web esté iniciada con "npm run dev:lan".'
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
  configSavedMsg.value = 'Configuración del sensor guardada en Firestore.'
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Conectar Sensores</h1>
        <p>Asistente de conexión Wi-Fi / Bluetooth, verificación en vivo y guía de solución ante fallos (RF3).</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" :disabled="checking" @click="handleVerify">
          {{ checking ? 'Verificando...' : 'Verificar conexión' }}
        </button>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 1rem">
      <section class="card">
        <h2 class="card-title">1. Tipo de conexión</h2>
        <div class="btn-row" style="margin: 0.75rem 0 1rem">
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

        <h3 style="margin: 0 0 0.5rem; font-size: 0.94rem">Pasos de conexión</h3>
        <ol style="margin: 0; padding-left: 1.2rem; display: grid; gap: 0.45rem; font-size: 0.9rem">
          <li v-for="step in stepsByMode[sensor.connectionType]" :key="step">{{ step }}</li>
        </ol>
      </section>

      <section class="card">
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

        <p class="muted" style="margin: 0.65rem 0 0.25rem"><strong>ID:</strong> {{ sensor.id }}</p>
        <p class="muted" style="margin: 0.25rem 0"><strong>Sensor:</strong> {{ sensor.hardwareModel }}</p>
        <p class="muted" style="margin: 0.25rem 0"><strong>Placa:</strong> {{ sensor.boardModel }}</p>
        <p class="muted" style="margin: 0.25rem 0"><strong>Último latido:</strong> {{ lastHeartbeatText }}</p>
        <p class="muted" style="margin: 0.25rem 0"><strong>Endpoint de ingesta:</strong> <code>POST /api/readings</code></p>

        <div
          v-if="verificationResult"
          class="alert-banner"
          :class="verificationResult.ok ? 'info' : 'critical'"
          style="margin-top: 0.9rem; margin-bottom: 0"
        >
          <span>{{ verificationResult.detail }}</span>
        </div>
      </section>
    </div>

    <section class="card" style="margin-bottom: 1rem">
      <h2 class="card-title">3. Identificación y umbral de desconexión</h2>
      <form @submit.prevent="saveSensorConfig">
        <div class="field-row">
          <div class="field">
            <label for="sensor-name">Nombre / ubicación del sensor</label>
            <input id="sensor-name" v-model="sensorNameInput" class="input" type="text" required>
          </div>
          <div class="field">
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
        </div>
        <p v-if="configSavedMsg" class="muted" style="margin: 0 0 0.65rem; color: var(--primary)">
          {{ configSavedMsg }}
        </p>
        <button type="submit" class="btn btn-primary">Guardar configuración del sensor</button>
      </form>
    </section>

    <section
      v-if="sensor.status === 'error' || sensor.status === 'offline' || sensor.status === 'stale'"
      class="card"
      style="border-color: #fca5a5"
    >
      <h2 class="card-title" style="color: var(--danger)">Instrucciones de solución de problemas (Excepción RF3)</h2>
      <p class="muted" style="margin-top: 0">
        Detalle reportado: <strong>{{ sensor.lastError || 'El sensor no está enviando lecturas actualmente.' }}</strong>
      </p>
      <ol style="margin: 0; padding-left: 1.2rem; display: grid; gap: 0.45rem; font-size: 0.9rem">
        <li v-for="tip in troubleshootingSteps" :key="tip">{{ tip }}</li>
      </ol>
    </section>
  </div>
</template>
