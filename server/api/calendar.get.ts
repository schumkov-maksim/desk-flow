import type { CalendarResponse } from '#shared/types/calendar'

export default defineEventHandler(async (): Promise<CalendarResponse> => {
  const boards = await listFullBoards()
  const entries = boards.flatMap((board) => {
    const doneIds = new Set(board.columns.filter(column => column.isDone).flatMap(column => column.cardIds))

    return board.cards.flatMap(({ id, title, dueDate }) => dueDate
      ? [{ id, title, dueDate, boardId: board.id, isDone: doneIds.has(id) }]
      : [])
  })

  return {
    boards: boards.map(({ id, title, color, columns }) => ({
      id,
      title,
      color,
      columns: columns.map(({ id, title, isDone }) => ({ id, title, isDone })),
    })),
    entries,
  }
})
