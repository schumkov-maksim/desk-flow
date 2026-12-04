import { defineStore } from 'pinia'

/** Reiner UI-Zustand (nicht persistiert) */
export const useUiStore = defineStore('ui', () => {
  /** Auf Mobile sichtbare Spalte */
  const mobileColumnId = ref<string | null>(null)

  /** Kurze Rückmeldung (z. B. Fehler beim Speichern) */
  const toast = ref<{ message: string, tone: 'error' | 'success' } | null>(null)
  let toastTimer: ReturnType<typeof setTimeout> | undefined

  function notify(message: string, tone: 'error' | 'success' = 'success') {
    toast.value = { message, tone }
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast.value = null), 3500)
  }

  return { mobileColumnId, toast, notify }
})
