<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-[3px] p-4"
        @click.self="$emit('close')"
      >
        <div
          class="panel modal-card w-full max-w-[920px] h-[84vh] flex flex-col shadow-2xl overflow-hidden border-slate-400/20"
        >
          <!-- Header -->
          <div class="px-5 h-14 border-b border-slate-400/12 flex items-center justify-between gap-3 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <h2 class="text-sm font-semibold text-slate-100 truncate">{{ title }}</h2>
              <span
                v-if="!loading && !error && content"
                class="font-mono-num text-xs px-2 py-0.5 rounded-md bg-sky-500/12 text-sky-300 shrink-0"
              >
                {{ formatBytes(byteLength(content)) }} · {{ lineCount }} 行
              </span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                v-if="!loading && !error && content"
                type="button"
                class="btn btn-secondary btn-sm"
                @click="handleCopy"
              >
                <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
                <Copy v-else class="w-3.5 h-3.5" />
                <span>{{ copied ? '已复制' : '复制' }}</span>
              </button>
              <button
                v-if="!loading && !error && content"
                type="button"
                class="btn btn-secondary btn-sm"
                @click="handleDownload"
              >
                <Download class="w-3.5 h-3.5" />
                <span>下载</span>
              </button>
              <button type="button" class="btn btn-ghost btn-icon" aria-label="关闭" @click="$emit('close')">
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-hidden p-4 flex flex-col min-h-0">
            <div v-if="loading" class="flex-1 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
              <span>正在生成输出…</span>
            </div>

            <div v-else-if="error" class="panel p-4 border-rose-500/30 text-sm text-rose-300 whitespace-pre-wrap break-all">
              {{ error }}
            </div>

            <div v-else-if="!content" class="flex-1 flex items-center justify-center text-sm text-slate-500">
              空内容
            </div>

            <div v-else class="flex-1 min-h-0 flex flex-col">
              <CodeEditor
                :model-value="content"
                :lang="lang"
                readonly
                min-height="calc(84vh - 96px)"
                max-height="calc(84vh - 96px)"
              />
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Check, Copy, Download, Loader2, X } from 'lucide-vue-next';
import { useToastStore } from '@/stores/toast';
import { byteLength, copyToClipboard, formatBytes } from '@/utils/format';
import CodeEditor from '@/components/CodeEditor.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    fileName?: string;
    lang?: 'yaml' | 'json' | 'js' | 'text';
    loading: boolean;
    error: string;
    content: string;
  }>(),
  {
    fileName: 'config.yaml',
    lang: 'yaml',
  },
);

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const toast = useToastStore();
const copied = ref(false);

const lineCount = computed(() => (props.content ? props.content.split(/\r?\n/).length : 0));

watch(
  () => props.open,
  () => {
    copied.value = false;
  },
);

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    emit('close');
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

async function handleCopy() {
  const ok = await copyToClipboard(props.content);
  if (ok) {
    copied.value = true;
    toast.success('已复制内容');
    window.setTimeout(() => (copied.value = false), 1500);
  } else {
    toast.error('复制失败');
  }
}

function handleDownload() {
  const blob = new Blob([props.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = props.fileName || 'file.txt';
  a.click();
  URL.revokeObjectURL(url);
}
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
