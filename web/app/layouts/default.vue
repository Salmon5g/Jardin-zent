<script setup lang="ts">
const {
  alerts,
  dbStatus,
  dbError,
  acknowledgeAlert,
  acknowledgeAllAlerts,
  hydrate,
  checkWateringReminders,
  checkStaleSensor
} = useGreenhouse()

const unreadAlerts = computed(() => alerts.value.filter((a) => !a.acknowledged))
const visibleAlerts = computed(() => unreadAlerts.value.slice(0, 3))

const syncBadge = computed(() => {
  if (dbStatus.value === 'connected') {
    return { label: 'Sincronizado', cls: 'pill-optimal', pulsing: true }
  }
  if (dbStatus.value === 'connecting') {
    return { label: 'Conectando...', cls: 'pill-info', pulsing: true }
  }
  if (dbStatus.value === 'error') {
    return { label: 'Sin sincronizar', cls: 'pill-warning', pulsing: false }
  }
  return { label: 'Vista local', cls: 'pill-info', pulsing: false }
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
          <div class="brand-badge">
            <OrchidLogo :size="28" />
          </div>
          <div>
            <p class="brand-title">Jardín Zent</p>
            <p class="brand-sub">Cuidado inteligente de orquídeas</p>
          </div>
        </NuxtLink>

        <nav class="nav-links" aria-label="Navegación principal">
          <NuxtLink to="/" class="nav-link">Datos en Tiempo Real</NuxtLink>
          <NuxtLink to="/calendario" class="nav-link">Calendario de Riego</NuxtLink>
          <NuxtLink to="/sensores" class="nav-link">Conectar Sensores</NuxtLink>
          <NuxtLink to="/historial" class="nav-link">Historial</NuxtLink>
        </nav>

        <div class="btn-row">
          <span v-if="unreadAlerts.length > 0" class="pill pill-warning">
            {{ unreadAlerts.length }} {{ unreadAlerts.length === 1 ? 'alerta' : 'alertas' }}
          </span>
          <span class="pill" :class="syncBadge.cls" :title="dbError || 'Estado de conexión del sistema'">
            <span class="live-dot" :class="{ pulsing: syncBadge.pulsing }" />
            {{ syncBadge.label }}
          </span>
        </div>
      </div>
    </header>

    <main class="main-container">
      <section v-if="visibleAlerts.length > 0" aria-live="polite" style="margin-bottom: 1rem">
        <div
          v-for="alert in visibleAlerts"
          :key="alert.id"
          class="alert-banner"
          :class="alert.severity"
        >
          <span>{{ alert.message }}</span>
          <button type="button" class="btn" @click="acknowledgeAlert(alert.id)">Entendido</button>
        </div>
        <div v-if="unreadAlerts.length > 1" style="text-align: right">
          <button type="button" class="btn" @click="acknowledgeAllAlerts">
            Marcar todas como leídas ({{ unreadAlerts.length }})
          </button>
        </div>
      </section>

      <slot />
    </main>

    <footer class="footer">
      <span style="display: inline-flex; align-items: center; gap: 0.45rem; justify-content: center">
        <OrchidLogo :size="18" />
        Jardín Zent · Monitoreo ambiental y calendario de riego para orquídeas
      </span>
    </footer>
  </div>
</template>
