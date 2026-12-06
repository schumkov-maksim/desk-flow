import type { BoardSummary, Card, Column } from './kanban'

export type CalendarColumn = Pick<Column, 'id' | 'title' | 'isDone'>

export interface CalendarBoard extends BoardSummary {
  columns: CalendarColumn[]
}

export interface CalendarEntry extends Pick<Card, 'id' | 'title'> {
  dueDate: string
  boardId: string
  isDone: boolean
}

export interface CalendarResponse {
  boards: CalendarBoard[]
  entries: CalendarEntry[]
}
