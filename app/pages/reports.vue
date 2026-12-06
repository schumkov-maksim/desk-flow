<script setup lang="ts">
import type { BoardReport } from '#shared/types/reports'

const { data: boards, error, status, refresh } = await useFetch<BoardReport[]>('/api/reports')
useHead({ title: 'Berichte · Kanban Desk' })

const boardId = ref('')
const initialToday = useState('reports-today', localDateKey)
const today = ref(initialToday.value)
onMounted(() => { today.value = localDateKey() })

watch(boards, (options) => {
  if (boardId.value && !options?.some(board => board.id === boardId.value)) boardId.value = ''
})

const totals = computed(() => {
  const totals = { open: 0, done: 0, overdue: 0 }

  for (const board of boards.value ?? []) {
    if (boardId.value && board.id !== boardId.value) continue
    totals.open += board.open
    totals.done += board.done
    totals.overdue += board.openDueDates.filter(date => date < today.value).length
  }

  return totals
})
</script>

<template>
  <div class="reports">
    <header class="reports__header">
      <h1>Berichte</h1>
    </header>

    <section class="overview" aria-labelledby="overview-title">
      <div class="overview__header">
        <h2 id="overview-title">Überblick</h2>
        <label v-if="boards?.length" class="field overview__filter">
          <span class="field__label">Board</span>
          <select v-model="boardId" class="input">
            <option value="">Alle Boards</option>
            <option v-for="board in boards" :key="board.id" :value="board.id">{{ board.title }}</option>
          </select>
        </label>
      </div>

      <div v-if="error" class="overview__status">
        <p role="alert">Die Berichte konnten nicht geladen werden.</p>
        <button class="btn btn--ghost" type="button" @click="refresh()">Erneut versuchen</button>
      </div>
      <p v-else-if="status === 'pending'" class="overview__status" role="status">Berichte werden geladen …</p>
      <p v-else-if="!boards?.length" class="overview__status">Es sind noch keine Boards vorhanden.</p>

      <dl v-else class="metrics" aria-live="polite">
        <div class="metric">
          <dt><UiIcon name="tasks" :size="16" /> Offene Karten</dt>
          <dd>{{ totals.open }}</dd>
        </div>
        <div class="metric">
          <dt><UiIcon name="check" :size="16" /> Erledigte Karten</dt>
          <dd>{{ totals.done }}</dd>
        </div>
        <div class="metric" :class="{ 'is-overdue': totals.overdue > 0 }">
          <dt><UiIcon name="calendar" :size="16" /> Überfällige Karten</dt>
          <dd>{{ totals.overdue }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped lang="scss">
.reports {
  height: 100%;
  min-height: 0;
  overflow: auto;

  &__header {
    padding: 18px 28px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);

    h1 { font-size: 20px; letter-spacing: -.02em; }

    @include down(tablet) { padding: 14px 22px; }
    @include down(mobile) { padding: 12px 16px; }
  }
}

.overview {
  display: grid;
  gap: 16px;
  max-width: 1040px;
  padding: 20px 28px 28px;

  &__header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }

  h2 { font-size: 18px; letter-spacing: -.02em; }
  &__filter { width: min(100%, 240px); }
  &__filter .field__label, &__status { color: var(--text-2); }

  @include down(tablet) { padding-inline: 22px; }
  @include down(mobile) {
    padding: 16px;
    &__header { flex-wrap: wrap; align-items: flex-start; }
    &__filter { width: 100%; }
  }
}

.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;

  @include down(mobile) { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}

.metric {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: $radius;
  background: var(--surface);
  box-shadow: $shadow-sm;

  dt {
    @include flex-center(8px);
    color: var(--text-2);
    font-weight: 600;
  }

  dd { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; }
  &.is-overdue dd { color: color-mix(in srgb, var(--c-rose) 75%, var(--text)); }

  @include down(mobile) {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    dd { font-size: 22px; }
  }
}
</style>
