<script setup lang="ts">
const store = useBoardStore()
</script>

<template>
  <div class="stats">
    <div class="stat stat--progress">
      <span class="stat__label">Fortschritt</span>
      <div class="stat__row">
        <strong>{{ store.stats.done }} / {{ store.stats.total }}</strong>
        <UiProgress :value="store.stats.percent" :height="8" class="stat__bar" />
        <span class="stat__percent">{{ store.stats.percent }}%</span>
      </div>
    </div>
    <div class="stat">
      <span class="stat__label">Fällig in 7 Tagen</span>
      <strong :class="{ 'stat__warn': store.stats.dueThisWeek > 0 }">
        {{ store.stats.dueThisWeek }} {{ store.stats.dueThisWeek === 1 ? 'Aufgabe' : 'Aufgaben' }}
      </strong>
    </div>
  </div>
</template>

<style scoped lang="scss">
.stats {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 12px;
  max-width: 720px;
  padding: 16px 28px 0;

  @include down(tablet) { padding: 16px 22px 0; }

  // Mobile: nur kompakter Fortschrittsbalken unter dem Header
  @include down(mobile) {
    display: block;
    padding: 0 16px 12px;
    background: var(--surface);

    .stat:not(.stat--progress) { display: none; }
  }
}

.stat {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: $radius;
  background: var(--surface);

  &__label { @include label-caps; color: var(--text-3); }
  strong   { font-size: 16px; font-weight: 700; white-space: nowrap; }
  &__warn  { color: var(--c-rose); }

  &__row { @include flex-center(12px); }
  &__bar { flex: 1; }
  &__percent { font-size: 12px; font-weight: 600; color: var(--text-2); }

  @include down(mobile) {
    padding: 0;
    border: 0;

    &__label { display: none; }
    strong { font-size: 12px; font-weight: 600; color: var(--text-2); }
  }
}
</style>
