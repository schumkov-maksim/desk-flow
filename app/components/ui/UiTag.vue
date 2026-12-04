<script setup lang="ts">
import type { TagColor } from '#shared/types/kanban'

defineProps<{ color: TagColor }>()
</script>

<template>
  <span class="tag" :class="`tag--${color}`"><slot /></span>
</template>

<style scoped lang="scss">
.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: $radius-sm;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  color: var(--t);
  background: color-mix(in srgb, var(--t) 12%, transparent);

  @each $name, $color in $tag-colors {
    &--#{$name} { --t: #{$color}; }
  }
}
</style>
