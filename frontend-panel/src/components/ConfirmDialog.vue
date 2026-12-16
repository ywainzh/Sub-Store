<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      @click.self="$emit('cancel')"
    >
      <div class="panel w-full max-w-md p-5 shadow-2xl">
        <h3 class="text-base font-semibold text-slate-100">{{ title }}</h3>
        <p v-if="message" class="mt-2 text-sm text-slate-400 leading-relaxed">{{ message }}</p>
        <div class="mt-5 flex justify-end gap-2.5">
          <button type="button" class="btn btn-secondary btn-sm" :disabled="loading" @click="$emit('cancel')">
            取消
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="danger ? 'btn-danger-soft' : 'btn-primary'"
            :disabled="loading"
            @click="$emit('confirm')"
          >
            {{ loading ? '处理中…' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message?: string;
    confirmText?: string;
    danger?: boolean;
    loading?: boolean;
  }>(),
  {
    confirmText: '确认',
    danger: false,
    loading: false,
  },
);

defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();
</script>
