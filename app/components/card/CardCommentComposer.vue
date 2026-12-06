<script setup lang="ts">
import { createCommentSchema } from '#shared/schemas/card'

const props = defineProps<{ cardId: string, parentId?: string }>()
const emit = defineEmits<{ sent: [], cancel: [] }>()

const store = useBoardStore()
const me = computed(() => store.memberMap.get(store.currentUserId))
const text = ref('')
const sending = ref(false)
const error = ref<string | null>(null)
const input = useTemplateRef<HTMLTextAreaElement>('input')
const label = computed(() => props.parentId ? 'Antwort schreiben' : 'Kommentar schreiben')

onMounted(() => {
  if (props.parentId) input.value?.focus()
})

function autosize() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

async function send() {
  if (sending.value) return
  const parsed = createCommentSchema.safeParse({ text: text.value, parentId: props.parentId })
  if (!parsed.success) return

  sending.value = true
  error.value = null
  try {
    await store.addComment(props.cardId, parsed.data.text, parsed.data.parentId)
    text.value = ''
    await nextTick()
    autosize()
    emit('sent')
  }
  catch {
    error.value = props.parentId
      ? 'Antwort konnte nicht gespeichert werden.'
      : 'Kommentar konnte nicht gespeichert werden.'
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="composer">
    <UiAvatar v-if="me && !parentId" :member="me" size="sm" class="composer__avatar" />
    <div class="composer__content">
      <div class="composer__box">
        <textarea
          ref="input"
          v-model="text"
          class="composer__input"
          rows="1"
          :placeholder="`${label}…`"
          :aria-label="label"
          :readonly="sending"
          maxlength="2000"
          @input="autosize"
          @keydown.enter.ctrl.prevent="send"
          @keydown.enter.meta.prevent="send"
        />
        <div v-if="parentId || text.trim()" class="composer__bar">
          <button v-if="parentId" class="btn btn--ghost composer__cancel" type="button" :disabled="sending" @click="emit('cancel')">
            Abbrechen
          </button>
          <span v-else class="composer__hint">Strg + Enter zum Senden</span>
          <button class="btn btn--primary composer__send" type="button" :disabled="sending || !text.trim()" @click="send">
            {{ parentId ? 'Antwort senden' : 'Kommentieren' }}
          </button>
        </div>
      </div>
      <p v-if="error" class="field__error" role="alert">{{ error }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.composer {
  display: flex;
  gap: 10px;

  &__avatar { margin-top: 8px; }
  &__content { flex: 1; min-width: 0; }

  &__box {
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
    flex-wrap: wrap;
    justify-content: space-between;
    padding: 0 6px 6px;
  }

  &__hint {
    padding-left: 6px;
    font-size: 11px;
    color: var(--text-3);
    @include down(mobile) { display: none; }
  }

  &__send, &__cancel {
    height: 32px;
    padding: 0 12px;
    font-size: 13px;
  }

  &__send { margin-left: auto; }
  .field__error { margin-top: 6px; }
}
</style>
