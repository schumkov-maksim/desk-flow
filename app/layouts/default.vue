<script setup lang="ts">
const boards = useBoardStore()
const myTasks = useMyTasksStore()

// Navigation braucht Board-Liste und Zähler „Meine Aufgaben“
await useAsyncData('nav', () => Promise.all([boards.fetchBoards(), myTasks.fetch()]).then(() => true))
</script>

<template>
  <div class="shell">
    <AppSidebar class="shell__sidebar" />
    <AppRail class="shell__rail" />
    <main class="shell__main">
      <slot />
    </main>
    <AppTabbar class="shell__tabbar" />
    <UiToast />
  </div>
</template>

<style scoped lang="scss">
// Navigation je Breakpoint: Sidebar (Desktop) · Icon-Leiste (Tablet) · Tab-Leiste (Mobile)
//
// Sichtbarkeit über `.shell > .shell__x` – höhere Spezifität als die `display`-Regeln
// der Kind-Komponenten (.sidebar / .rail / .tabbar). Sonst entscheidet die Reihenfolge
// der Styles, und die ist im Production-Build anders als in Dev.
.shell {
  display: grid;
  grid-template-columns: $sidebar-w minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  overflow: hidden;

  > .shell__rail,
  > .shell__tabbar { display: none; }

  > .shell__main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  @include only-tablet {
    grid-template-columns: $rail-w minmax(0, 1fr);
    > .shell__sidebar { display: none; }
    > .shell__rail    { display: flex; }
  }

  @include down(mobile) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    > .shell__sidebar { display: none; }
    > .shell__tabbar  { display: grid; }
  }
}
</style>
