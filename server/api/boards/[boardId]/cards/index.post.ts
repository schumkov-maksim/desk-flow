import { createCardSchema } from '#shared/schemas/card'

export default defineEventHandler(async (event) => {
  const boardId = getRouterParam(event, 'boardId')!
  const input = await readValidatedBody(event, createCardSchema.parse)
  setResponseStatus(event, 201)
  return createCard(boardId, input)
})
