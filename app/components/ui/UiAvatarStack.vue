<script setup lang="ts">
import type { Member } from '#shared/types/kanban'

const props = withDefaults(defineProps<{ members: Member[], size?: 'sm' | 'md', max?: number }>(), {
  size: 'md',
  max: 4,
})

const visible = computed(() => props.members.slice(0, props.max))
const rest = computed(() => props.members.length - visible.value.length)
</script>

<template>
  <div class="stack" :class="`stack--${size}`">
    <UiAvatar v-for="m in visible" :key="m.id" :member="m" :size="size" />
    <UiAvatar v-if="rest > 0" :member="{ name: `${rest} weitere`, initials: `+${rest}`, color: 'var(--surface-2)' }" :size="size" class="stack__more" />
  </div>
</template>

<style scoped lang="scss">
.stack {
  display: flex;

  > * {
    border: 2px solid var(--surface);
    box-sizing: content-box;
  }
  > * + * { margin-left: -8px; }

  &--sm > * + * { margin-left: -6px; }
  // stärker als .avatar { color } von UiAvatar
  > .stack__more { color: var(--text-2); }
}
</style>
