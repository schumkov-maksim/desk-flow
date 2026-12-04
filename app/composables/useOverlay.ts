import type { Ref } from 'vue'

/**
 * Gemeinsames Verhalten für Modal & Drawer:
 * Escape schließt, Body-Scroll gesperrt, Fokus beim Öffnen hinein und beim Schließen zurück.
 */
export function useOverlay(open: () => boolean, panel: Readonly<Ref<HTMLElement | null>>, onClose: () => void) {
  let lastFocused: HTMLElement | null = null

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') onClose()
  }

  function release() {
    document.body.style.overflow = ''
    document.removeEventListener('keydown', onKeydown)
  }

  watch(open, async (isOpen, wasOpen) => {
    if (!import.meta.client) return
    if (isOpen) {
      lastFocused = document.activeElement as HTMLElement | null
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      panel.value?.querySelector<HTMLElement>('[autofocus], input, textarea, button')?.focus()
    }
    else if (wasOpen) {
      release()
      lastFocused?.focus()
    }
  }, { immediate: true })

  onBeforeUnmount(() => {
    if (import.meta.client) release()
  })
}
