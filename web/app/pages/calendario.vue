<script setup lang="ts">
import type { WateringSchedule } from '#shared/types/greenhouse'

const { schedules, addOrUpdateSchedule, toggleSchedule, deleteSchedule } = useGreenhouse()

const dayOptions = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' }
]

const editingId = ref<string | undefined>(undefined)
const label = ref('')
const time = ref('08:30')
const daysOfWeek = ref<number[]>([1, 3, 5])
const enabled = ref(true)
const notes = ref('')
const feedback = ref('')
const notificationState = ref<string>('default')
const nowMs = ref(Date.now())

const nextWatering = computed(() => getNextWateringSchedule(schedules.value, new Date(nowMs.value)))

onMounted(() => {
  if ('Notification' in window) {
    notificationState.value = Notification.permission
  } else {
    notificationState.value = 'unsupported'
  }

  const timerId = window.setInterval(() => {
    nowMs.value = Date.now()
  }, 30000)
  onUnmounted(() => window.clearInterval(timerId))
})

function toggleDay(day: number) {
  if (daysOfWeek.value.includes(day)) {
    daysOfWeek.value = daysOfWeek.value.filter((d) => d !== day)
  } else {
    daysOfWeek.value = [...daysOfWeek.value, day]
  }
}

function resetForm() {
  editingId.value = undefined
  label.value = ''
  time.value = '08:30'
  daysOfWeek.value = [1, 3, 5]
  enabled.value = true
  notes.value = ''
}

function startEdit(item: WateringSchedule) {
  editingId.value = item.id
  label.value = item.label
  time.value = item.time
  daysOfWeek.value = [...item.daysOfWeek]
  enabled.value = item.enabled
  notes.value = item.notes
  feedback.value = ''
}

function handleSave() {
  if (!label.value.trim() || daysOfWeek.value.length === 0) {
    feedback.value = 'Ingresa un nombre y selecciona al menos un día.'
    return
  }

  addOrUpdateSchedule({
    id: editingId.value,
    label: label.value.trim(),
    daysOfWeek: daysOfWeek.value,
    time: time.value,
    enabled: enabled.value,
    notes: notes.value.trim()
  })

  feedback.value = editingId.value ? 'Horario actualizado correctamente.' : 'Horario de riego guardado.'
  resetForm()
}

async function requestBrowserNotifications() {
  if (!('Notification' in window)) return
  notificationState.value = await Notification.requestPermission()
}

function formatDays(days: number[]) {
  return dayOptions
    .filter((d) => days.includes(d.value))
    .map((d) => d.label)
    .join(', ')
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Calendario de Riego</h1>
        <p>Configura días y horas de riego y gestiona los recordatorios automáticos (RF1 y RF2).</p>
      </div>
      <div class="btn-row">
        <button
          v-if="notificationState === 'default'"
          type="button"
          class="btn btn-primary"
          @click="requestBrowserNotifications"
        >
          Activar notificaciones del navegador
        </button>
        <span v-else-if="notificationState === 'granted'" class="pill pill-optimal">
          Notificaciones activas
        </span>
      </div>
    </div>

    <section class="card" style="margin-bottom: 1rem">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem">
        <div>
          <h2 class="card-title" style="margin-bottom: 0.2rem">Próximo riego programado</h2>
          <p v-if="nextWatering" style="margin: 0">
            <strong>{{ nextWatering.schedule.label }}</strong> · {{ nextWatering.dayLabel }} a las
            <strong>{{ nextWatering.schedule.time }}</strong>
          </p>
          <p v-else class="muted" style="margin: 0">
            No hay horarios activos. Crea o activa un horario abajo para recibir recordatorios.
          </p>
        </div>
        <span v-if="nextWatering" class="pill pill-info">{{ nextWatering.countdown }}</span>
      </div>
    </section>

    <div class="grid grid-2">
      <section class="card">
        <h2 class="card-title">{{ editingId ? 'Editar horario de riego' : 'Nuevo horario de riego' }}</h2>

        <form @submit.prevent="handleSave">
          <div class="field">
            <label for="schedule-label">Nombre del riego</label>
            <input
              id="schedule-label"
              v-model="label"
              class="input"
              type="text"
              placeholder="Ej. Riego matutino invernadero"
              required
            >
          </div>

          <div class="field">
            <label for="schedule-time">Hora programada</label>
            <input id="schedule-time" v-model="time" class="input" type="time" required>
          </div>

          <div class="field">
            <label>Días de la semana</label>
            <div class="day-chips">
              <button
                v-for="day in dayOptions"
                :key="day.value"
                type="button"
                class="day-chip"
                :class="{ selected: daysOfWeek.includes(day.value) }"
                @click="toggleDay(day.value)"
              >
                {{ day.label }}
              </button>
            </div>
          </div>

          <div class="field">
            <label for="schedule-notes">Observaciones (opcional)</label>
            <input
              id="schedule-notes"
              v-model="notes"
              class="input"
              type="text"
              placeholder="Ej. Usar agua a temperatura ambiente"
            >
          </div>

          <div class="field">
            <label style="display: flex; align-items: center; gap: 0.45rem; cursor: pointer">
              <input v-model="enabled" type="checkbox">
              <span>Horario activo para recordatorios</span>
            </label>
          </div>

          <p v-if="feedback" class="muted" style="margin-bottom: 0.75rem; color: var(--primary)">
            {{ feedback }}
          </p>

          <div class="btn-row">
            <button type="submit" class="btn btn-primary">
              {{ editingId ? 'Actualizar horario' : 'Guardar horario' }}
            </button>
            <button v-if="editingId" type="button" class="btn" @click="resetForm">Cancelar</button>
          </div>
        </form>
      </section>

      <section class="card">
        <h2 class="card-title">Horarios configurados ({{ schedules.length }})</h2>
        <p v-if="schedules.length === 0" class="muted">
          No hay horarios registrados todavía. Crea tu primer horario en el formulario.
        </p>

        <div v-else class="grid" style="gap: 0.75rem; margin-top: 0.75rem">
          <article
            v-for="item in schedules"
            :key="item.id"
            style="border: 1px solid var(--border); border-radius: 12px; padding: 0.85rem"
          >
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
              <strong>{{ item.label }}</strong>
              <span class="pill" :class="item.enabled ? 'pill-optimal' : 'pill-warning'">
                {{ item.enabled ? 'Activo' : 'Pausado' }}
              </span>
            </div>
            <p class="muted" style="margin: 0.35rem 0">
              {{ formatDays(item.daysOfWeek) }} · <strong>{{ item.time }}</strong>
            </p>
            <p v-if="item.notes" class="muted" style="margin: 0 0 0.65rem">{{ item.notes }}</p>
            <div class="btn-row">
              <button type="button" class="btn" @click="toggleSchedule(item.id)">
                {{ item.enabled ? 'Desactivar' : 'Activar' }}
              </button>
              <button type="button" class="btn" @click="startEdit(item)">Editar</button>
              <button type="button" class="btn btn-danger" @click="deleteSchedule(item.id)">Eliminar</button>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>
