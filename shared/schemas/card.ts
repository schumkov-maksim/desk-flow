import { z } from 'zod'
import { PRIORITIES } from '../types/kanban'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Erwartet YYYY-MM-DD')

export const checklistItemSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(200),
  done: z.boolean(),
})

/** Bearbeitbare Felder einer Karte */
export const cardFieldsSchema = z.object({
  title: z.string().trim().min(1, 'Titel fehlt').max(160),
  description: z.string().max(4000),
  tagIds: z.array(z.string()).max(20),
  assigneeIds: z.array(z.string()).max(20),
  priority: z.enum(PRIORITIES).nullable(),
  dueDate: isoDate.nullable(),
  checklist: z.array(checklistItemSchema).max(50),
})

export const createCardSchema = cardFieldsSchema.extend({
  columnId: z.string().min(1),
})

export const updateCardSchema = cardFieldsSchema.partial()

export const moveCardSchema = z.object({
  toColumnId: z.string().min(1),
  toIndex: z.number().int().min(0),
})

export const createCommentSchema = z.object({
  text: z.string().trim().min(1, 'Kommentar ist leer').max(2000),
  parentId: z.string().min(1).optional(),
})

export type CardFields = z.infer<typeof cardFieldsSchema>
export type CreateCardInput = z.infer<typeof createCardSchema>
export type UpdateCardInput = z.infer<typeof updateCardSchema>
export type MoveCardInput = z.infer<typeof moveCardSchema>
export type CreateCommentInput = z.infer<typeof createCommentSchema>
