<script setup lang="ts">
import type { CalendarEntry } from '#shared/types/calendar'
import type { BoardSummary } from '#shared/types/kanban'

const props = defineProps<{ entry: CalendarEntry, board: BoardSummary, busy: boolean }>()
const emit = defineEmits<{
  dragStart: [event: PointerEvent, entry: CalendarEntry]
  dragMove: [event: PointerEvent]
  dragEnd: [event: PointerEvent]
  dragCancel: [event: PointerEvent]
}>()

const to = computed(() => ({ path: boardPath(props.board.id), query: { card: props.entry.id } }))
</script>

<template>
  <li class="entry" :class="{ 'is-done': entry.isDone }" :style="{ '--board-color': `var(--c-${board.color})` }">
    <NuxtLink :to="to" class="entry__link" :title="`${entry.title} · ${board.title}`">
      <span class="entry__title">{{ entry.title }}</span>
      <span class="entry__board">{{ board.title }}<span v-if="entry.isDone" class="sr-only"> · Erledigt</span></span>
    </NuxtLink>
    <span
      class="entry__grip"
      :class="{ 'is-busy': busy }"
      aria-hidden="true"
      title="Fälligkeit verschieben"
      @pointerdown="emit('dragStart', $event, entry)"
      @pointermove="emit('dragMove', $event)"
      @pointerup="emit('dragEnd', $event)"
      @pointercancel="emit('dragCancel', $event)"
      @lostpointercapture="emit('dragCancel', $event)"
    >
      <UiIcon name="grip" :size="14" />
    </span>
  </li>
</template>

<style scoped lang="scss">
.entry {
  display: flex;
  min-width: 0;
  border-inline-start: 3px solid var(--board-color);
  border-radius: $radius-sm;
  background: color-mix(in srgb, var(--board-color) 12%, var(--surface));

  &__link {
    display: grid;
    flex: 1;
    min-width: 0;
    padding: 5px 0 5px 6px;
    border-radius: $radius-sm;
    @include focus-ring;
  }

  &__title, &__board {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__title { font-size: 13px; font-weight: 600; }
  &__board { font-size: 11px; color: var(--text-2); }

  &.is-done &__title { text-decoration: line-through; color: var(--text-2); }

  &__grip {
    @include grid-center;
    flex: 0 0 22px;
    color: var(--text-2);
    cursor: grab;
    touch-action: none;
    user-select: none;

    &:active { cursor: grabbing; }
    &.is-busy { cursor: wait; }
    svg { stroke-width: 3; }
  }

  @include down(mobile) {
    &__link { padding: 8px 0 8px 10px; }
    &__grip { flex-basis: 44px; }
  }
}
</style>
