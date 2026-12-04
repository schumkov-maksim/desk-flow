<script setup lang="ts">
import type { Member } from '#shared/types/kanban'

withDefaults(defineProps<{ member: Pick<Member, 'name' | 'initials' | 'color'>, size?: 'sm' | 'md' }>(), {
  size: 'md',
})
</script>

<template>
  <span
    class="avatar"
    :class="`avatar--${size}`"
    :style="{ '--av': member.color }"
    :title="member.name"
  >{{ member.initials }}</span>
</template>

<style scoped lang="scss">
.avatar {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--av, var(--c-slate));
  color: #fff;
  font-weight: 600;

  &--md { width: 32px; height: 32px; font-size: 11px; }
  &--sm { width: 24px; height: 24px; font-size: 9px; }
}
</style>
