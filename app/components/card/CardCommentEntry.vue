<script setup lang="ts">
import type { Comment } from '#shared/types/kanban'

const props = defineProps<{ cardId: string, comment: Comment, replyOpen?: boolean }>()
const emit = defineEmits<{ reply: [event: MouseEvent] }>()

const store = useBoardStore()
const ui = useUiStore()
const confirmDelete = ref(false)
const deleting = ref(false)
const author = computed(() => store.memberMap.get(props.comment.authorId)
  ?? { name: 'Unbekannt', initials: '?', color: 'var(--c-slate)' })

async function remove() {
  if (deleting.value) return
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }

  deleting.value = true
  try {
    await store.deleteComment(props.cardId, props.comment.id)
  }
  catch {
    ui.notify('Kommentar konnte nicht gelöscht werden', 'error')
  }
  finally {
    deleting.value = false
    confirmDelete.value = false
  }
}
</script>

<template>
  <p v-if="comment.deleted" class="comment__deleted">Kommentar gelöscht</p>
  <div v-else class="comment">
    <UiAvatar :member="author" size="sm" />
    <div class="comment__body">
      <div class="comment__head">
        <strong>{{ author.name }}</strong>
        <time :datetime="comment.createdAt" :title="new Date(comment.createdAt).toLocaleString('de-DE')">
          {{ formatRelative(comment.createdAt) }}
        </time>
        <button
          v-if="comment.authorId === store.currentUserId"
          class="comment__delete"
          :class="{ 'is-confirm': confirmDelete }"
          type="button"
          :disabled="deleting"
          @click="remove"
          @blur="confirmDelete = false"
        >
          {{ confirmDelete ? 'Wirklich löschen?' : 'Löschen' }}
        </button>
      </div>
      <p class="comment__text">{{ comment.text }}</p>
      <button
        v-if="!comment.parentId"
        class="comment__reply"
        type="button"
        :aria-expanded="replyOpen ?? false"
        :aria-label="`Auf Kommentar von ${author.name} antworten`"
        @click="emit('reply', $event)"
      >
        Antworten
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.comment {
  display: flex;
  gap: 10px;

  &__body { flex: 1; min-width: 0; }

  &__head {
    @include flex-center(8px);
    flex-wrap: wrap;
    row-gap: 2px;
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

  &__deleted {
    margin-left: 34px;
    color: var(--text-2);
    font-size: 13px;
    font-style: italic;
  }

  &__reply {
    margin-left: 6px;
    padding: 4px 6px;
    border-radius: 6px;
    color: var(--text-2);
    font-size: 12px;
    font-weight: 600;
    @include focus-ring;
    @include hover { background: var(--primary-soft); color: var(--primary-hover); }

    &[aria-expanded="true"] { color: var(--primary-hover); }
    @media (pointer: coarse) { min-height: 32px; }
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

  @include hover { .comment__delete { opacity: 1; } }
  @media (hover: none) { &__delete { opacity: 1; } }
}
</style>
