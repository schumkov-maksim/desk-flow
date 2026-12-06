<script setup lang="ts">
import type { CalendarEntry, CalendarResponse } from '#shared/types/calendar'
import type { Card } from '#shared/types/kanban'

const ui = useUiStore()
const store = useBoardStore()
const myTasks = useMyTasksStore()

const { data, error, status, refresh } = await useFetch<CalendarResponse>('/api/calendar')
useHead({ title: 'Kalender · Kanban Desk' })

const dateKey = (date: Date) => date.toISOString().replace(/T.*/, '')
const dateOf = (key: string) => new Date(`${key}T00:00:00Z`)

function todayKey() {
  const now = new Date()
  return dateKey(new Date(now.getTime() - now.getTimezoneOffset() * 60_000))
}

const initialToday = useState('calendar-today', todayKey)
const today = ref(initialToday.value)
const pickedDay = useState<string | null>('calendar-picked-day', () => null)
const selectedDay = computed({
  get: () => pickedDay.value ?? today.value,
  set: (day: string) => { pickedDay.value = day },
})
onMounted(() => { today.value = todayKey() })

const monthFormat = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'full', timeZone: 'UTC' })
const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const month = computed(() => dateOf(`${selectedDay.value.slice(0, 7)}-01`))
const monthLabel = computed(() => monthFormat.format(month.value))
const selectedLabel = computed(() => dayFormat.format(dateOf(selectedDay.value)))

function changeMonth(offset: number) {
  const date = new Date(month.value)
  date.setUTCMonth(date.getUTCMonth() + offset)
  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return
  selectedDay.value = dateKey(date)
}

function goToToday() {
  today.value = todayKey()
  pickedDay.value = null
}

const boardsById = computed(() => new Map(data.value?.boards.map(board => [board.id, board])))
const creatableBoards = computed(() => data.value?.boards.filter(board => board.columns.length > 0) ?? [])

const entriesByDay = computed(() => {
  const grouped = new Map<string, CalendarEntry[]>()
  for (const entry of data.value?.entries ?? []) {
    const entries = grouped.get(entry.dueDate) ?? []
    entries.push(entry)
    grouped.set(entry.dueDate, entries)
  }
  for (const entries of grouped.values()) {
    entries.sort((a, b) => Number(a.isDone) - Number(b.isDone) || a.title.localeCompare(b.title, 'de'))
  }
  return grouped
})

const days = computed(() => {
  const first = new Date(month.value)
  const offset = (first.getUTCDay() + 6) % 7
  const end = new Date(first)
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  first.setUTCDate(first.getUTCDate() - offset)

  return Array.from({ length: Math.ceil((offset + end.getUTCDate()) / 7) * 7 }, (_, index) => {
    const date = new Date(first)
    date.setUTCDate(date.getUTCDate() + index)
    const key = dateKey(date)
    const available = date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999
    return {
      key,
      number: date.getUTCDate(),
      label: dayFormat.format(date),
      outside: date.getUTCMonth() !== month.value.getUTCMonth(),
      available,
      entries: entriesByDay.value.get(key) ?? [],
    }
  })
})

const selectedEntries = computed(() => entriesByDay.value.get(selectedDay.value) ?? [])
const creating = ref(false)

function onCreated(entry: CalendarEntry) {
  if (data.value) data.value = { ...data.value, entries: [...data.value.entries, entry] }
  selectedDay.value = entry.dueDate
  creating.value = false
  ui.notify('Aufgabe angelegt')
}

// Der Griff fängt Maus und Touch ab; das Datum unter dem Zeiger ist das Ziel.
const drag = shallowRef<{ pointerId: number, entry: CalendarEntry } | null>(null)
const dropDay = ref<string | null>(null)
const saving = ref(false)

function startDrag(event: PointerEvent, entry: CalendarEntry) {
  if (saving.value || drag.value || event.button !== 0 || !event.isPrimary) return
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  drag.value = { pointerId: event.pointerId, entry }
}

function dayAtPointer(event: PointerEvent) {
  return document.elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>('[data-calendar-day]')?.dataset.calendarDay ?? null
}

function moveDrag(event: PointerEvent) {
  if (drag.value?.pointerId === event.pointerId) dropDay.value = dayAtPointer(event)
}

function cancelDrag(event: PointerEvent) {
  if (drag.value?.pointerId !== event.pointerId) return
  drag.value = null
  dropDay.value = null
}

async function endDrag(event: PointerEvent) {
  if (drag.value?.pointerId !== event.pointerId) return
  const { entry } = drag.value
  const dueDate = dayAtPointer(event)
  cancelDrag(event)
  if (!dueDate || dueDate === entry.dueDate) return

  saving.value = true
  try {
    await $fetch<Card>(`/api/boards/${entry.boardId}/cards/${entry.id}`, { method: 'PATCH', body: { dueDate } })
    if (data.value) {
      data.value = {
        ...data.value,
        entries: data.value.entries.map(current => current.boardId === entry.boardId && current.id === entry.id
          ? { ...current, dueDate }
          : current),
      }
    }
    selectedDay.value = dueDate
    void myTasks.fetch().catch(() => {})
    ui.notify('Fälligkeit geändert')
  }
  catch {
    ui.notify('Die Fälligkeit konnte nicht gespeichert werden', 'error')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="calendar">
    <header class="calendar__header">
      <h1>Kalender</h1>
      <button class="btn btn--primary" type="button" :disabled="!creatableBoards.length" @click="creating = true">
        <UiIcon name="plus" :size="16" /> Neue Aufgabe
      </button>
    </header>

    <div v-if="error" class="calendar__status">
      <p role="alert">Der Kalender konnte nicht geladen werden.</p>
      <button class="btn btn--ghost" type="button" @click="refresh()">Erneut versuchen</button>
    </div>
    <p v-else-if="status === 'pending'" class="calendar__status" role="status">Kalender wird geladen …</p>

    <div v-else class="calendar__content">
      <div class="calendar__toolbar">
        <h2 aria-live="polite">{{ monthLabel }}</h2>
        <div class="calendar__controls">
          <button class="icon-btn" type="button" aria-label="Vorheriger Monat" @click="changeMonth(-1)">
            <UiIcon name="chevronLeft" />
          </button>
          <button class="btn btn--ghost" type="button" @click="goToToday">Heute</button>
          <button class="icon-btn" type="button" aria-label="Nächster Monat" @click="changeMonth(1)">
            <UiIcon name="chevronRight" />
          </button>
        </div>
      </div>

      <div class="month" :aria-label="monthLabel" role="group">
        <div v-for="weekday in weekdays" :key="weekday" class="month__weekday">{{ weekday }}</div>
        <div
          v-for="day in days"
          :key="day.key"
          class="day"
          :class="{ 'is-outside': day.outside, 'is-selected': day.key === selectedDay, 'is-target': day.key === dropDay }"
          :data-calendar-day="day.available ? day.key : undefined"
        >
          <button
            class="day__button"
            type="button"
            :disabled="!day.available"
            :aria-label="`${day.label}, ${day.entries.length} ${day.entries.length === 1 ? 'Aufgabe' : 'Aufgaben'}`"
            :aria-pressed="day.key === selectedDay"
            :aria-current="day.key === today ? 'date' : undefined"
            @click="selectedDay = day.key"
          >
            <span class="day__number">{{ day.number }}</span>
            <span v-if="day.entries.length" class="day__count" aria-hidden="true">{{ day.entries.length }}</span>
          </button>

          <ul v-if="day.entries.length" class="day__entries">
            <template v-for="entry in day.entries" :key="`${entry.boardId}/${entry.id}`">
              <CalendarCard
                v-if="boardsById.has(entry.boardId)"
                :entry="entry"
                :board="boardsById.get(entry.boardId)!"
                :busy="saving"
                @drag-start="startDrag"
                @drag-move="moveDrag"
                @drag-end="endDrag"
                @drag-cancel="cancelDrag"
              />
            </template>
          </ul>
        </div>
      </div>

      <section class="agenda" aria-labelledby="calendar-day-title">
        <h2 id="calendar-day-title">{{ selectedLabel }}</h2>
        <ul v-if="selectedEntries.length" class="agenda__entries">
          <template v-for="entry in selectedEntries" :key="`${entry.boardId}/${entry.id}`">
            <CalendarCard
              v-if="boardsById.has(entry.boardId)"
              :entry="entry"
              :board="boardsById.get(entry.boardId)!"
              :busy="saving"
              @drag-start="startDrag"
              @drag-move="moveDrag"
              @drag-end="endDrag"
              @drag-cancel="cancelDrag"
            />
          </template>
        </ul>
        <p v-else>Keine fälligen Aufgaben.</p>
      </section>
    </div>

    <CalendarCreateDialog
      :open="creating"
      :day="selectedDay"
      :boards="creatableBoards"
      :preferred-board-id="store.board?.id"
      @close="creating = false"
      @created="onCreated"
    />
  </div>
</template>

<style scoped lang="scss">
.calendar {
  height: 100%;
  min-height: 0;
  overflow: auto;

  &__header, &__toolbar, &__controls { @include flex-center(8px); }
  &__header, &__toolbar { justify-content: space-between; }

  &__header {
    padding: 18px 28px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);

    h1 { font-size: 20px; letter-spacing: -.02em; }
  }

  &__content, &__status { padding: 18px 28px 28px; }
  &__toolbar { margin-bottom: 12px; }
  &__toolbar h2 { font-size: 18px; letter-spacing: -.02em; }
  &__controls { gap: 2px; }

  @include down(tablet) {
    &__header, &__content, &__status { padding-inline: 22px; }
  }

  @include down(mobile) {
    &__header, &__content, &__status { padding: 12px 16px; }
    &__header h1, &__toolbar h2 { font-size: 16px; }
    &__controls .btn { padding-inline: 8px; }
    &__controls .icon-btn { width: 36px; }
  }
}

.month {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: $radius-lg;
  background: var(--surface);
  box-shadow: $shadow-sm;

  &__weekday {
    padding: 9px 0;
    background: var(--surface-2);
    color: var(--text-2);
    text-align: center;
    @include label-caps;
  }
}

.day {
  display: flex;
  flex-direction: column;
  min-height: 106px;
  min-width: 0;
  padding: 4px;
  border-top: 1px solid var(--border);
  border-inline-end: 1px solid var(--border);

  &:nth-child(7n) { border-inline-end: 0; }
  &.is-outside { background: var(--bg); }
  &.is-outside .day__number { color: var(--text-2); }
  &.is-selected { box-shadow: inset 0 0 0 2px var(--primary); }
  &.is-target { background: var(--primary-soft); box-shadow: inset 0 0 0 2px var(--primary); }

  &__button {
    display: flex;
    align-items: center;
    min-height: 32px;
    width: 100%;
    padding: 2px;
    border-radius: $radius-sm;
    @include focus-ring;
  }

  &__number {
    @include grid-center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font-size: 12px;
    font-weight: 600;
  }

  &__button[aria-current="date"] &__number { color: #fff; background: var(--primary); }
  &__count { display: none; }
  &__entries { display: grid; gap: 4px; list-style: none; }

  @include down(mobile) {
    min-height: 0;
    padding: 0;

    &__button {
      flex-direction: column;
      justify-content: center;
      min-height: 43px;
      gap: 1px;
    }

    &__number { width: 23px; height: 23px; }
    &__count { display: block; color: var(--text-2); font-size: 10px; line-height: 1; }
    &__entries { display: none; }
  }
}

.agenda {
  display: none;

  @include down(mobile) {
    display: grid;
    gap: 8px;
    padding: 16px 0;

    h2 { font-size: 14px; }
    p { color: var(--text-2); }
    &__entries { display: grid; gap: 6px; list-style: none; }
  }
}
</style>
