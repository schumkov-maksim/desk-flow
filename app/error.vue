<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
</script>

<template>
  <main class="error">
    <p class="error__code">{{ error.statusCode }}</p>
    <h1>{{ error.statusCode === 404 ? 'Seite nicht gefunden' : 'Etwas ist schiefgelaufen' }}</h1>
    <p>{{ error.statusMessage || error.message }}</p>
    <button class="btn btn--primary" type="button" @click="clearError({ redirect: '/' })">Zur Startseite</button>
  </main>
</template>

<style scoped lang="scss">
.error {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  min-height: 100dvh;
  padding: 24px;
  text-align: center;

  &__code {
    font-size: 64px;
    font-weight: 700;
    line-height: 1;
    background: $gradient-brand;
    background-clip: text;
    color: transparent;
  }

  p:not(.error__code) { color: var(--text-2); }
  .btn { margin-top: 8px; }
}
</style>
