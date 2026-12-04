<script setup lang="ts">
import type { Priority } from '#shared/types/kanban'

defineProps<{ priority: Priority }>()
</script>

<template>
  <span class="priority" :class="`priority--${priority}`">{{ PRIORITY_LABELS[priority] }}</span>
</template>

<style scoped lang="scss">
$priorities: (
  low:  var(--c-slate),
  mid:  #d97706,
  high: var(--c-rose),
);

.priority {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--p);

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  @each $name, $color in $priorities {
    &--#{$name} { --p: #{$color}; }
  }
}
</style>
