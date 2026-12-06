/**
 * Domänenmodell – gemeinsam für Client (app/) und Server (server/).
 */

export const PRIORITIES = ['low', 'mid', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const TAG_COLORS = ['violet', 'teal', 'sky', 'amber', 'rose', 'slate'] as const
export type TagColor = (typeof TAG_COLORS)[number]

export const STATUS_COLORS = ['slate', 'sky', 'amber', 'violet', 'teal', 'green', 'rose'] as const
export type StatusColor = (typeof STATUS_COLORS)[number]

export interface Tag {
  id: string
  label: string
  color: TagColor
}

export interface Member {
  id: string
  name: string
  initials: string
  /** Hex-Farbe des Avatars */
  color: string
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface Comment {
  id: string
  /** Member-ID */
  authorId: string
  text: string
  createdAt: string
  parentId?: string
  deleted?: true
}

export interface Card {
  id: string
  title: string
  description: string
  tagIds: string[]
  assigneeIds: string[]
  priority: Priority | null
  /** ISO-Datum `YYYY-MM-DD` */
  dueDate: string | null
  checklist: ChecklistItem[]
  /** Neueste zuletzt; werden separat gespeichert (nicht über das Kartenformular) */
  comments: Comment[]
  createdAt: string
  updatedAt: string
}

export interface Column {
  id: string
  title: string
  color: StatusColor
  /** Maximale Anzahl Karten (Work in Progress), `null` = unbegrenzt */
  wipLimit: number | null
  /** Karten in dieser Spalte gelten als erledigt */
  isDone: boolean
  /** Reihenfolge der Karten */
  cardIds: string[]
}

export interface Board {
  id: string
  title: string
  subtitle: string
  color: StatusColor
  /** Reihenfolge in der Navigation */
  position: number
  /** Wird bei jedem Speichern erhöht – erkennt gleichzeitige Änderungen */
  version: number
  columns: Column[]
  cards: Card[]
  tags: Tag[]
  members: Member[]
}

export type BoardSummary = Pick<Board, 'id' | 'title' | 'color'>

/** Eine Karte mit Board-Kontext (für „Meine Aufgaben“) */
export interface TaskItem {
  card: Card
  board: BoardSummary
  column: Pick<Column, 'id' | 'title' | 'color' | 'isDone'>
  tags: Tag[]
  /** Spalte, in die „Erledigt“ verschiebt (`null`, wenn das Board keine hat) */
  doneColumnId: string | null
}

export interface MyTasksResponse {
  user: Member | null
  tasks: TaskItem[]
}
