import type { Board, BoardSummary, Card, Column, Comment } from '#shared/types/kanban'
import type { CreateCardInput, CreateCommentInput, MoveCardInput, UpdateCardInput } from '#shared/schemas/card'
import { removeComment } from '#shared/utils/comments'
import { createSeedBoards } from './seed'

/**
 * Persistenz über Nitro-Storage (Treiber in nuxt.config → `nitro.storage.db`).
 * Ein Board = ein Eintrag `boards:<id>`.
 */
const storage = () => useStorage<Board>('db')
const key = (id: string) => `boards:${id}`

async function ensureSeeded() {
  const keys = await storage().getKeys('boards')
  if (keys.length > 0) return
  for (const board of createSeedBoards()) {
    await storage().setItem(key(board.id), board)
  }
}

/** Alle Boards vollständig, in Navigations-Reihenfolge */
export async function listFullBoards(): Promise<Board[]> {
  await ensureSeeded()
  const keys = await storage().getKeys('boards')
  const boards = await Promise.all(keys.map(k => storage().getItem(k)))
  return boards
    .filter((b): b is Board => b !== null)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
}

export async function listBoards(): Promise<BoardSummary[]> {
  const boards = await listFullBoards()
  return boards.map(({ id, title, color }) => ({ id, title, color }))
}

export async function getBoard(boardId: string): Promise<Board> {
  await ensureSeeded()
  const board = await storage().getItem(key(boardId))
  if (!board) throw createError({ statusCode: 404, statusMessage: 'Board nicht gefunden' })
  return normalize(board)
}

/** Ältere gespeicherte Daten an das aktuelle Modell anpassen */
function normalize(board: Board): Board {
  board.version ??= 0
  for (const card of board.cards) {
    card.comments ??= []
    // Titelbild wurde entfernt
    delete (card as Card & { cover?: unknown }).cover
  }
  return board
}

/**
 * Lesen → Ändern → Speichern für ein Board.
 *
 * 1. Innerhalb einer Server-Instanz: Warteschlange pro Board (keine parallelen Änderungen).
 * 2. Zwischen Instanzen (Vercel startet mehrere): Versionsprüfung direkt vor dem Speichern.
 *    Hat eine andere Instanz inzwischen gespeichert, wird die Änderung auf dem neuen
 *    Stand wiederholt. Ein sehr kleines Zeitfenster bleibt – für ein Team-Board ausreichend;
 *    für viele gleichzeitige Nutzer wäre eine Datenbank mit Transaktionen der nächste Schritt.
 */
const queues = new Map<string, Promise<unknown>>()
const MAX_ATTEMPTS = 3

async function mutateOnce<T>(boardId: string, fn: (board: Board) => T | Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const board = await getBoard(boardId)
    const baseVersion = board.version
    const result = await fn(board)

    const current = await storage().getItem(key(boardId))
    if ((current?.version ?? 0) !== baseVersion) {
      if (attempt >= MAX_ATTEMPTS) {
        throw createError({ statusCode: 409, statusMessage: 'Board wurde gleichzeitig geändert – bitte erneut versuchen' })
      }
      continue
    }

    board.version = baseVersion + 1
    await storage().setItem(key(boardId), board)
    return result
  }
}

function mutate<T>(boardId: string, fn: (board: Board) => T | Promise<T>): Promise<T> {
  const previous = queues.get(boardId) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(() => mutateOnce(boardId, fn))
  queues.set(boardId, next)
  void next.finally(() => {
    if (queues.get(boardId) === next) queues.delete(boardId)
  }).catch(() => {})
  return next
}

function findColumn(board: Board, columnId: string): Column {
  const column = board.columns.find(c => c.id === columnId)
  if (!column) throw createError({ statusCode: 400, statusMessage: 'Spalte existiert nicht' })
  return column
}

function findCard(board: Board, cardId: string): Card {
  const card = board.cards.find(c => c.id === cardId)
  if (!card) throw createError({ statusCode: 404, statusMessage: 'Karte nicht gefunden' })
  return card
}

/** Entfernt unbekannte Tag-/Mitglieder-IDs */
function sanitizeRefs<T extends Partial<Pick<Card, 'tagIds' | 'assigneeIds'>>>(board: Board, input: T): T {
  const tagIds = new Set(board.tags.map(t => t.id))
  const memberIds = new Set(board.members.map(m => m.id))
  return {
    ...input,
    ...(input.tagIds && { tagIds: [...new Set(input.tagIds)].filter(id => tagIds.has(id)) }),
    ...(input.assigneeIds && { assigneeIds: [...new Set(input.assigneeIds)].filter(id => memberIds.has(id)) }),
  }
}

export function createCard(boardId: string, input: CreateCardInput): Promise<Card> {
  return mutate(boardId, (board) => {
    const { columnId, ...fields } = sanitizeRefs(board, input)
    const column = findColumn(board, columnId)

    const now = new Date().toISOString()
    const card: Card = { ...fields, comments: [], id: crypto.randomUUID(), createdAt: now, updatedAt: now }

    board.cards.push(card)
    column.cardIds.push(card.id)
    return card
  })
}

export function updateCard(boardId: string, cardId: string, input: UpdateCardInput): Promise<Card> {
  return mutate(boardId, (board) => {
    const card = findCard(board, cardId)
    Object.assign(card, sanitizeRefs(board, input), { updatedAt: new Date().toISOString() })
    return card
  })
}

export function deleteCard(boardId: string, cardId: string): Promise<void> {
  return mutate(boardId, (board) => {
    findCard(board, cardId)
    board.cards = board.cards.filter(c => c.id !== cardId)
    for (const column of board.columns) {
      column.cardIds = column.cardIds.filter(id => id !== cardId)
    }
  })
}

/** Verschiebt eine Karte und gibt die neue Spaltenreihenfolge zurück */
export function moveCard(boardId: string, cardId: string, { toColumnId, toIndex }: MoveCardInput): Promise<Column[]> {
  return mutate(boardId, (board) => {
    findCard(board, cardId)
    const target = findColumn(board, toColumnId)

    for (const column of board.columns) {
      column.cardIds = column.cardIds.filter(id => id !== cardId)
    }
    target.cardIds.splice(Math.min(toIndex, target.cardIds.length), 0, cardId)
    return board.columns
  })
}

// ---------- Kommentare ----------

export function addComment(boardId: string, cardId: string, authorId: string, input: CreateCommentInput): Promise<Comment> {
  return mutate(boardId, (board) => {
    const card = findCard(board, cardId)
    if (input.parentId) {
      const parent = card.comments.find(comment => comment.id === input.parentId && !comment.deleted)
      if (!parent || parent.parentId) throw createError({ statusCode: 404, statusMessage: 'Kommentar nicht gefunden' })
    }

    const comment: Comment = { ...input, id: crypto.randomUUID(), authorId, createdAt: new Date().toISOString() }
    card.comments.push(comment)
    return comment
  })
}

/** Nur der Autor darf seinen Kommentar löschen */
export function deleteComment(boardId: string, cardId: string, commentId: string, userId: string): Promise<void> {
  return mutate(boardId, (board) => {
    const card = findCard(board, cardId)
    const comment = card.comments.find(c => c.id === commentId && !c.deleted)
    if (!comment) throw createError({ statusCode: 404, statusMessage: 'Kommentar nicht gefunden' })
    if (comment.authorId !== userId) throw createError({ statusCode: 403, statusMessage: 'Nur eigene Kommentare können gelöscht werden' })
    card.comments = removeComment(card.comments, commentId)
  })
}
