<script setup lang="ts">
const route = useRoute()
const store = useBoardStore()
const ui = useUiStore()
const modal = useCardPanel()

const boardId = computed(() => String(route.params.id))

const { error } = await useAsyncData(
  () => `board:${boardId.value}`,
  () => store.fetchBoard(boardId.value).then(() => true),
)

if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Board nicht gefunden', fatal: true })
}

useHead({ title: () => (store.board ? `${store.board.title} · Kanban Desk` : 'Kanban Desk') })

// Mobile: aktive Spalte – Standard ist die erste mit Karten
watch(() => store.board?.id, () => {
  const columns = store.columns
  if (!columns.some(c => c.id === ui.mobileColumnId)) {
    ui.mobileColumnId = (columns.find(c => c.cardIds.length && !c.isDone) ?? columns[0])?.id ?? null
  }
}, { immediate: true })

/** „Neue Aufgabe“ landet in der ersten Spalte (Desktop) bzw. der aktiven (Mobile) */
function createInDefaultColumn() {
  const id = store.columns[0]?.id
  if (id) modal.openNew(id)
}
function createInMobileColumn() {
  if (ui.mobileColumnId) modal.openNew(ui.mobileColumnId)
}
</script>

<template>
  <div v-if="store.board" class="page">
    <BoardHeader :board="store.board" @create="createInDefaultColumn" />
    <BoardStats />
    <BoardStatusTabs v-model="ui.mobileColumnId" :columns="store.columns" class="page__tabs" />

    <div class="board">
      <BoardColumn
        v-for="column in store.columns"
        :key="column.id"
        :column="column"
        :class="{ 'is-mobile-active': column.id === ui.mobileColumnId }"
      />
    </div>

    <button class="fab" type="button" aria-label="Neue Aufgabe" @click="createInMobileColumn">
      <UiIcon name="plus" :size="24" />
    </button>

    <CardDrawer />
  </div>
</template>

<style scoped lang="scss">
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;

  // > statt &__: stärker als .status { display } der Kind-Komponente
  > .page__tabs { display: none; }
}

.board {
  display: flex;
  align-items: flex-start;
  flex: 1;
  min-height: 0;
  gap: 16px;
  padding: 18px 28px 28px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x proximity;
  scroll-padding: 0 28px;
  @include scrollbar(10px, #d4d6e4, var(--bg));

  @include only-tablet {
    --col-w: 272px;
    gap: 14px;
    padding: 16px 22px 22px;
    scroll-padding: 0 22px;
  }
}

.fab { display: none; }

// ---------- Mobile: eine Spalte, Umschalten über Status-Tabs ----------
@include down(mobile) {
  .page > .page__tabs { display: flex; }

  .board {
    display: block;
    padding: 16px 16px calc(84px + env(safe-area-inset-bottom));
    overflow-x: hidden;
    overflow-y: auto;

    > :not(.is-mobile-active) { display: none; }
  }

  .fab {
    position: fixed;
    right: 18px;
    bottom: calc(#{$tabbar-h} + 18px + env(safe-area-inset-bottom));
    z-index: $z-fab;
    @include grid-center;
    width: 58px;
    height: 58px;
    border-radius: 18px;
    background: $gradient-brand;
    color: #fff;
    box-shadow: 0 10px 24px rgba(109, 93, 252, .45);
    transition: transform .15s $ease;

    &:active { transform: scale(.94); }
    :deep(svg) { stroke-width: 2.4; }
  }
}
</style>
