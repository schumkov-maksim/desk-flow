<script setup lang="ts">
import { VueDraggable, type DraggableEvent } from 'vue-draggable-plus'
import type { Column } from '#shared/types/kanban'

const props = defineProps<{ column: Column }>()

const store = useBoardStore()
const ui = useUiStore()
const modal = useCardPanel()

/** v-model für Drag & Drop – schreibt nur lokal, gespeichert wird in onDrop */
const cardIds = computed({
  get: () => props.column.cardIds,
  set: ids => store.setColumnCardIds(props.column.id, ids),
})

const cards = computed(() => store.cardsOf(props.column.id))
const overLimit = computed(() => props.column.wipLimit !== null && props.column.cardIds.length > props.column.wipLimit)

/** Karte wurde in diese Spalte gezogen (@add) oder innerhalb sortiert (@update) */
async function onDrop({ item, newIndex }: DraggableEvent) {
  const cardId = item.dataset.cardId
  if (!cardId || newIndex === undefined) return
  try {
    await store.moveCard(cardId, props.column.id, newIndex)
  }
  catch {
    ui.notify('Verschieben fehlgeschlagen – Board wurde neu geladen', 'error')
  }
}
</script>

<template>
  <section class="column" :style="{ '--col': `var(--c-${column.color})` }" :aria-label="column.title">
    <header class="column__head">
      <span class="column__dot" />
      <h2>{{ column.title }}</h2>
      <span class="column__count" :class="{ 'is-over': overLimit }" :title="column.wipLimit ? 'WIP-Limit' : undefined">
        {{ column.cardIds.length }}<small v-if="column.wipLimit">/{{ column.wipLimit }}</small>
      </span>
      <button class="icon-btn icon-btn--sm column__add-icon" type="button" :aria-label="`Aufgabe in ${column.title} hinzufügen`" @click="modal.openNew(column.id)">
        <UiIcon name="plus" :size="16" />
      </button>
    </header>

    <VueDraggable
      v-model="cardIds"
      class="column__body"
      group="cards"
      :animation="180"
      :delay="180"
      :delay-on-touch-only="true"
      :force-fallback="true"
      :fallback-tolerance="4"
      ghost-class="card--ghost"
      fallback-class="card--dragging"
      @add="onDrop"
      @update="onDrop"
    >
      <BoardCard
        v-for="card in cards"
        :key="card.id"
        :card="card"
        :done="column.isDone"
        @open="modal.openCard"
      />
    </VueDraggable>

    <p v-if="!cards.length" class="column__empty">Keine Aufgaben</p>

    <button class="column__add" type="button" @click="modal.openNew(column.id)">
      <UiIcon name="plus" :size="16" />
      Aufgabe hinzufügen
    </button>
  </section>
</template>

<style scoped lang="scss">
.column {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 0 0 var(--col-w);
  max-height: 100%;
  border-radius: $radius-lg;
  background-color: var(--surface-2);
  @include top-stripe;
  scroll-snap-align: start;

  &__head {
    @include flex-center(8px);
    padding: 16px 12px 10px 16px;

    h2 { font-size: 14px; font-weight: 600; }
  }

  &__dot {
    width: 10px;
    height: 10px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--col);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--col) 20%, transparent);
  }

  &__count {
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--surface);
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);

    small { font-weight: 500; color: var(--text-3); }

    &.is-over {
      background: color-mix(in srgb, var(--c-rose) 14%, transparent);
      color: var(--c-rose);
      small { color: inherit; }
    }
  }

  &__add-icon { margin-left: auto; }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 64px;           // Drop-Fläche auch bei leerer Spalte
    padding: 4px 10px 10px;
    overflow-y: auto;
    @include scrollbar;
  }

  &__empty {
    position: absolute;
    top: 58px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 13px;
    color: var(--text-3);
    pointer-events: none;
  }

  &__add {
    @include flex-center(6px);
    margin: 0 10px 10px;
    padding: 10px;
    border-radius: 10px;
    font-weight: 500;
    color: var(--text-3);
    transition: background .15s, color .15s;
    @include focus-ring;

    @include hover { background: var(--surface); color: var(--primary); }
  }

  // Mobile: Spalte füllt die Breite, Kopf übernimmt die Status-Tabs
  @include down(mobile) {
    flex: 1 1 auto;
    max-height: none;
    background: none;

    &__head { display: none; }
    &__body { padding: 0; overflow: visible; }
    &__empty { top: 24px; }
    &__add  { display: none; }
  }
}
</style>
