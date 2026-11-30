<script setup lang="ts">
import type { ConnectionType } from '#shared/types/greenhouse'

const { sensor, updateConnectionMode, verifySensorConnection, simulateConnectionFailure } = useGreenhouse()

const checking = ref(false)
const verificationResult = ref<{ ok: boolean; detail: string } | null>(null)

const stepsByMode: Record<ConnectionType, string[]> = {
  wifi: [
    'Conecta el sensor ambiental (DHT22 / SHT31 / BME280) a la placa con Wi-Fi (ej. ESP32) y energízala.',
    'Copia firmware/secrets.example.h a firmware/secrets.h e ingresa SSID, contraseña y el token del servidor.',
    'Carga el sketch desde Arduino IDE 2 y confirma lecturas válidas en el Monitor Serial (115200 baudios).',
    'Presiona "Verificar conexión" para comprobar que la placa está enviando datos a /api/readings.'
  ],
  bluetooth: [
    'Enciende el microcontrolador con módulo Bluetooth (ej. HC-05 o ESP32 BLE) cerca del equipo.',
    'Empareja el dispositivo desde Bluetooth o inicia el puente local que reenvía las lecturas al servidor.',
    'Confirma en el Monitor Serial que el sensor entrega humedad relativa del aire (%) y temperatura (°C).',
    'Presiona "Verificar conexión" para validar la recepción de datos en vivo.'
  ],
  simulated: [
    'Modo de desarrollo y demostración activo sin hardware físico conectado.',
    'Permite probar Datos en Tiempo Real, alertas fuera de rango e historial mientras llega o se calibra el kit.',
    'Presiona "Verificar conexión" para generar una lectura simulada inmediata.'
  ]
}

const troubleshootingSteps = [
  'Verifica que la placa esté encendida y que el LED de alimentación no parpadee por falta de corriente.',
  'Revisa el cableado del sensor ambiental (VCC, GND y pin de señal DATA/SDA/SCL) y confirma que no sea un sensor de suelo.',
  'Abre el Monitor Serial en Arduino IDE 2: si muestra lecturas NaN, revisa la biblioteca y el pin configurado.',
  'Si usas Wi-Fi, comprueba que la red sea 2.4 GHz, que el servidor Nuxt esté accesible en la red local y que coincida X-Device-Token.',
  'Si el problema persiste, cambia temporalmente al modo Simulado para continuar las pruebas de la interfaz.'
]

async function handleVerify() {
  checking.value = true
  verificationResult.value = await verifySensorConnection()
  checking.value = false
}

function handleSimulateFailure() {
  simulateConnectionFailure('Tiempo de espera agotado al intentar comunicar con el sensor en el invernadero.')
  verificationResult.value = {
    ok: false,
    detail: 'Fallo detectado. Sigue las instrucciones de solución mostradas abajo.'
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Conectar Sensores</h1>
        <p>Asistente de emparejamiento Wi-Fi / Bluetooth, verificación de estado y guía de solución ante fallos (RF3).</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" :disabled="checking" @click="handleVerify">
          {{ checking ? 'Verificando...' : 'Verificar conexión' }}
        </button>
        <button type="button" class="btn btn-danger" @click="handleSimulateFailure">Simular fallo de conexión</button>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 1rem">
      <section class="card">
        <h2 class="card-title">1. Selecciona el tipo de conexión</h2>
        <div class="btn-row" style="margin: 0.75rem 0 1rem">
          <button
            type="button"
            class="btn"
            :class="{ 'btn-primary': sensor.connectionType === 'wifi' }"
            @click="updateConnectionMode('wifi')"
          >
            Wi-Fi (ESP32 / ESP8266)
          </button>
          <button
            type="button"
            class="btn"
            :class="{ 'btn-primary': sensor.connectionType === 'bluetooth' }"
            @click="updateConnectionMode('bluetooth')"
          >
            Bluetooth
          </button>
          <button
            type="button"
            class="btn"
            :class="{ 'btn-primary': sensor.connectionType === 'simulated' }"
            @click="updateConnectionMode('simulated')"
          >
            Simulado (sin kit)
          </button>
        </div>

        <h3 style="margin: 0 0 0.5rem; font-size: 0.94rem">Pasos de emparejamiento</h3>
        <ol style="margin: 0; padding-left: 1.2rem; display: grid; gap: 0.45rem; font-size: 0.9rem">
          <li v-for="step in stepsByMode[sensor.connectionType]" :key="step">{{ step }}</li>
        </ol>
      </section>

      <section class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
          <h2 class="card-title" style="margin: 0">2. Estado del dispositivo</h2>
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

    <section
      v-if="sensor.status === 'error' || sensor.status === 'offline' || sensor.status === 'stale'"
      class="card"
      style="border-color: #fca5a5"
    >
      <h2 class="card-title" style="color: var(--danger)">Instrucciones de solución de problemas (Excepción RF3)</h2>
      <p class="muted" style="margin-top: 0">
        Detalle reportado: <strong>{{ sensor.lastError || 'El sensor dejó de enviar lecturas.' }}</strong>
      </p>
      <ol style="margin: 0; padding-left: 1.2rem; display: grid; gap: 0.45rem; font-size: 0.9rem">
        <li v-for="tip in troubleshootingSteps" :key="tip">{{ tip }}</li>
      </ol>
    </section>
  </div>
</template>
