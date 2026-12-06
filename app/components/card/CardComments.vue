<script setup lang="ts">
import type { Comment } from '#shared/types/kanban'

const props = defineProps<{ cardId: string, comments: Comment[] }>()

const replyingTo = ref<string | null>(null)
const replyTrigger = shallowRef<HTMLButtonElement | null>(null)
const count = computed(() => props.comments.filter(comment => !comment.deleted).length)

const threads = computed(() => {
  const roots = [...props.comments].filter(comment => !comment.parentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const replies = new Map(roots.map(comment => [comment.id, [] as Comment[]]))

  for (const comment of props.comments) {
    if (comment.parentId) replies.get(comment.parentId)?.push(comment)
  }

  return roots.map(comment => ({
    comment,
    replies: (replies.get(comment.id) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  }))
})

function closeReply() {
  const trigger = replyTrigger.value
  replyingTo.value = null
  replyTrigger.value = null
  nextTick(() => trigger?.focus())
}

function toggleReply(id: string, event: MouseEvent) {
  if (replyingTo.value === id) {
    closeReply()
    return
  }
  replyingTo.value = id
  replyTrigger.value = event.currentTarget as HTMLButtonElement
}
</script>

<template>
  <section class="comments" aria-labelledby="comments-title">
    <span id="comments-title" class="field__label">
      Kommentare <template v-if="count">· {{ count }}</template>
    </span>

    <CardCommentComposer :card-id="cardId" />

    <TransitionGroup v-if="threads.length" tag="ul" name="comment" class="comments__list">
      <li v-for="{ comment, replies } in threads" :key="comment.id">
        <CardCommentEntry
          :card-id="cardId"
          :comment="comment"
          :reply-open="replyingTo === comment.id"
          @reply="toggleReply(comment.id, $event)"
        />
        <div v-if="replies.length || (!comment.deleted && replyingTo === comment.id)" class="thread">
          <ul v-if="replies.length" class="thread__list" aria-label="Antworten">
            <li v-for="reply in replies" :key="reply.id">
              <CardCommentEntry :card-id="cardId" :comment="reply" />
            </li>
          </ul>
          <CardCommentComposer
            v-if="!comment.deleted && replyingTo === comment.id"
            :card-id="cardId"
            :parent-id="comment.id"
            @cancel="closeReply"
            @sent="closeReply"
          />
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

.thread {
  display: grid;
  gap: 10px;
  margin: 4px 0 0 11px;
  padding-left: 21px;
  border-left: 2px solid var(--border);

  &__list {
    display: grid;
    gap: 10px;
    list-style: none;
  }
}

.comment-enter-active, .comment-leave-active { transition: opacity .2s, transform .2s $ease; }
.comment-enter-from, .comment-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
