import { defineStore } from 'pinia'
import type { Board, BoardSummary, Card, Column, Comment } from '#shared/types/kanban'
import type { CardFields } from '#shared/schemas/card'
import { removeComment } from '#shared/utils/comments'

/**
 * Board-Zustand. Alle Änderungen laufen über die Server-API;
 * Verschieben ist optimistisch (UI sofort, bei Fehler neu laden).
 */
export const useBoardStore = defineStore('board', () => {
  const myTasks = useMyTasksStore()
  /** Zähler & Liste „Meine Aufgaben“ im Hintergrund aktualisieren */
  const syncMyTasks = () => void myTasks.fetch().catch(() => {})

  const board = ref<Board | null>(null)
  const boards = ref<BoardSummary[]>([])

  // ---------- Getter ----------
  const columns = computed<Column[]>(() => board.value?.columns ?? [])

  const cardMap = computed(() => new Map((board.value?.cards ?? []).map(c => [c.id, c])))
  const tagMap = computed(() => new Map((board.value?.tags ?? []).map(t => [t.id, t])))
  const memberMap = computed(() => new Map((board.value?.members ?? []).map(m => [m.id, m])))

  const doneCardIds = computed(() => new Set(columns.value.filter(c => c.isDone).flatMap(c => c.cardIds)))

  const stats = computed(() => {
    const total = board.value?.cards.length ?? 0
    const done = doneCardIds.value.size
    const dueThisWeek = (board.value?.cards ?? []).filter(c =>
      c.dueDate && !doneCardIds.value.has(c.id) && daysUntil(c.dueDate) <= 7,
    ).length
    return { total, done, dueThisWeek, percent: total ? Math.round((done / total) * 100) : 0 }
  })

  function cardsOf(columnId: string): Card[] {
    const column = columns.value.find(c => c.id === columnId)
    return (column?.cardIds ?? []).map(id => cardMap.value.get(id)).filter((c): c is Card => !!c)
  }

  function columnOf(cardId: string): Column | undefined {
    return columns.value.find(c => c.cardIds.includes(cardId))
  }

  // ---------- Laden ----------
  const api = (path = '') => `/api/boards/${board.value!.id}${path}`

  async function fetchBoards() {
    boards.value = await $fetch('/api/boards')
  }

  async function fetchBoard(boardId: string) {
    board.value = await $fetch<Board>(`/api/boards/${boardId}`)
  }

  async function reload() {
    if (board.value) await fetchBoard(board.value.id)
  }

  // ---------- Karten ----------
  async function createCard(columnId: string, fields: CardFields): Promise<Card> {
    const card = await $fetch<Card>(api('/cards'), { method: 'POST', body: { ...fields, columnId } })
    board.value!.cards.push(card)
    board.value!.columns.find(c => c.id === columnId)?.cardIds.push(card.id)
    syncMyTasks()
    return card
  }

  async function updateCard(cardId: string, fields: Partial<CardFields>): Promise<Card> {
    const updated = await $fetch<Card>(api(`/cards/${cardId}`), { method: 'PATCH', body: fields })
    const index = board.value!.cards.findIndex(c => c.id === cardId)
    if (index !== -1) board.value!.cards[index] = updated
    syncMyTasks()
    return updated
  }

  async function deleteCard(cardId: string) {
    await $fetch(api(`/cards/${cardId}`), { method: 'DELETE' })
    board.value!.cards = board.value!.cards.filter(c => c.id !== cardId)
    for (const column of board.value!.columns) {
      column.cardIds = column.cardIds.filter(id => id !== cardId)
    }
    syncMyTasks()
  }

  // ---------- Kommentare ----------
  /** Aktueller Benutzer (bis es einen Login gibt: runtimeConfig) */
  const currentUserId = useRuntimeConfig().public.currentUserId as string

  async function addComment(cardId: string, text: string, parentId?: string): Promise<Comment> {
    const boardId = board.value?.id
    const comment = await $fetch<Comment>(api(`/cards/${cardId}/comments`), { method: 'POST', body: { text, parentId } })
    if (board.value?.id === boardId) cardMap.value.get(cardId)?.comments.push(comment)
    return comment
  }

  async function deleteComment(cardId: string, commentId: string) {
    const boardId = board.value?.id
    await $fetch(api(`/cards/${cardId}/comments/${commentId}`), { method: 'DELETE' })
    if (board.value?.id !== boardId) return
    const card = cardMap.value.get(cardId)
    if (card) card.comments = removeComment(card.comments, commentId)
  }

  /** Lokale Reihenfolge setzen (z. B. aus Drag & Drop v-model) */
  function setColumnCardIds(columnId: string, cardIds: string[]) {
    const column = columns.value.find(c => c.id === columnId)
    if (column) column.cardIds = cardIds
  }

  /**
   * Karte verschieben. Ist die lokale Reihenfolge bereits gesetzt (Drag & Drop),
   * wird nur gespeichert; sonst lokal verschoben und gespeichert.
   */
  async function moveCard(cardId: string, toColumnId: string, toIndex?: number) {
    const target = columns.value.find(c => c.id === toColumnId)
    if (!target) return

    const alreadyPlaced = target.cardIds.indexOf(cardId)
    let index = toIndex ?? target.cardIds.length
    if (alreadyPlaced === -1 || (toIndex !== undefined && alreadyPlaced !== toIndex)) {
      for (const column of columns.value) {
        column.cardIds = column.cardIds.filter(id => id !== cardId)
      }
      index = Math.min(index, target.cardIds.length)
      target.cardIds.splice(index, 0, cardId)
    }
    else {
      index = alreadyPlaced
    }

    try {
      const updated = await $fetch<Column[]>(api(`/cards/${cardId}/move`), {
        method: 'PUT',
        body: { toColumnId, toIndex: index },
      })
      board.value!.columns = updated
      syncMyTasks()
    }
    catch (error) {
      await reload()
      throw error
    }
  }

  return {
    board,
    boards,
    columns,
    cardMap,
    tagMap,
    memberMap,
    doneCardIds,
    stats,
    cardsOf,
    columnOf,
    fetchBoards,
    fetchBoard,
    createCard,
    updateCard,
    deleteCard,
    setColumnCardIds,
    moveCard,
    currentUserId,
    addComment,
    deleteComment,
  }
})
