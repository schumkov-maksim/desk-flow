<script setup lang="ts">
import { cardFieldsSchema, type CardFields } from '#shared/schemas/card'
import { PRIORITIES, type Card } from '#shared/types/kanban'

const store = useBoardStore()
const ui = useUiStore()
const modal = useCardPanel()

// ---------- Zustand ----------
const card = computed(() => (modal.cardId.value ? store.cardMap.get(modal.cardId.value) ?? null : null))
const isNew = computed(() => modal.newColumnId.value !== null)
const isOpen = computed(() => isNew.value || card.value !== null)

const emptyFields = (): CardFields => ({
  title: '',
  description: '',
  tagIds: [],
  assigneeIds: [],
  priority: null,
  dueDate: null,
  checklist: [],
})

/** Unabhängige Kopie der bearbeitbaren Felder (keine Store-Proxys im Entwurf) */
const fieldsOf = (card: Card): CardFields => ({
  title: card.title,
  description: card.description,
  tagIds: [...card.tagIds],
  assigneeIds: [...card.assigneeIds],
  priority: card.priority,
  dueDate: card.dueDate,
  checklist: card.checklist.map(item => ({ ...item })),
})

const draft = ref<CardFields>(emptyFields())
const columnId = ref('')
const error = ref<string | null>(null)
const saving = ref(false)
const confirmDelete = ref(false)
const newChecklistItem = ref('')

/** Entwurf bei jedem Öffnen neu befüllen */
watch([() => modal.cardId.value, () => modal.newColumnId.value, () => !!card.value], () => {
  error.value = null
  confirmDelete.value = false
  newChecklistItem.value = ''

  if (card.value) {
    draft.value = fieldsOf(card.value)
    columnId.value = store.columnOf(card.value.id)?.id ?? ''
  }
  else if (modal.newColumnId.value) {
    draft.value = emptyFields()
    columnId.value = modal.newColumnId.value
  }
  nextTick(autosizeTitle)
}, { immediate: true })

// Ungültige ?card=… (z. B. gelöschte Karte) schließt den Drawer
watch(() => modal.cardId.value && store.board && !card.value, (invalid) => {
  if (invalid) modal.close()
})

const column = computed(() => store.columns.find(c => c.id === columnId.value))
const checklist = computed(() => checklistProgress(draft.value))

// Titel als mitwachsendes Textfeld (lange Titel umbrechen statt abschneiden)
const titleInput = useTemplateRef<HTMLTextAreaElement>('titleInput')
function autosizeTitle() {
  const el = titleInput.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

// ---------- Aktionen ----------
function toggle(list: string[], id: string) {
  const index = list.indexOf(id)
  if (index === -1) list.push(id)
  else list.splice(index, 1)
}

function addChecklistItem() {
  const text = newChecklistItem.value.trim()
  if (!text) return
  draft.value.checklist.push({ id: uid(), text, done: false })
  newChecklistItem.value = ''
}

function removeChecklistItem(id: string) {
  draft.value.checklist = draft.value.checklist.filter(i => i.id !== id)
}

async function save() {
  const parsed = cardFieldsSchema.safeParse(draft.value)
  if (!parsed.success) {
    error.value = parsed.error.issues[0]?.message ?? 'Ungültige Eingabe'
    return
  }

  saving.value = true
  error.value = null
  try {
    if (card.value) {
      const id = card.value.id
      await store.updateCard(id, parsed.data)
      if (store.columnOf(id)?.id !== columnId.value) await store.moveCard(id, columnId.value)
      ui.notify('Aufgabe gespeichert')
    }
    else {
      await store.createCard(columnId.value, parsed.data)
      ui.notify('Aufgabe angelegt')
    }
    await modal.close()
  }
  catch {
    error.value = 'Speichern fehlgeschlagen. Bitte erneut versuchen.'
  }
  finally {
    saving.value = false
  }
}

async function remove() {
  if (!card.value) return
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  saving.value = true
  try {
    await store.deleteCard(card.value.id)
    await modal.close()
    ui.notify('Aufgabe gelöscht')
  }
  catch {
    error.value = 'Löschen fehlgeschlagen.'
  }
  finally {
    saving.value = false
  }
}

</script>

<template>
  <UiDrawer :open="isOpen" labelledby="card-drawer-title" @close="modal.close">
    <form class="cd" novalidate @submit.prevent="save">
      <!-- Leiste oben: Kontext + Schließen -->
      <header class="cd__bar">
        <p class="cd__crumb">
          <span>{{ store.board?.title }}</span>
          <UiIcon name="more" :size="12" class="cd__crumb-sep" />
          <span class="cd__status" :style="{ '--col': column ? `var(--c-${column.color})` : undefined }">
            <span class="cd__status-dot" />{{ column?.title }}
          </span>
        </p>
        <button class="icon-btn" type="button" aria-label="Schließen" @click="modal.close">
          <UiIcon name="close" />
        </button>
      </header>

      <div class="cd__scroll">
        <!-- Titel -->
        <div class="cd__title">
          <h2 id="card-drawer-title" class="sr-only">{{ isNew ? 'Neue Aufgabe' : 'Aufgabe bearbeiten' }}</h2>
          <textarea
            ref="titleInput"
            v-model="draft.title"
            class="cd__title-input"
            rows="1"
            placeholder="Titel der Aufgabe"
            aria-label="Titel"
            maxlength="160"
            autofocus
            @input="autosizeTitle"
            @keydown.enter.prevent
          />
          <p v-if="card" class="cd__dates">
            Erstellt {{ formatRelative(card.createdAt) }}
            <template v-if="card.updatedAt !== card.createdAt"> · Geändert {{ formatRelative(card.updatedAt) }}</template>
          </p>
        </div>

        <!-- Eigenschaften: Beschriftung links, Wert rechts -->
        <dl class="props">
          <dt><UiIcon name="board" :size="16" />Status</dt>
          <dd>
            <select v-model="columnId" class="input input--compact" aria-label="Status">
              <option v-for="col in store.columns" :key="col.id" :value="col.id">{{ col.title }}</option>
            </select>
          </dd>

          <dt><UiIcon name="flag" :size="16" />Priorität</dt>
          <dd>
            <div class="segmented" role="radiogroup" aria-label="Priorität">
              <button
                type="button"
                role="radio"
                :aria-checked="draft.priority === null"
                :class="{ 'is-active': draft.priority === null }"
                @click="draft.priority = null"
              >
                Keine
              </button>
              <button
                v-for="p in PRIORITIES"
                :key="p"
                type="button"
                role="radio"
                :aria-checked="draft.priority === p"
                :class="[`is-${p}`, { 'is-active': draft.priority === p }]"
                @click="draft.priority = p"
              >
                {{ PRIORITY_LABELS[p] }}
              </button>
            </div>
          </dd>

          <dt><UiIcon name="calendar" :size="16" />Fällig am</dt>
          <dd class="props__due">
            <input
              class="input input--compact"
              type="date"
              aria-label="Fällig am"
              :value="draft.dueDate ?? ''"
              @change="draft.dueDate = ($event.target as HTMLInputElement).value || null"
            >
            <button v-if="draft.dueDate" class="icon-btn icon-btn--sm" type="button" aria-label="Datum entfernen" @click="draft.dueDate = null">
              <UiIcon name="close" :size="14" />
            </button>
          </dd>

          <dt><UiIcon name="users" :size="16" />Zugewiesen</dt>
          <dd class="options">
            <button
              v-for="member in store.board?.members"
              :key="member.id"
              type="button"
              class="option option--member"
              :class="{ 'is-active': draft.assigneeIds.includes(member.id) }"
              :aria-pressed="draft.assigneeIds.includes(member.id)"
              @click="toggle(draft.assigneeIds, member.id)"
            >
              <UiAvatar :member="member" size="sm" />
              {{ member.name }}
            </button>
          </dd>

          <dt><UiIcon name="tag" :size="16" />Tags</dt>
          <dd class="options">
            <button
              v-for="tag in store.board?.tags"
              :key="tag.id"
              type="button"
              class="option"
              :class="{ 'is-active': draft.tagIds.includes(tag.id) }"
              :aria-pressed="draft.tagIds.includes(tag.id)"
              @click="toggle(draft.tagIds, tag.id)"
            >
              <UiTag :color="tag.color">{{ tag.label }}</UiTag>
            </button>
          </dd>
        </dl>

        <!-- Beschreibung -->
        <section class="block">
          <label class="block__title" for="card-description">Beschreibung</label>
          <textarea
            id="card-description"
            v-model="draft.description"
            class="input"
            placeholder="Details, Links, Hinweise…"
            maxlength="4000"
          />
        </section>

        <!-- Checkliste -->
        <section class="block">
          <h3 class="block__title">
            Checkliste
            <span v-if="checklist.total" class="block__count">{{ checklist.done }}/{{ checklist.total }}</span>
          </h3>
          <UiProgress v-if="checklist.total" :value="checklist.percent" />

          <ul v-if="draft.checklist.length" class="checklist">
            <li v-for="item in draft.checklist" :key="item.id" class="checklist__item">
              <label>
                <input v-model="item.done" type="checkbox">
                <span :class="{ 'is-done': item.done }">{{ item.text }}</span>
              </label>
              <button class="icon-btn icon-btn--sm" type="button" :aria-label="`${item.text} entfernen`" @click="removeChecklistItem(item.id)">
                <UiIcon name="close" :size="14" />
              </button>
            </li>
          </ul>

          <div class="checklist__add">
            <UiIcon name="plus" :size="16" />
            <input
              v-model="newChecklistItem"
              class="checklist__input"
              placeholder="Punkt hinzufügen – Enter"
              aria-label="Neuer Checklisten-Punkt"
              maxlength="200"
              @keydown.enter.prevent="addChecklistItem"
            >
          </div>
        </section>

        <!-- Kommentare (werden sofort gespeichert) -->
        <section class="block block--comments">
          <CardComments v-if="card" :key="card.id" :card-id="card.id" :comments="card.comments" />
          <p v-else class="cd__note">Kommentare sind nach dem Anlegen der Aufgabe möglich.</p>
        </section>
      </div>

      <!-- Aktionen, immer sichtbar -->
      <footer class="cd__foot">
        <p v-if="error" class="field__error" role="alert">{{ error }}</p>

        <button
          v-if="!isNew"
          class="btn"
          :class="confirmDelete ? 'btn--danger-solid' : 'btn--danger'"
          type="button"
          :disabled="saving"
          @click="remove"
          @blur="confirmDelete = false"
        >
          <UiIcon name="trash" :size="16" />
          <span class="cd__delete-label">{{ confirmDelete ? 'Wirklich löschen?' : 'Löschen' }}</span>
        </button>

        <div class="cd__actions">
          <button class="btn btn--ghost" type="button" @click="modal.close">Abbrechen</button>
          <button class="btn btn--primary" type="submit" :disabled="saving">
            {{ isNew ? 'Anlegen' : 'Speichern' }}
          </button>
        </div>
      </footer>
    </form>
  </UiDrawer>
</template>

<style scoped lang="scss">
$pad: 24px;
$pad-mobile: 16px;

.cd {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;

  // ---------- Leiste ----------
  &__bar {
    @include flex-center(8px);
    justify-content: space-between;
    flex-shrink: 0;
    height: 56px;
    padding: 0 12px 0 $pad;
    border-bottom: 1px solid var(--border);
  }

  &__crumb {
    @include flex-center(6px);
    min-width: 0;
    font-size: 13px;
    color: var(--text-3);

    > span:first-child {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }

  &__crumb-sep { opacity: .5; }

  &__status {
    @include flex-center(6px);
    flex-shrink: 0;
    padding: 2px 10px 2px 8px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--col, var(--c-slate)) 14%, transparent);
    font-weight: 600;
    color: var(--text);
  }

  &__status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--col, var(--c-slate));
  }

  // ---------- Inhalt ----------
  &__scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    @include scrollbar(8px);
  }

  &__title { padding: 20px $pad 4px; }

  &__title-input {
    display: block;
    width: 100%;
    padding: 4px 8px;
    margin: 0 -8px;
    border: 1px solid transparent;
    border-radius: 8px;
    outline: 0;
    background: none;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -.01em;
    resize: none;
    overflow: hidden;
    transition: border-color .15s, box-shadow .15s;

    &:hover { border-color: var(--border); }
    &:focus { border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-soft); }
  }

  &__dates {
    margin-top: 4px;
    font-size: 12px;
    color: var(--text-3);
  }

  &__note {
    padding: 10px 12px;
    border: 1px dashed var(--border);
    border-radius: 10px;
    font-size: 12px;
    color: var(--text-3);
  }

  // ---------- Fuß ----------
  &__foot {
    @include flex-center(10px);
    flex-wrap: wrap;
    flex-shrink: 0;
    padding: 12px $pad;
    border-top: 1px solid var(--border);
    background: var(--surface);

    .field__error { flex-basis: 100%; }
  }

  &__actions {
    @include flex-center(8px);
    margin-left: auto;
  }

  @include down(mobile) {
    &__bar   { padding-left: $pad-mobile; }
    &__title { padding: 16px $pad-mobile 4px; }
    &__title-input { font-size: 19px; }
    &__foot {
      padding: 10px $pad-mobile calc(10px + env(safe-area-inset-bottom));
      .btn { height: $touch; }
    }
    // Löschen nur als Icon, damit die Hauptaktionen Platz haben
    &__delete-label { @include visually-hidden; }
  }
}

// ---------- Eigenschaften ----------
.props {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  align-items: center;
  gap: 8px 12px;
  padding: 12px $pad 20px;
  border-bottom: 1px solid var(--border);

  dt {
    @include flex-center(8px);
    align-self: start;
    min-height: 36px;
    font-size: 13px;
    font-weight: 500;
    color: var(--text-3);
  }

  dd { min-width: 0; }

  &__due {
    @include flex-center(4px);
    .input { width: auto; }
  }

  @include down(mobile) {
    grid-template-columns: 104px minmax(0, 1fr);
    padding: 8px $pad-mobile 16px;
  }
}

.input--compact {
  min-height: 36px;
  padding-block: 6px;
}

// ---------- Abschnitte ----------
.block {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px $pad;

  & + & { border-top: 1px solid var(--border); }

  &__title {
    @include flex-center(8px);
    font-size: 14px;
    font-weight: 600;
  }

  &__count {
    padding: 0 7px;
    border-radius: 99px;
    background: var(--surface-2);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
  }

  &--comments { background: var(--bg); min-height: 200px; }

  // Überschrift kommt in den Kommentaren aus der Komponente
  :deep(.field__label) {
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
    color: var(--text);
  }

  @include down(mobile) { padding: 16px $pad-mobile; }
}

// ---------- Checkliste ----------
.checklist {
  display: flex;
  flex-direction: column;
  gap: 2px;
  list-style: none;

  &__item {
    @include flex-center(8px);
    justify-content: space-between;
    padding: 4px 4px 4px 2px;
    border-radius: 8px;

    @include hover { background: var(--bg); }

    label {
      @include flex-center(10px);
      flex: 1;
      cursor: pointer;
    }

    input { width: 16px; height: 16px; accent-color: var(--primary); }
    .is-done { color: var(--text-3); text-decoration: line-through; }
  }

  &__add {
    @include flex-center(8px);
    padding: 2px 4px;
    border-radius: 8px;
    color: var(--text-3);
    transition: background .15s;

    &:focus-within { background: var(--bg); color: var(--primary); }
  }

  &__input {
    flex: 1;
    min-height: 34px;
    border: 0;
    outline: 0;
    background: none;
    color: var(--text);
  }
}

// ---------- Auswahl-Elemente ----------
.segmented {
  display: inline-grid;
  grid-template-columns: repeat(4, auto);
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--surface-2);

  button {
    height: 30px;
    padding: 0 12px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    @include focus-ring;

    &.is-active { background: var(--surface); box-shadow: $shadow-sm; color: var(--text); }
    &.is-active.is-mid  { color: #d97706; }
    &.is-active.is-high { color: var(--c-rose); }
  }

  @include down(mobile) {
    display: grid;
    button { padding: 0 6px; }
  }
}

.options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-block: 4px;
}

.option {
  padding: 3px;
  border: 1.5px solid transparent;
  border-radius: 9px;
  opacity: .5;
  transition: opacity .15s, border-color .15s;
  @include focus-ring;

  @include hover { opacity: .9; }

  &.is-active {
    border-color: var(--primary);
    opacity: 1;
  }

  &--member {
    @include flex-center(6px);
    padding: 3px 10px 3px 3px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 500;
  }
}

</style>
