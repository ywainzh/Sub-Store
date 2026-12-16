<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-[3px] p-4"
        @click.self="$emit('close')"
      >
        <div
          class="panel modal-card w-full max-w-[740px] h-[82vh] flex flex-col shadow-2xl overflow-hidden border-slate-400/20"
        >
          <!-- Header -->
          <div class="px-5 h-14 border-b border-slate-400/12 flex items-center justify-between gap-3 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <h2 class="text-sm font-semibold text-slate-100 truncate">{{ title }}</h2>
              <span
                v-if="!loading && !error"
                class="font-mono-num text-xs px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-300 shrink-0"
              >
                {{ nodes.length }} 节点
              </span>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" aria-label="关闭" @click="$emit('close')">
              <X class="w-4 h-4" />
            </button>
          </div>

          <!-- Search & Filter -->
          <div
            v-if="!loading && !error && nodes.length > 0"
            class="px-5 py-3 border-b border-slate-400/10 flex items-center gap-2.5 shrink-0"
          >
            <div class="relative flex-1">
              <Search class="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                v-model.trim="keyword"
                type="text"
                placeholder="搜索节点名或服务器…"
                class="field-input pl-8 py-1.5 text-xs"
              />
            </div>
            <select v-model="protocol" class="field-input w-28 py-1.5 text-xs">
              <option value="">全部协议</option>
              <option v-for="p in protocols" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-5">
            <div v-if="loading" class="h-48 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
              <span>正在解析节点…</span>
            </div>

            <div v-else-if="error" class="panel p-4 border-rose-500/30 text-sm text-rose-300">
              {{ error }}
            </div>

            <div v-else-if="filteredNodes.length === 0" class="h-48 flex items-center justify-center text-sm text-slate-500">
              暂无节点
            </div>

            <div v-else class="space-y-1.5">
              <div
                v-for="(node, idx) in filteredNodes"
                :key="`${node.name}-${idx}`"
                class="card-well px-3.5 py-2.5 flex items-center justify-between gap-3 hover:border-slate-400/25 transition-colors"
              >
                <div class="min-w-0">
                  <div class="text-sm text-slate-100 truncate">{{ node.name }}</div>
                  <div class="font-mono-num text-xs text-slate-500 truncate mt-0.5">
                    {{ node.server || '—' }}<span v-if="node.port">:{{ node.port }}</span>
                    <span v-if="node._subDisplayName || node._subName" class="ml-2 text-slate-600">
                      {{ node._subDisplayName || node._subName }}
                    </span>
                  </div>
                </div>
                <span class="font-mono-num text-[11px] uppercase px-2 py-0.5 rounded bg-slate-400/10 text-slate-300 shrink-0">
                  {{ node.type }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Loader2, Search, X } from 'lucide-vue-next';
import type { ProxyNode } from '@/types';

const props = defineProps<{
  open: boolean;
  title: string;
  loading: boolean;
  error: string;
  nodes: ProxyNode[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const keyword = ref('');
const protocol = ref('');

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      keyword.value = '';
      protocol.value = '';
    }
  },
);

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    emit('close');
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

const protocols = computed(() => {
  const set = new Set<string>();
  for (const n of props.nodes) {
    if (n.type) set.add(n.type);
  }
  return [...set].sort();
});

const filteredNodes = computed(() => {
  const q = keyword.value.toLowerCase();
  return props.nodes.filter((n) => {
    if (protocol.value && n.type !== protocol.value) return false;
    if (!q) return true;
    return (
      (n.name || '').toLowerCase().includes(q) ||
      (n.server || '').toLowerCase().includes(q)
    );
  });
});
</script>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 180ms ease;
}
.modal-fade-enter-active .modal-card,
.modal-fade-leave-active .modal-card {
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
.modal-fade-enter-from .modal-card,
.modal-fade-leave-to .modal-card {
  transform: scale(0.96) translateY(6px);
  opacity: 0;
}
</style>
