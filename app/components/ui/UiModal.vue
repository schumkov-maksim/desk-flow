<script setup lang="ts">
/** Zentriertes Dialogfenster; auf Mobile als Bottom-Sheet. */
const props = defineProps<{ open: boolean, labelledby?: string }>()
const emit = defineEmits<{ close: [] }>()

const panel = useTemplateRef<HTMLElement>('panel')
useOverlay(() => props.open, panel, () => emit('close'))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal" @mousedown.self="emit('close')">
        <div
          ref="panel"
          class="modal__panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="labelledby"
        >
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.modal {
  position: fixed;
  inset: 0;
  z-index: $z-modal;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(22, 22, 42, .45);
  backdrop-filter: blur(3px);

  &__panel {
    display: flex;
    flex-direction: column;
    width: min(680px, 100%);
    max-height: calc(100dvh - 48px);
    overflow: hidden;
    border-radius: $radius-lg;
    background: var(--surface);
    box-shadow: $shadow-lg;
  }

  @include down(mobile) {
    align-items: end;
    padding: 0;

    &__panel {
      width: 100%;
      max-height: 94dvh;
      border-radius: 20px 20px 0 0;
    }
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity .2s ease;
  .modal__panel { transition: transform .25s $ease; }
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  .modal__panel { transform: translateY(16px) scale(.98); }
}
@include down(mobile) {
  .modal-enter-from .modal__panel,
  .modal-leave-to .modal__panel { transform: translateY(100%); }
}
</style>
