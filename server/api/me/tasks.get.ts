export default defineEventHandler((event) => {
  const { currentUserId } = useRuntimeConfig(event).public
  return listTasksFor(currentUserId)
})
