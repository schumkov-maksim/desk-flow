import type { BoardSummary } from './kanban'

export interface BoardReport extends Pick<BoardSummary, 'id' | 'title'> {
  open: number
  done: number
  openDueDates: string[]
}
