<template>
  <button
    type="button"
    class="state-switch"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="label"
    :aria-busy="loading"
    :disabled="disabled || loading"
    :title="label"
    @mousedown.stop
    @pointerdown.stop
    @touchstart.stop
    @click.stop="emit('update:modelValue', !modelValue)"
  >
    <span class="switch-track" :class="{ on: modelValue }" aria-hidden="true">
      <span class="switch-thumb" :class="{ loading }" />
    </span>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean;
  label: string;
  loading?: boolean;
  disabled?: boolean;
}>();
const emit = defineEmits<{
  (event: "update:modelValue", value: boolean): void;
}>();
</script>

<style scoped lang="scss">
.state-switch {
  position: relative;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  vertical-align: middle;

  &::after {
    content: "";
    position: absolute;
    inset: -8px -4px;
  }

  &:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  &:disabled {
    cursor: default;
    opacity: 0.55;
  }
}
.switch-track {
  width: 38px;
  height: 22px;
  padding: 2px;
  box-sizing: border-box;
  border-radius: 999px;
  background: var(--switch-close-background-color, var(--comment-text-color));
  transition: background-color 0.18s ease, box-shadow 0.18s ease;
  &.on {
    background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-color-end) 100%);
  }
}
.switch-thumb {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.20);
  transition: transform 0.18s cubic-bezier(0.4, 0, 0.2, 1);
  .on & {
    transform: translateX(16px);
  }
  &.loading {
    opacity: 0.65;
  }
}
@media (prefers-reduced-motion: reduce) {
  .switch-track,
  .switch-thumb {
    transition: none;
  }
}
</style>
