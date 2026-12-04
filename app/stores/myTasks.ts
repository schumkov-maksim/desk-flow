import { defineStore } from 'pinia'
import type { MyTasksResponse, TaskItem } from '#shared/types/kanban'

/** „Meine Aufgaben“ – Karten des aktuellen Benutzers über alle Boards */
export const useMyTasksStore = defineStore('myTasks', () => {
  const user = ref<MyTasksResponse['user']>(null)
  const tasks = ref<TaskItem[]>([])

  const open = computed(() => tasks.value.filter(t => !t.column.isDone))
  const done = computed(() => tasks.value.filter(t => t.column.isDone))

  async function fetch() {
    const response = await $fetch<MyTasksResponse>('/api/me/tasks')
    user.value = response.user
    tasks.value = response.tasks
  }

  /** Aufgabe in die Erledigt-Spalte ihres Boards verschieben */
  async function complete(task: TaskItem) {
    if (!task.doneColumnId) return
    await $fetch(`/api/boards/${task.board.id}/cards/${task.card.id}/move`, {
      method: 'PUT',
      body: { toColumnId: task.doneColumnId, toIndex: 0 },
    })
    await fetch()
  }

  return { user, tasks, open, done, fetch, complete }
})
