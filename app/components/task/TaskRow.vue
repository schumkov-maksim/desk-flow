<script setup lang="ts">
import type { TaskItem } from '#shared/types/kanban'

const props = defineProps<{ task: TaskItem, busy?: boolean }>()
const emit = defineEmits<{ complete: [task: TaskItem] }>()

const done = computed(() => props.task.column.isDone)
const due = computed(() => (props.task.card.dueDate && !done.value ? formatDue(props.task.card.dueDate) : null))
const checklist = computed(() => checklistProgress(props.task.card))
const href = computed(() => `${boardPath(props.task.board.id)}?card=${encodeURIComponent(props.task.card.id)}`)
</script>

<template>
  <li class="task" :class="{ 'task--done': done }">
    <button
      class="task__check"
      type="button"
      :disabled="done || busy || !task.doneColumnId"
      :aria-label="done ? 'Erledigt' : `„${task.card.title}“ als erledigt markieren`"
      :title="done ? 'Erledigt' : 'Als erledigt markieren'"
      @click="emit('complete', task)"
    >
      <UiIcon name="check" :size="14" />
    </button>

    <NuxtLink :to="href" class="task__link">
      <span class="task__title">{{ task.card.title }}</span>

      <span class="task__meta">
        <span class="task__board">
          <span class="task__dot" :style="{ '--dot': `var(--c-${task.board.color})` }" />
          {{ task.board.title }}
        </span>
        <span class="task__column" :style="{ '--col': `var(--c-${task.column.color})` }">{{ task.column.title }}</span>
        <UiTag v-for="tag in task.tags" :key="tag.id" :color="tag.color" class="task__tag">{{ tag.label }}</UiTag>
      </span>
    </NuxtLink>

    <span class="task__side">
      <UiPriority v-if="task.card.priority && !done" :priority="task.card.priority" />
      <span v-if="checklist.total" class="task__info">
        <UiIcon name="tasks" :size="14" />{{ checklist.done }}/{{ checklist.total }}
      </span>
      <span v-if="due" class="task__info" :class="{ 'is-warn': due.tone === 'warn' }">
        <UiIcon name="calendar" :size="14" />{{ due.label }}
      </span>
    </span>
  </li>
</template>

<style scoped lang="scss">
.task {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border: 1px solid transparent;
  border-radius: $radius;
  background: var(--surface);
  box-shadow: $shadow-sm;
  transition: border-color .15s, box-shadow .15s;

  @include hover { border-color: var(--border); box-shadow: $shadow-md; }

  &__check {
    @include grid-center;
    width: 24px;
    height: 24px;
    border: 2px solid #c9cce0;
    border-radius: 50%;
    color: transparent;
    transition: border-color .15s, background .15s, color .15s;
    @include focus-ring;

    &:not(:disabled) {
      @include hover { border-color: var(--c-green); color: var(--c-green); }
    }
  }

  &__link {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    border-radius: 6px;
    @include focus-ring;
  }

  &__title {
    overflow: hidden;
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__meta {
    @include flex-center(8px);
    flex-wrap: wrap;
    font-size: 12px;
    color: var(--text-3);
  }

  &__board { @include flex-center(5px); font-weight: 500; color: var(--text-2); }

  &__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--dot);
  }

  &__column {
    padding: 1px 7px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--col) 14%, transparent);
    font-weight: 600;
    color: color-mix(in srgb, var(--col) 75%, black);
  }

  &__side {
    @include flex-center(14px);
    justify-content: flex-end;
  }

  &__info {
    @include flex-center(4px);
    font-size: 12px;
    font-weight: 500;
    color: var(--text-3);
    white-space: nowrap;

    &.is-warn { color: var(--c-rose); }
  }

  // Erledigt
  &--done {
    opacity: .75;
    .task__title { color: var(--text-3); text-decoration: line-through; }
    .task__check { border-color: var(--c-green); background: var(--c-green); color: #fff; cursor: default; }
  }

  @include down(mobile) {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 6px 12px;
    padding: 14px;

    &__title { white-space: normal; }
    // stärker als .tag { display } von UiTag
    .task__meta > &__tag { display: none; }
    &__side  { grid-column: 2; justify-content: flex-start; }
    &__check { width: 28px; height: 28px; align-self: start; }
  }
}
</style>
