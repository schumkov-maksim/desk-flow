export default defineEventHandler(async (event) => {
  const boardId = getRouterParam(event, 'boardId')!
  const cardId = getRouterParam(event, 'cardId')!
  await deleteCard(boardId, cardId)
  setResponseStatus(event, 204)
  return null
})
