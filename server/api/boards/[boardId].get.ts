export default defineEventHandler(event => getBoard(getRouterParam(event, 'boardId')!))
