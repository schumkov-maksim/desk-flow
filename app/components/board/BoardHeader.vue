<script setup lang="ts">
import type { Board } from '#shared/types/kanban'

defineProps<{ board: Board }>()
const emit = defineEmits<{ create: [] }>()
</script>

<template>
  <header class="topbar">
    <div class="topbar__heading">
      <p class="topbar__crumb">Projekte / <span>{{ board.title }}</span></p>
      <h1>{{ board.subtitle }}</h1>
    </div>

    <div class="topbar__actions">
      <UiAvatarStack :members="board.members" class="topbar__team" />
      <button class="btn btn--primary topbar__create" type="button" @click="emit('create')">
        <UiIcon name="plus" />
        <span>Neue Aufgabe</span>
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">
.topbar {
  @include flex-center(20px);
  justify-content: space-between;
  padding: 18px 28px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);

  &__heading { min-width: 0; }

  &__crumb {
    font-size: 12px;
    color: var(--text-3);
    span { color: var(--text-2); }
  }

  h1 {
    overflow: hidden;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -.02em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__actions { @include flex-center(14px); }

  @include down(tablet) {
    padding: 14px 22px;
    h1 { font-size: 18px; }
    .btn { height: $touch; }
  }

  @include down(mobile) {
    padding: 10px 16px;

    &__crumb { font-weight: 500; span { color: inherit; } }
    // stärker als .stack { display } von UiAvatarStack
    .topbar__actions > &__team { display: none; }

    // Auf Mobile übernimmt der Floating-Button
    &__create { display: none; }
  }
}
</style>
