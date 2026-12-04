<script setup lang="ts">
import type { Card } from '#shared/types/kanban'

const props = defineProps<{ card: Card, done?: boolean }>()
const emit = defineEmits<{ open: [id: string] }>()

const store = useBoardStore()

const tags = computed(() => props.card.tagIds.map(id => store.tagMap.get(id)).filter(t => !!t))
const assignees = computed(() => props.card.assigneeIds.map(id => store.memberMap.get(id)).filter(m => !!m))
const checklist = computed(() => checklistProgress(props.card))
const due = computed(() => (props.card.dueDate && !props.done ? formatDue(props.card.dueDate) : null))

/** Fortschrittsbalken nur bei laufenden Karten mit Checkliste */
const showProgress = computed(() => !props.done && checklist.value.total > 0 && checklist.value.done > 0 && checklist.value.done < checklist.value.total)
</script>

<template>
  <article
    class="card"
    :class="{ 'card--done': done }"
    :data-card-id="card.id"
    tabindex="0"
    role="button"
    :aria-label="`Aufgabe öffnen: ${card.title}`"
    @click="emit('open', card.id)"
    @keydown.enter.prevent="emit('open', card.id)"
  >
    <div v-if="tags.length" class="card__tags">
      <UiTag v-for="tag in tags" :key="tag.id" :color="tag.color">{{ tag.label }}</UiTag>
    </div>

    <h3 class="card__title">{{ card.title }}</h3>

    <p v-if="card.description" class="card__desc">{{ card.description }}</p>

    <UiProgress v-if="showProgress" :value="checklist.percent" label="Fortschritt" />

    <footer class="card__meta">
      <span v-if="done" class="meta meta--ok"><UiIcon name="check" :size="14" />Fertig</span>
      <UiPriority v-else-if="card.priority && !due" :priority="card.priority" />
      <span v-if="due" class="meta" :class="{ 'meta--warn': due.tone === 'warn' }">
        <UiIcon name="calendar" :size="14" />{{ due.label }}
      </span>
      <span v-if="checklist.total && !done" class="meta" :class="{ 'meta--ok': checklist.done === checklist.total }">
        <UiIcon name="tasks" :size="14" />{{ checklist.done }}/{{ checklist.total }}
      </span>
      <span v-if="card.comments.length" class="meta" :title="`${card.comments.length} Kommentare`">
        <UiIcon name="comment" :size="14" />{{ card.comments.length }}
      </span>
      <UiAvatarStack v-if="assignees.length" :members="assignees" size="sm" :max="3" class="card__people" />
    </footer>
  </article>
</template>

<style scoped lang="scss">
.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid transparent;
  border-radius: $radius;
  background: var(--surface);
  box-shadow: $shadow-sm;
  cursor: grab;
  user-select: none;
  transition: transform .2s $ease, box-shadow .2s $ease, border-color .2s;
  @include focus-ring;

  @include hover {
    transform: translateY(-2px);
    box-shadow: $shadow-md;
    border-color: var(--border);
  }

  &--done {
    opacity: .85;
    .card__title { color: var(--text-3); text-decoration: line-through; }
  }

  // Drag & Drop (Klassen von SortableJS)
  &--ghost {
    border: 2px dashed color-mix(in srgb, var(--primary) 45%, transparent);
    background: color-mix(in srgb, var(--primary) 6%, transparent);
    box-shadow: none;
    > * { visibility: hidden; }
  }

  &--dragging {
    cursor: grabbing;
    opacity: 1 !important;
    transform: rotate(-2deg);
    box-shadow: $shadow-lg;
    border-color: color-mix(in srgb, var(--primary) 40%, transparent);
  }

  &__tags  { display: flex; flex-wrap: wrap; gap: 6px; }
  &__title { font-size: 14px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }

  &__desc {
    display: -webkit-box;
    overflow: hidden;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    font-size: 13px;
    color: var(--text-2);
  }

  &__meta {
    @include flex-center(12px);
    min-height: 24px;
    padding-top: 2px;
  }

  &__people { margin-left: auto; }

  @include down(mobile) {
    padding: 16px;
    &__title { font-size: 15px; }
  }
}

.meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-3);

  &--warn { color: var(--c-rose); }
  &--ok   { color: var(--c-green); }
}
</style>
