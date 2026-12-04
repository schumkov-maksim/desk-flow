<script setup lang="ts">
const store = useBoardStore()
const { items, currentBoardId } = useNavigation()

const initials = (title: string) =>
  title.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
</script>

<template>
  <aside class="rail">
    <NuxtLink to="/" class="logo" aria-label="Kanban Desk">K</NuxtLink>

    <nav class="rail__nav" aria-label="Hauptnavigation">
      <template v-for="item in items" :key="item.id">
        <NuxtLink
          v-if="item.href"
          :to="item.href"
          class="rail__item"
          :class="{ 'rail__item--active': item.active }"
          :data-label="item.label"
          :aria-label="item.label"
          :aria-current="item.active ? 'page' : undefined"
        >
          <UiIcon :name="item.icon" :size="21" />
          <span v-if="item.badge" class="rail__badge">{{ item.badge }}</span>
        </NuxtLink>
        <span
          v-else
          class="rail__item rail__item--disabled"
          :data-label="`${item.label} · bald`"
          aria-disabled="true"
          :aria-label="item.label"
        >
          <UiIcon :name="item.icon" :size="21" />
        </span>
      </template>

      <span class="rail__sep" />

      <NuxtLink
        v-for="b in store.boards"
        :key="b.id"
        :to="boardPath(b.id)"
        class="rail__project"
        :class="{ 'rail__project--active': b.id === currentBoardId }"
        :style="{ '--dot': `var(--c-${b.color})` }"
        :data-label="b.title"
        :aria-label="b.title"
      >
        {{ initials(b.title) }}
      </NuxtLink>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
  height: 100%;
  padding: 18px 0;
  background: var(--sidebar);
  color: var(--text-inv);

  &__nav {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  &__item,
  &__project {
    position: relative;
    @include grid-center;
    width: 46px;
    height: 46px;
    border-radius: 12px;
    color: #8d8eab;
    transition: background .15s, color .15s;
    @include focus-ring;

    @include hover { background: var(--sidebar-hover); color: #fff; }
  }

  &__item {
    &--active {
      background: var(--sidebar-hover);
      color: #a99dff;

      &::before {
        content: "";
        position: absolute;
        top: 12px;
        bottom: 12px;
        left: -15px;
        width: 4px;
        border-radius: 0 4px 4px 0;
        background: var(--primary);
      }
    }

    &--disabled {
      color: #4a4b6a;
      cursor: default;
      @include hover { background: none; color: #4a4b6a; }
    }
  }

  &__project {
    font-size: 12px;
    font-weight: 700;
    color: var(--dot);
    background: color-mix(in srgb, var(--dot) 16%, transparent);

    &--active { box-shadow: 0 0 0 2px var(--sidebar), 0 0 0 4px var(--dot); }
  }

  &__badge {
    position: absolute;
    top: 4px;
    right: 2px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border: 2px solid var(--sidebar);
    border-radius: 99px;
    background: var(--primary);
    font-size: 10px;
    font-weight: 700;
    line-height: 14px;
    color: #fff;
  }

  &__sep {
    width: 28px;
    height: 1px;
    margin: 8px 0;
    background: #2f2f4d;
  }

  // Tooltip (Maus / Stift)
  [data-label]::after {
    content: attr(data-label);
    position: absolute;
    top: 50%;
    left: calc(100% + 12px);
    z-index: $z-sidebar + 1;
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--text);
    font-size: 12px;
    font-weight: 500;
    color: #fff;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transform: translate(-4px, -50%);
    transition: opacity .15s, transform .15s $ease;
  }

  @media (hover: hover) {
    [data-label]:hover::after { opacity: 1; transform: translate(0, -50%); }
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
</style>
