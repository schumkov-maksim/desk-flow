<script setup lang="ts">
import type { TaskItem } from '#shared/types/kanban'

const myTasks = useMyTasksStore()
const ui = useUiStore()

// Beim Öffnen immer frische Daten (Änderungen auf Boards)
await useAsyncData('my-tasks', () => myTasks.fetch().then(() => true))

useHead({ title: 'Meine Aufgaben · Kanban Desk' })

type Tab = 'open' | 'done'
const tab = ref<Tab>('open')

// ---------- Gruppierung nach Fälligkeit ----------
const GROUPS = [
  { id: 'overdue', title: 'Überfällig', tone: 'warn' },
  { id: 'today', title: 'Heute', tone: 'warn' },
  { id: 'week', title: 'Nächste 7 Tage', tone: 'default' },
  { id: 'later', title: 'Später', tone: 'default' },
  { id: 'none', title: 'Ohne Fälligkeit', tone: 'muted' },
] as const

type GroupId = (typeof GROUPS)[number]['id']

function groupOf(task: TaskItem): GroupId {
  if (!task.card.dueDate) return 'none'
  const days = daysUntil(task.card.dueDate)
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  if (days <= 7) return 'week'
  return 'later'
}

const PRIORITY_RANK = { high: 0, mid: 1, low: 2 } as const
const byDueThenPriority = (a: TaskItem, b: TaskItem) =>
  (a.card.dueDate ?? '9999').localeCompare(b.card.dueDate ?? '9999')
  || (a.card.priority ? PRIORITY_RANK[a.card.priority] : 3) - (b.card.priority ? PRIORITY_RANK[b.card.priority] : 3)

const groups = computed(() =>
  GROUPS
    .map(group => ({
      ...group,
      tasks: myTasks.open.filter(t => groupOf(t) === group.id).sort(byDueThenPriority),
    }))
    .filter(group => group.tasks.length > 0),
)

// ---------- Erledigen ----------
const busyId = ref<string | null>(null)

async function complete(task: TaskItem) {
  busyId.value = task.card.id
  try {
    await myTasks.complete(task)
    ui.notify(`„${task.card.title}“ erledigt`)
  }
  catch {
    ui.notify('Konnte nicht gespeichert werden', 'error')
  }
  finally {
    busyId.value = null
  }
}
</script>

<template>
  <div class="page">
    <header class="head">
      <div>
        <p class="head__crumb">
          <template v-if="myTasks.user">Hallo {{ myTasks.user.name.split(' ')[0] }}</template>
          <template v-else>Arbeitsbereich</template>
        </p>
        <h1>Meine Aufgaben</h1>
      </div>
      <UiAvatar v-if="myTasks.user" :member="myTasks.user" class="head__avatar" />
    </header>

    <div class="toolbar">
      <div class="tabs" role="tablist" aria-label="Filter">
        <button
          type="button"
          role="tab"
          class="tab"
          :class="{ 'is-active': tab === 'open' }"
          :aria-selected="tab === 'open'"
          @click="tab = 'open'"
        >
          Offen <span class="tab__count">{{ myTasks.open.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="tab"
          :class="{ 'is-active': tab === 'done' }"
          :aria-selected="tab === 'done'"
          @click="tab = 'done'"
        >
          Erledigt <span class="tab__count">{{ myTasks.done.length }}</span>
        </button>
      </div>
    </div>

    <div class="content">
      <!-- Offen: nach Fälligkeit gruppiert -->
      <template v-if="tab === 'open'">
        <section v-for="group in groups" :key="group.id" class="group">
          <h2 class="group__title" :class="`is-${group.tone}`">
            {{ group.title }} <span>{{ group.tasks.length }}</span>
          </h2>
          <TransitionGroup tag="ul" name="list" class="group__list">
            <TaskRow
              v-for="task in group.tasks"
              :key="task.card.id"
              :task="task"
              :busy="busyId === task.card.id"
              @complete="complete"
            />
          </TransitionGroup>
        </section>

        <div v-if="!groups.length" class="empty">
          <UiIcon name="check" :size="28" />
          <h2>Alles erledigt</h2>
          <p>Dir sind gerade keine offenen Aufgaben zugewiesen.</p>
        </div>
      </template>

      <!-- Erledigt -->
      <template v-else>
        <ul v-if="myTasks.done.length" class="group__list">
          <TaskRow v-for="task in myTasks.done" :key="task.card.id" :task="task" />
        </ul>
        <div v-else class="empty">
          <UiIcon name="tasks" :size="28" />
          <h2>Noch nichts erledigt</h2>
          <p>Abgeschlossene Aufgaben erscheinen hier.</p>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
}

.head {
  @include flex-center(16px);
  justify-content: space-between;
  padding: 18px 28px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);

  &__crumb { font-size: 12px; color: var(--text-3); }

  h1 {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -.02em;
  }

  @include down(tablet) { padding: 14px 22px; h1 { font-size: 18px; } }
  @include down(mobile) { padding: 12px 16px; }
}

.toolbar {
  padding: 16px 28px 0;
  @include down(tablet) { padding: 16px 22px 0; }
  @include down(mobile) { padding: 12px 16px 0; }
}

.tabs {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--surface-2);

  @include down(mobile) { display: flex; }
}

.tab {
  @include flex-center(6px);
  justify-content: center;
  padding: 7px 14px;
  border-radius: 8px;
  font-weight: 500;
  color: var(--text-2);
  @include focus-ring;

  @include down(mobile) { flex: 1; height: 36px; }

  &.is-active {
    background: var(--surface);
    box-shadow: $shadow-sm;
    color: var(--text);
  }

  &__count {
    padding: 0 7px;
    border-radius: 99px;
    background: var(--surface-2);
    font-size: 11px;
    font-weight: 600;
  }
}

.content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  max-width: 920px;
  padding: 20px 28px 40px;

  @include down(tablet) { padding: 20px 22px 32px; }
  @include down(mobile) { padding: 16px 16px 32px; gap: 20px; }
}

.group {
  display: flex;
  flex-direction: column;
  gap: 10px;

  &__title {
    @include flex-center(8px);
    @include label-caps;
    color: var(--text-2);

    span {
      padding: 0 7px;
      border-radius: 99px;
      background: var(--surface-2);
      letter-spacing: 0;
    }

    &.is-warn  { color: var(--c-rose); }
    &.is-muted { color: var(--text-3); }
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    list-style: none;
  }
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 56px 16px;
  border: 2px dashed var(--border);
  border-radius: $radius-lg;
  text-align: center;
  color: var(--text-3);

  svg { margin-bottom: 6px; color: var(--c-green); }
  h2  { font-size: 16px; color: var(--text); }
}

// Erledigte Aufgaben gleiten heraus
.list-leave-active { transition: opacity .25s, transform .25s $ease; }
.list-leave-to     { opacity: 0; transform: translateX(16px); }
.list-move         { transition: transform .25s $ease; }
</style>
