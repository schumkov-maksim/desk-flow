<script setup lang="ts">
import type { Column } from '#shared/types/kanban'

defineProps<{ columns: Column[] }>()
const active = defineModel<string | null>({ required: true })
</script>

<template>
  <nav class="status" role="tablist" aria-label="Status">
    <button
      v-for="column in columns"
      :key="column.id"
      type="button"
      role="tab"
      class="status__tab"
      :class="{ 'is-active': column.id === active }"
      :aria-selected="column.id === active"
      :style="{ '--col': `var(--c-${column.color})` }"
      @click="active = column.id"
    >
      <span class="status__dot" />
      {{ column.title }}
      <span class="status__count">{{ column.cardIds.length }}</span>
    </button>
  </nav>
</template>

<style scoped lang="scss">
.status {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  overflow-x: auto;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  scroll-snap-type: x proximity;
  scroll-padding: 0 16px;
  @include hide-scrollbar;

  &__tab {
    @include flex-center(7px);
    flex-shrink: 0;
    height: 38px;
    padding: 0 14px;
    border-radius: 99px;
    background: var(--surface-2);
    font-weight: 600;
    color: var(--text-2);
    scroll-snap-align: start;
    transition: background .2s, color .2s;
    @include focus-ring;

    &.is-active {
      background: var(--col);
      color: #fff;

      .status__dot   { background: #fff; }
      .status__count { background: rgba(255, 255, 255, .25); color: #fff; }
    }
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--col);
  }

  &__count {
    padding: 0 7px;
    border-radius: 99px;
    background: var(--surface);
    font-size: 11px;
  }
}
</style>
