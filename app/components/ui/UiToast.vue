<script setup lang="ts">
const ui = useUiStore()
</script>

<template>
  <Transition name="toast">
    <div v-if="ui.toast" class="toast" :class="`toast--${ui.toast.tone}`" role="status" aria-live="polite">
      <UiIcon :name="ui.toast.tone === 'error' ? 'close' : 'check'" :size="16" />
      {{ ui.toast.message }}
    </div>
  </Transition>
</template>

<style scoped lang="scss">
.toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  z-index: $z-modal + 1;
  @include flex-center(8px);
  padding: 10px 16px;
  border-radius: 10px;
  background: var(--text);
  box-shadow: $shadow-lg;
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  transform: translateX(-50%);

  &--error svg   { color: var(--c-rose); }
  &--success svg { color: var(--c-green); }

  @include down(mobile) {
    bottom: calc(#{$tabbar-h} + 16px + env(safe-area-inset-bottom));
  }
}

.toast-enter-active, .toast-leave-active { transition: opacity .2s, transform .2s $ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translate(-50%, 8px); }
</style>
