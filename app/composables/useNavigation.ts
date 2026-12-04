export interface ResolvedNavItem extends NavItem {
  /** Ziel-Route; `null` = deaktiviert („Bald“) */
  href: string | null
  active: boolean
  badge: number | null
}

/** Navigationseinträge mit Ziel, Aktiv-Zustand und Zähler – für Sidebar, Rail und Tab-Leiste */
export function useNavigation() {
  const route = useRoute()
  const boards = useBoardStore()
  const myTasks = useMyTasksStore()

  /** Zuletzt geöffnetes Board, sonst das erste */
  const boardId = computed(() => boards.board?.id ?? boards.boards[0]?.id ?? null)

  const items = computed<ResolvedNavItem[]>(() => NAV_ITEMS.map((item) => {
    const href = item.id === 'board'
      ? (boardId.value ? boardPath(boardId.value) : null)
      : item.to

    const active = item.id === 'board'
      ? route.path.startsWith('/board/')
      : href !== null && route.path === href

    const badge = item.id === 'tasks' && myTasks.open.length ? myTasks.open.length : null

    return { ...item, href, active, badge }
  }))

  return { items, currentBoardId: computed(() => boards.board?.id ?? null) }
}
