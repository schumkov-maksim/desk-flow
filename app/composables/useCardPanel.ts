/**
 * Zustand des Karten-Drawers in der URL:
 *   ?card=<id>     → Karte bearbeiten (verlinkbar)
 *   ?new=<column>  → neue Karte in Spalte
 */
export function useCardPanel() {
  const route = useRoute()
  const router = useRouter()

  const queryString = (key: string) => {
    const value = route.query[key]
    return typeof value === 'string' && value ? value : null
  }

  const cardId = computed(() => queryString('card'))
  const newColumnId = computed(() => queryString('new'))
  const isOpen = computed(() => cardId.value !== null || newColumnId.value !== null)

  function setQuery(patch: Record<string, string | undefined>) {
    const query = { ...route.query, ...patch }
    for (const key of Object.keys(patch)) {
      if (patch[key] === undefined) delete query[key]
    }
    return router.replace({ query })
  }

  const openCard = (id: string) => setQuery({ card: id, new: undefined })
  const openNew = (columnId: string) => setQuery({ new: columnId, card: undefined })
  const close = () => setQuery({ card: undefined, new: undefined })

  return { cardId, newColumnId, isOpen, openCard, openNew, close }
}
