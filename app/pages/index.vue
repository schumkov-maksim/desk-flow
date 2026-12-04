<script setup lang="ts">
// Startseite → erstes Board
const store = useBoardStore()
await useAsyncData('boards', () => store.fetchBoards().then(() => true))

const first = store.boards[0]
await navigateTo(first ? boardPath(first.id) : '/board/website-relaunch', { replace: true })
</script>

<template>
  <div />
</template>
