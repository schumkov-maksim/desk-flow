import { createCommentSchema } from '#shared/schemas/card'

export default defineEventHandler(async (event) => {
  const boardId = getRouterParam(event, 'boardId')!
  const cardId = getRouterParam(event, 'cardId')!
  const { text } = await readValidatedBody(event, createCommentSchema.parse)
  const { currentUserId } = useRuntimeConfig(event).public
  setResponseStatus(event, 201)
  return addComment(boardId, cardId, currentUserId, text)
})
