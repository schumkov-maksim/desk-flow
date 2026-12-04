<script setup lang="ts">
withDefaults(defineProps<{ value: number, label?: string, height?: number }>(), { height: 6 })
</script>

<template>
  <div class="progress">
    <div v-if="label" class="progress__head">
      <span>{{ label }}</span><span>{{ value }}%</span>
    </div>
    <div
      class="progress__bar"
      :style="{ height: `${height}px` }"
      role="progressbar"
      :aria-valuenow="value"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <span :style="{ width: `${value}%` }" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.progress {
  &__head {
    display: flex;
    justify-content: space-between;
    margin-bottom: 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-3);
  }

  &__bar {
    overflow: hidden;
    border-radius: 99px;
    background: var(--surface-2);

    span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: $gradient-brand;
      transition: width .4s $ease;
    }
  }
}
</style>
