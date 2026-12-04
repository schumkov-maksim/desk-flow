<script setup lang="ts">
/**
 * Seitliches Panel von rechts. Das Board bleibt links sichtbar.
 * Auf Mobile bildschirmfüllend.
 */
const props = withDefaults(defineProps<{ open: boolean, labelledby?: string, width?: number }>(), {
  width: 560,
})
const emit = defineEmits<{ close: [] }>()

const panel = useTemplateRef<HTMLElement>('panel')
useOverlay(() => props.open, panel, () => emit('close'))
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="drawer" @mousedown.self="emit('close')">
        <div
          ref="panel"
          class="drawer__panel"
          :style="{ '--drawer-w': `${width}px` }"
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
.drawer {
  position: fixed;
  inset: 0;
  z-index: $z-modal;
  display: flex;
  justify-content: flex-end;
  background: rgba(22, 22, 42, .28);

  &__panel {
    display: flex;
    flex-direction: column;
    width: min(var(--drawer-w), 100%);
    height: 100%;
    overflow: hidden;
    border-left: 1px solid var(--border);
    background: var(--surface);
    box-shadow: -18px 0 40px rgba(22, 22, 42, .14);
  }

  @include down(mobile) {
    &__panel { width: 100%; border-left: 0; }
  }
}

// Panel gleitet von rechts herein, Hintergrund blendet ein
.drawer-enter-active,
.drawer-leave-active {
  transition: background-color .25s ease;
  .drawer__panel { transition: transform .3s $ease; }
}
.drawer-enter-from,
.drawer-leave-to {
  background-color: transparent;
  .drawer__panel { transform: translateX(100%); }
}
</style>
