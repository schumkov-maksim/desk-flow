<script setup lang="ts">
import type { CalendarBoard, CalendarEntry } from '#shared/types/calendar'
import type { Card } from '#shared/types/kanban'
import { createCardSchema } from '#shared/schemas/card'

const props = defineProps<{ open: boolean, boards: CalendarBoard[], day: string, preferredBoardId?: string }>()
const emit = defineEmits<{ close: [], created: [entry: CalendarEntry] }>()

const title = ref('')
const dueDate = ref('')
const boardId = ref('')
const columns = computed(() => props.boards.find(board => board.id === boardId.value)?.columns ?? [])
const columnId = ref('')
const saving = ref(false)
const error = ref('')

function selectDefaultColumn() {
  columnId.value = (columns.value.find(column => !column.isDone) ?? columns.value[0])?.id ?? ''
}

watch(() => props.open, (isOpen) => {
  if (!isOpen) return
  title.value = ''
  dueDate.value = props.day
  boardId.value = props.boards.find(board => board.id === props.preferredBoardId)?.id ?? props.boards[0]?.id ?? ''
  error.value = ''
  selectDefaultColumn()
})

function close() {
  if (!saving.value) emit('close')
}

async function save() {
  if (saving.value) return
  const column = columns.value.find(option => option.id === columnId.value)
  if (!column || !dueDate.value) return
  const date = dueDate.value

  const parsed = createCardSchema.safeParse({
    title: title.value,
    description: '',
    columnId: column.id,
    dueDate: date,
    assigneeIds: [],
    tagIds: [],
    priority: null,
    checklist: [],
  })

  if (!parsed.success) {
    error.value = parsed.error.issues[0]?.message ?? 'Ungültige Eingabe'
    return
  }

  error.value = ''
  saving.value = true
  const targetBoardId = boardId.value
  try {
    const card = await $fetch<Card>(`/api/boards/${targetBoardId}/cards`, { method: 'POST', body: parsed.data })
    emit('created', {
      id: card.id,
      title: card.title,
      dueDate: card.dueDate ?? date,
      boardId: targetBoardId,
      isDone: column.isDone,
    })
  }
  catch {
    error.value = 'Die Aufgabe konnte nicht angelegt werden. Bitte erneut versuchen.'
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <UiModal :open="open" labelledby="calendar-create-title" @close="close">
    <form class="create-form" @submit.prevent="save">
      <header class="create-form__header">
        <h2 id="calendar-create-title">Neue Aufgabe</h2>
        <button class="icon-btn" type="button" aria-label="Schließen" :disabled="saving" @click="close">
          <UiIcon name="close" />
        </button>
      </header>
      <fieldset :disabled="saving">
        <label class="field">
          <span class="field__label">Titel</span>
          <input v-model="title" class="input" required maxlength="160" autofocus>
        </label>
        <label class="field">
          <span class="field__label">Board</span>
          <select v-model="boardId" class="input" required @change="selectDefaultColumn">
            <option v-for="board in boards" :key="board.id" :value="board.id">{{ board.title }}</option>
          </select>
        </label>
        <label class="field">
          <span class="field__label">Status</span>
          <select v-model="columnId" class="input" required>
            <option v-for="column in columns" :key="column.id" :value="column.id">{{ column.title }}</option>
          </select>
        </label>
        <label class="field">
          <span class="field__label">Fällig am</span>
          <input v-model="dueDate" class="input" type="date" min="0001-01-01" max="9999-12-31" required>
        </label>
      </fieldset>
      <p v-if="error" class="field__error" role="alert">{{ error }}</p>
      <footer class="create-form__actions">
        <button class="btn btn--ghost" type="button" :disabled="saving" @click="close">Abbrechen</button>
        <button class="btn btn--primary" type="submit" :disabled="saving || !columnId">Anlegen</button>
      </footer>
    </form>
  </UiModal>
</template>

<style scoped lang="scss">
.create-form {
  display: grid;
  gap: 16px;
  padding: 24px;
  overflow: auto;

  &__header, &__actions { @include flex-center(8px); }
  &__header { justify-content: space-between; }
  &__actions { justify-content: flex-end; }
  h2 { font-size: 20px; }

  fieldset {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    min-width: 0;
    border: 0;

    .field:first-child { grid-column: 1 / -1; }
  }

  @include down(mobile) {
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
    fieldset { grid-template-columns: minmax(0, 1fr); }
  }
}
</style>
