<template>
  <Teleport to="body">
    <div class="fixed top-4 right-4 z-[90] flex flex-col gap-2 max-w-sm pointer-events-none">
      <TransitionGroup name="toast">
        <div
          v-for="item in toast.items"
          :key="item.id"
          class="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm shadow-lg backdrop-blur-md"
          :class="{
            'bg-[#111C2E]/95 border-emerald-500/30 text-emerald-200': item.type === 'success',
            'bg-[#1F1320]/95 border-rose-500/35 text-rose-200': item.type === 'error',
            'bg-[#121A2C]/95 border-slate-400/20 text-slate-200': item.type === 'info',
          }"
        >
          <CheckCircle2 v-if="item.type === 'success'" class="w-4 h-4 text-emerald-400 shrink-0" />
          <AlertCircle v-else-if="item.type === 'error'" class="w-4 h-4 text-rose-400 shrink-0" />
          <Info v-else class="w-4 h-4 text-sky-400 shrink-0" />
          <span class="leading-snug">{{ item.text }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { AlertCircle, CheckCircle2, Info } from 'lucide-vue-next';
import { useToastStore } from '@/stores/toast';

const toast = useToastStore();
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 180ms ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
