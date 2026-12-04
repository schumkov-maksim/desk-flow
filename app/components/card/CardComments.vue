<script setup lang="ts">
import { createCommentSchema } from '#shared/schemas/card'
import type { Comment } from '#shared/types/kanban'

const props = defineProps<{ cardId: string, comments: Comment[] }>()

const store = useBoardStore()
const ui = useUiStore()

const me = computed(() => store.memberMap.get(store.currentUserId))
const text = ref('')
const sending = ref(false)
const error = ref<string | null>(null)
const pendingDelete = ref<string | null>(null)

/** Neueste zuerst */
const sorted = computed(() => [...props.comments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))

const fallbackAuthor = { name: 'Unbekannt', initials: '?', color: 'var(--c-slate)' }
const authorOf = (comment: Comment) => store.memberMap.get(comment.authorId) ?? fallbackAuthor

// Eingabefeld wächst mit dem Text
const input = useTemplateRef<HTMLTextAreaElement>('input')
function autosize() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

async function send() {
  const parsed = createCommentSchema.safeParse({ text: text.value })
  if (!parsed.success) return

  sending.value = true
  error.value = null
  try {
    await store.addComment(props.cardId, parsed.data.text)
    text.value = ''
    await nextTick()
    autosize()
  }
  catch {
    error.value = 'Kommentar konnte nicht gespeichert werden.'
  }
  finally {
    sending.value = false
  }
}

async function remove(comment: Comment) {
  if (pendingDelete.value !== comment.id) {
    pendingDelete.value = comment.id
    return
  }
  try {
    await store.deleteComment(props.cardId, comment.id)
  }
  catch {
    ui.notify('Kommentar konnte nicht gelöscht werden', 'error')
  }
  finally {
    pendingDelete.value = null
  }
}
</script>

<template>
  <section class="comments" aria-labelledby="comments-title">
    <span id="comments-title" class="field__label">
      Kommentare <template v-if="comments.length">· {{ comments.length }}</template>
    </span>

    <!-- Neuer Kommentar -->
    <div class="composer">
      <UiAvatar v-if="me" :member="me" size="sm" class="composer__avatar" />
      <div class="composer__box">
        <textarea
          ref="input"
          v-model="text"
          class="composer__input"
          rows="1"
          placeholder="Kommentar schreiben…"
          aria-label="Kommentar schreiben"
          maxlength="2000"
          @input="autosize"
          @keydown.enter.ctrl.prevent="send"
          @keydown.enter.meta.prevent="send"
        />
        <div v-if="text.trim()" class="composer__bar">
          <span class="composer__hint">Strg + Enter zum Senden</span>
          <button class="btn btn--primary composer__send" type="button" :disabled="sending" @click="send">
            Kommentieren
          </button>
        </div>
      </div>
    </div>
    <p v-if="error" class="field__error" role="alert">{{ error }}</p>

    <!-- Verlauf -->
    <TransitionGroup v-if="sorted.length" tag="ul" name="comment" class="comments__list">
      <li v-for="comment in sorted" :key="comment.id" class="comment">
        <UiAvatar :member="authorOf(comment)" size="sm" />
        <div class="comment__body">
          <div class="comment__head">
            <strong>{{ authorOf(comment).name }}</strong>
            <time :datetime="comment.createdAt" :title="new Date(comment.createdAt).toLocaleString('de-DE')">
              {{ formatRelative(comment.createdAt) }}
            </time>
            <button
              v-if="comment.authorId === store.currentUserId"
              class="comment__delete"
              :class="{ 'is-confirm': pendingDelete === comment.id }"
              type="button"
              @click="remove(comment)"
              @blur="pendingDelete = null"
            >
              {{ pendingDelete === comment.id ? 'Wirklich löschen?' : 'Löschen' }}
            </button>
          </div>
          <p class="comment__text">{{ comment.text }}</p>
        </div>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped lang="scss">
.comments {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &__list {
    display: flex;
    flex-direction: column;
    gap: 14px;
    list-style: none;
  }
}

// ---------- Eingabe ----------
.composer {
  display: flex;
  gap: 10px;

  &__avatar { margin-top: 8px; }

  &__box {
    flex: 1;
    min-width: 0;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    transition: border-color .15s, box-shadow .15s;

    &:focus-within {
      border-color: var(--primary);
      box-shadow: 0 0 0 4px var(--primary-soft);
    }
  }

  &__input {
    display: block;
    width: 100%;
    max-height: 200px;
    min-height: 40px;
    padding: 9px 12px;
    border: 0;
    outline: 0;
    background: none;
    line-height: 1.5;
    resize: none;
  }

  &__bar {
    @include flex-center(8px);
    justify-content: space-between;
    padding: 0 6px 6px 12px;
  }

  &__hint {
    font-size: 11px;
    color: var(--text-3);
    @include down(mobile) { display: none; }
  }

  &__send {
    height: 32px;
    margin-left: auto;
    padding: 0 12px;
    font-size: 13px;
  }
}

// ---------- Verlauf ----------
.comment {
  display: flex;
  gap: 10px;

  &__body { flex: 1; min-width: 0; }

  &__head {
    @include flex-center(8px);
    margin-bottom: 4px;
    font-size: 13px;

    time { font-size: 12px; color: var(--text-3); }
  }

  &__text {
    padding: 8px 12px;
    border-radius: 4px 10px 10px 10px;
    background: var(--bg);
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  &__delete {
    margin-left: auto;
    padding: 2px 6px;
    border-radius: 6px;
    font-size: 12px;
    color: var(--text-3);
    opacity: 0;
    transition: opacity .15s, color .15s, background .15s;
    @include focus-ring;

    &:focus-visible, &.is-confirm { opacity: 1; }
    &.is-confirm { background: color-mix(in srgb, var(--c-rose) 10%, transparent); color: var(--c-rose); }
    @include hover { color: var(--c-rose); }
  }

  // Löschen erscheint beim Überfahren; auf Touch immer sichtbar
  @include hover { .comment__delete { opacity: 1; } }
  @media (hover: none) { &__delete { opacity: 1; } }
}

.comment-enter-active, .comment-leave-active { transition: opacity .2s, transform .2s $ease; }
.comment-enter-from, .comment-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
