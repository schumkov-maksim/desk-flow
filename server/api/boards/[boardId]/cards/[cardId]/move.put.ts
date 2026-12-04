import { moveCardSchema } from '#shared/schemas/card'

export default defineEventHandler(async (event) => {
  const boardId = getRouterParam(event, 'boardId')!
  const cardId = getRouterParam(event, 'cardId')!
  const input = await readValidatedBody(event, moveCardSchema.parse)
  return moveCard(boardId, cardId, input)
})
