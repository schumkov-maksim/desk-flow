import type { IconName } from '~/components/ui/UiIcon.vue'

export interface NavItem {
  id: 'board' | 'tasks' | 'calendar' | 'reports'
  label: string
  shortLabel: string
  icon: IconName
  /** Feste Route; `null` = noch nicht umgesetzt. Das Board-Ziel ergibt sich dynamisch. */
  to: string | null
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'board', label: 'Boards', shortLabel: 'Board', icon: 'board', to: null },
  { id: 'tasks', label: 'Meine Aufgaben', shortLabel: 'Meine', icon: 'tasks', to: '/tasks' },
  { id: 'calendar', label: 'Kalender', shortLabel: 'Kalender', icon: 'calendar', to: '/calendar' },
  { id: 'reports', label: 'Berichte', shortLabel: 'Berichte', icon: 'chart', to: '/reports' },
]

export const boardPath = (boardId: string) => `/board/${boardId}`
