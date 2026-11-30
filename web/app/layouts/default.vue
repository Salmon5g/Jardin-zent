<script setup lang="ts">
const { alerts, dbStatus, dbError, dbProjectId, acknowledgeAlert, hydrate, checkWateringReminders, checkStaleSensor } =
  useGreenhouse()

const activeAlerts = computed(() => alerts.value.filter((a) => !a.acknowledged).slice(0, 3))

const dbBadge = computed(() => {
  if (dbStatus.value === 'connected') {
    return { label: `Firestore: ${dbProjectId.value || 'conectado'}`, cls: 'pill-optimal' }
  }
  if (dbStatus.value === 'connecting') {
    return { label: 'Firestore: conectando...', cls: 'pill-info' }
  }
  if (dbStatus.value === 'error') {
    return { label: 'Firestore: revisar permisos', cls: 'pill-warning' }
  }
  return { label: 'Modo local', cls: 'pill-info' }
})

onMounted(() => {
  hydrate()
  checkWateringReminders()
  checkStaleSensor()

  const intervalId = window.setInterval(() => {
    checkWateringReminders()
    checkStaleSensor()
  }, 15000)

  onUnmounted(() => window.clearInterval(intervalId))
})
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <NuxtLink to="/" class="brand">
          <div class="brand-badge">JZ</div>
          <div>
            <p class="brand-title">Jardín Zent</p>
            <p class="brand-sub">Monitoreo ambiental de orquídeas</p>
          </div>
        </NuxtLink>

        <nav class="nav-links" aria-label="Navegación principal">
          <NuxtLink to="/" class="nav-link">Datos en Tiempo Real</NuxtLink>
          <NuxtLink to="/calendario" class="nav-link">Calendario de Riego</NuxtLink>
          <NuxtLink to="/sensores" class="nav-link">Conectar Sensores</NuxtLink>
          <NuxtLink to="/historial" class="nav-link">Historial</NuxtLink>
        </nav>

        <span class="pill" :class="dbBadge.cls" :title="dbError || 'Estado de sincronización de base de datos'">
          {{ dbBadge.label }}
        </span>
      </div>
    </header>

    <main class="main-container">
      <div v-if="dbStatus === 'error' && dbError" class="alert-banner warning">
        <span>
          No se pudo sincronizar con Firestore ({{ dbError }}). La interfaz sigue operativa en modo local; revisa las
          reglas de seguridad en Firebase Console.
        </span>
      </div>

      <section v-if="activeAlerts.length > 0" aria-live="polite">
        <div
          v-for="alert in activeAlerts"
          :key="alert.id"
          class="alert-banner"
          :class="alert.severity"
        >
          <span>{{ alert.message }}</span>
          <button type="button" class="btn" @click="acknowledgeAlert(alert.id)">Entendido</button>
        </div>
      </section>

      <slot />
    </main>

    <footer class="footer">
      Jardín Zent · Prototipo web responsive (Nuxt + Vue + TypeScript + Firestore) · Integración de Competencias II —
      Etapa III
    </footer>
  </div>
</template>
