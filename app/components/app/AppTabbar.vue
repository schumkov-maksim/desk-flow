<script setup lang="ts">
const store = useBoardStore()
const { items } = useNavigation()
const projectsOpen = ref(false)

const route = useRoute()
watch(() => route.path, () => (projectsOpen.value = false))
</script>

<template>
  <nav class="tabbar" aria-label="Hauptnavigation">
    <template v-for="item in items" :key="item.id">
      <NuxtLink
        v-if="item.href"
        :to="item.href"
        class="tabbar__item"
        :class="{ 'is-active': item.active }"
        :aria-current="item.active ? 'page' : undefined"
      >
        <UiIcon :name="item.icon" :size="22" />
        {{ item.shortLabel }}
        <span v-if="item.badge" class="tabbar__badge">{{ item.badge }}</span>
      </NuxtLink>
      <span v-else class="tabbar__item is-disabled" aria-disabled="true">
        <UiIcon :name="item.icon" :size="22" />
        {{ item.shortLabel }}
      </span>
    </template>

    <button class="tabbar__item" type="button" @click="projectsOpen = true">
      <UiIcon name="menu" :size="22" />
      Projekte
    </button>

    <UiModal :open="projectsOpen" labelledby="projects-title" @close="projectsOpen = false">
      <div class="projects">
        <h2 id="projects-title">Projekte</h2>
        <NuxtLink
          v-for="b in store.boards"
          :key="b.id"
          :to="boardPath(b.id)"
          class="projects__item"
          :class="{ 'is-current': b.id === store.board?.id }"
        >
          <span class="projects__dot" :style="{ '--dot': `var(--c-${b.color})` }" />
          {{ b.title }}
          <UiIcon v-if="b.id === store.board?.id" name="check" :size="16" />
        </NuxtLink>
      </div>
    </UiModal>
  </nav>
</template>

<style scoped lang="scss">
.tabbar {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  height: calc(#{$tabbar-h} + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  border-top: 1px solid var(--border);
  background: rgba(255, 255, 255, .92);
  backdrop-filter: blur(14px);

  &__item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-3);

    &.is-active {
      color: var(--primary);

      &::before {
        content: "";
        position: absolute;
        top: -1px;
        width: 28px;
        height: 3px;
        border-radius: 0 0 3px 3px;
        background: var(--primary);
      }
    }

    &.is-disabled { opacity: .45; }
  }

  &__badge {
    position: absolute;
    top: 9px;
    left: calc(50% + 6px);
    padding: 0 5px;
    border-radius: 99px;
    background: var(--c-rose);
    font-size: 10px;
    line-height: 16px;
    color: #fff;
  }
}

.projects {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 20px 16px calc(20px + env(safe-area-inset-bottom));

  h2 { margin: 0 8px 10px; font-size: 18px; }

  &__item {
    @include flex-center(12px);
    min-height: 48px;
    padding: 0 12px;
    border-radius: 10px;
    font-weight: 500;

    svg { margin-left: auto; color: var(--primary); }
    &.is-current { background: var(--primary-soft); font-weight: 600; }
  }

  &__dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--dot);
  }
}
</style>
