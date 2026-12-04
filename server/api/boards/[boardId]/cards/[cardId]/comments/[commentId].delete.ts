export default defineEventHandler(async (event) => {
  const boardId = getRouterParam(event, 'boardId')!
  const cardId = getRouterParam(event, 'cardId')!
  const commentId = getRouterParam(event, 'commentId')!
  const { currentUserId } = useRuntimeConfig(event).public
  await deleteComment(boardId, cardId, commentId, currentUserId)
  setResponseStatus(event, 204)
  return null
})
