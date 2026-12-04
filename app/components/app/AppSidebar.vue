<script setup lang="ts">
const store = useBoardStore()
const { items, currentBoardId } = useNavigation()
</script>

<template>
  <aside class="sidebar">
    <NuxtLink to="/" class="sidebar__brand">
      <span class="logo">K</span>
      <span class="sidebar__title">Kanban Desk</span>
    </NuxtLink>

    <nav class="sidebar__nav" aria-label="Hauptnavigation">
      <p class="sidebar__label">Arbeitsbereich</p>
      <template v-for="item in items" :key="item.id">
        <NuxtLink
          v-if="item.href"
          :to="item.href"
          class="nav-item"
          :class="{ 'nav-item--active': item.active }"
          :aria-current="item.active ? 'page' : undefined"
        >
          <UiIcon :name="item.icon" />
          {{ item.label }}
          <span v-if="item.badge" class="nav-item__count">{{ item.badge }}</span>
        </NuxtLink>
        <span v-else class="nav-item nav-item--disabled" aria-disabled="true" title="Kommt bald">
          <UiIcon :name="item.icon" />
          {{ item.label }}
          <small>Bald</small>
        </span>
      </template>

      <p class="sidebar__label">Projekte</p>
      <NuxtLink
        v-for="b in store.boards"
        :key="b.id"
        :to="boardPath(b.id)"
        class="nav-item"
        :class="{ 'nav-item--current': b.id === currentBoardId }"
      >
        <span class="dot" :style="{ '--dot': `var(--c-${b.color})` }" />
        {{ b.title }}
      </NuxtLink>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: 100%;
  padding: 20px 14px;
  overflow-y: auto;
  background: var(--sidebar);
  color: var(--text-inv);

  &__brand { @include flex-center(10px); padding: 0 8px; }
  &__title { font-size: 16px; font-weight: 700; letter-spacing: -.01em; }

  &__nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__label {
    @include label-caps;
    margin: 18px 10px 6px;
    color: #6f7091;
    &:first-child { margin-top: 0; }
  }
}

.logo {
  @include grid-center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: $gradient-brand;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 6px 16px rgba(109, 93, 252, .45);
}

.nav-item {
  @include flex-center(10px);
  padding: 9px 10px;
  border-radius: 8px;
  font-weight: 500;
  color: #b4b5cf;
  transition: background .15s, color .15s;
  @include focus-ring;

  @include hover { background: var(--sidebar-hover); color: #fff; }

  &--active {
    background: var(--sidebar-hover);
    color: #fff;
    svg { color: #a99dff; }
  }

  &--current { color: #fff; font-weight: 600; }

  &__count {
    margin-left: auto;
    padding: 1px 8px;
    border-radius: 99px;
    background: var(--primary);
    font-size: 11px;
    font-weight: 600;
    color: #fff;
  }

  &--disabled {
    color: #5d5e7d;
    cursor: default;
    @include hover { background: none; color: #5d5e7d; }

    small {
      margin-left: auto;
      padding: 1px 6px;
      border: 1px solid #34345a;
      border-radius: 99px;
      font-size: 10px;
    }
  }
}

.dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--dot);
}
</style>
