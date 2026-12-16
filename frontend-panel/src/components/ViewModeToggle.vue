<template>
  <div class="toolbar-group shrink-0" role="group" aria-label="切换视图">
    <button
      type="button"
      class="px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
      :class="
        modelValue === 'card'
          ? 'bg-amber-500/16 text-amber-300'
          : 'text-slate-400 hover:text-slate-200'
      "
      title="卡片视图"
      @click="$emit('update:modelValue', 'card')"
    >
      <LayoutGrid class="w-3.5 h-3.5" />
      <span class="hidden sm:inline">卡片</span>
    </button>
    <button
      type="button"
      class="px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
      :class="
        modelValue === 'table'
          ? 'bg-amber-500/16 text-amber-300'
          : 'text-slate-400 hover:text-slate-200'
      "
      title="表格视图"
      @click="$emit('update:modelValue', 'table')"
    >
      <Table2 class="w-3.5 h-3.5" />
      <span class="hidden sm:inline">表格</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { LayoutGrid, Table2 } from 'lucide-vue-next';

defineProps<{
  modelValue: 'card' | 'table';
}>();

defineEmits<{
  (e: 'update:modelValue', value: 'card' | 'table'): void;
}>();
</script>
