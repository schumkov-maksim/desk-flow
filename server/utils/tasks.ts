import type { MyTasksResponse, TaskItem } from '#shared/types/kanban'

/** Alle Karten, die dem Mitglied zugewiesen sind – über alle Boards */
export async function listTasksFor(memberId: string): Promise<MyTasksResponse> {
  const boards = await listFullBoards()
  const tasks: TaskItem[] = []
  let user: MyTasksResponse['user'] = null

  for (const board of boards) {
    user ??= board.members.find(m => m.id === memberId) ?? null

    const cards = new Map(board.cards.map(c => [c.id, c]))
    const tags = new Map(board.tags.map(t => [t.id, t]))
    const doneColumnId = board.columns.find(c => c.isDone)?.id ?? null

    for (const column of board.columns) {
      for (const cardId of column.cardIds) {
        const card = cards.get(cardId)
        if (!card?.assigneeIds.includes(memberId)) continue

        tasks.push({
          card,
          board: { id: board.id, title: board.title, color: board.color },
          column: { id: column.id, title: column.title, color: column.color, isDone: column.isDone },
          tags: card.tagIds.map(id => tags.get(id)).filter(t => !!t),
          doneColumnId,
        })
      }
    }
  }

  return { user, tasks }
}
