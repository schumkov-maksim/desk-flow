import type { BoardReport } from '#shared/types/reports'

export default defineEventHandler(async (): Promise<BoardReport[]> => {
  const boards = await listFullBoards()

  return boards.map(({ id, title, columns, cards }) => {
    const doneIds = new Set(columns.filter(column => column.isDone).flatMap(column => column.cardIds))
    let done = 0
    const openDueDates: string[] = []

    for (const card of cards) {
      if (doneIds.has(card.id)) done++
      else if (card.dueDate) openDueDates.push(card.dueDate)
    }

    return { id, title, open: cards.length - done, done, openDueDates }
  })
})
