<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="share"
        class="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-[3px] p-4"
        @click.self="$emit('close')"
      >
        <div
          class="panel modal-card w-full max-w-[660px] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border-slate-400/20"
        >
          <!-- Header -->
          <div class="px-5 py-4 border-b border-slate-400/12 flex items-center justify-between gap-3 shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <div class="card-emblem" :class="emblemClass(share.type)">
                <component :is="typeIcon(share.type)" class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 min-w-0">
                  <h2 class="text-[15px] font-semibold text-slate-100 truncate">
                    {{ shareTitle }}
                  </h2>
                  <span
                    class="font-mono-num text-[11px] px-2 py-0.5 rounded-md shrink-0"
                    :class="
                      validity.active
                        ? 'bg-emerald-500/12 text-emerald-300'
                        : 'bg-rose-500/12 text-rose-300'
                    "
                  >
                    {{ validity.text }}
                  </span>
                </div>
                <div class="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                  <span>{{ shareTypeLabel(share.type) }}</span>
                  <template v-if="share.name !== shareTitle">
                    <span class="text-slate-600">·</span>
                    <span class="font-mono-num truncate">{{ share.name }}</span>
                  </template>
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-icon shrink-0" aria-label="关闭" @click="$emit('close')">
              <X class="w-4 h-4" />
            </button>
          </div>

          <!-- Body: Centered 2-column layout -->
          <div class="flex-1 overflow-y-auto p-5">
            <div class="grid grid-cols-1 sm:grid-cols-[232px_1fr] gap-5 items-start">
              <!-- Left: QR Code Showcase -->
              <div class="card-well p-4 flex flex-col items-center gap-3.5">
                <div class="bg-white p-2.5 rounded-xl shadow-sm">
                  <img
                    v-if="qrDataUrl"
                    :src="qrDataUrl"
                    alt="分享二维码"
                    class="w-44 aspect-square object-contain block"
                  />
                  <div v-else class="w-44 aspect-square flex items-center justify-center text-slate-500 text-xs">
                    生成中…
                  </div>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-sm w-full"
                  :disabled="!qrDataUrl"
                  @click="downloadQr"
                >
                  <Download class="w-3.5 h-3.5" />
                  <span>保存 PNG</span>
                </button>
              </div>

              <!-- Right: Client Target, URL, Meta -->
              <div class="min-w-0 space-y-4">
                <!-- Client Target (sub / col only) -->
                <div v-if="share.type !== 'file'" class="space-y-2">
                  <div class="text-xs font-medium text-slate-400">客户端格式</div>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="t in CLIENT_TARGETS"
                      :key="t.id"
                      type="button"
                      class="px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
                      :class="
                        selectedTarget === t.id
                          ? 'bg-amber-500/16 text-amber-300 border border-amber-500/35'
                          : 'bg-slate-400/8 text-slate-400 border border-transparent hover:text-slate-200 hover:bg-slate-400/14'
                      "
                      @click="selectedTarget = t.id"
                    >
                      {{ t.label }}
                    </button>
                  </div>
                </div>

                <!-- Share URL -->
                <div class="space-y-2">
                  <div class="text-xs font-medium text-slate-400">分享链接</div>
                  <div class="card-well px-3 py-2.5">
                    <code class="font-mono-num text-xs text-emerald-300 break-all select-all leading-relaxed block">
                      {{ shareUrl }}
                    </code>
                  </div>
                  <div class="flex gap-2">
                    <button type="button" class="btn btn-primary btn-sm flex-1" @click="handleCopy">
                      <Check v-if="copied" class="w-3.5 h-3.5" />
                      <Copy v-else class="w-3.5 h-3.5" />
                      <span>{{ copied ? '已复制' : '复制链接' }}</span>
                    </button>
                    <a
                      :href="shareUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn btn-secondary btn-sm"
                    >
                      <ExternalLink class="w-3.5 h-3.5" />
                      <span>打开</span>
                    </a>
                  </div>
                </div>

                <!-- Meta Details -->
                <div class="card-well px-3.5 py-3 space-y-2 text-xs">
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-slate-500 shrink-0">关联资源</span>
                    <span class="font-mono-num text-slate-200 truncate">{{ share.name }}</span>
                  </div>
                  <div v-if="share.configFile" class="flex items-center justify-between gap-3">
                    <span class="text-slate-500 shrink-0">配置模板</span>
                    <span class="font-mono-num text-sky-300 truncate">{{ share.configFile }}</span>
                  </div>
                  <div v-if="share.remark && share.remark !== shareTitle" class="flex items-center justify-between gap-3">
                    <span class="text-slate-500 shrink-0">备注</span>
                    <span class="text-slate-200 truncate">{{ share.remark }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-slate-500 shrink-0">创建时间</span>
                    <span class="font-mono-num text-slate-300">{{ formatDateTime(share.createdAt) }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-slate-500 shrink-0">Token</span>
                    <span class="font-mono-num text-slate-400 truncate max-w-[200px]">{{ share.token }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="px-5 py-3.5 border-t border-slate-400/12 flex items-center justify-between shrink-0 bg-[#0C1220]/60">
            <button
              type="button"
              class="btn btn-danger-soft btn-sm"
              @click="$emit('delete', share)"
            >
              <Trash2 class="w-3.5 h-3.5" />
              <span>删除分享</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" @click="$emit('close')">
              关闭
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Layers,
  Rss,
  Trash2,
  X,
} from 'lucide-vue-next';
import type { ShareResourceType, ShareTokenItem } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { copyToClipboard, formatDateTime } from '@/utils/format';
import { buildShareUrl, CLIENT_TARGETS, shareTypeLabel, shareValidityText } from '@/utils/share';

const props = defineProps<{
  share: ShareTokenItem | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'delete', share: ShareTokenItem): void;
}>();

const app = useAppStore();
const toast = useToastStore();

const selectedTarget = ref('');
const qrDataUrl = ref('');
const copied = ref(false);

const shareTitle = computed(() =>
  props.share ? props.share.displayName || props.share.remark || props.share.name : '',
);

const shareUrl = computed(() => {
  if (!props.share) return '';
  return buildShareUrl(props.share, {
    shareBaseUrl: app.settings.shareBaseUrl,
    target: selectedTarget.value,
  });
});

const validity = computed(() =>
  props.share ? shareValidityText(props.share) : { text: '', active: true },
);

watch(
  () => props.share,
  () => {
    selectedTarget.value = '';
    copied.value = false;
  },
);

watch(
  shareUrl,
  async (url) => {
    if (!url) {
      qrDataUrl.value = '';
      return;
    }
    try {
      qrDataUrl.value = await QRCode.toDataURL(url, {
        width: 384,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#080D18', light: '#FFFFFF' },
      });
    } catch {
      qrDataUrl.value = '';
    }
  },
  { immediate: true },
);

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.share) {
    emit('close');
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

async function handleCopy() {
  if (!shareUrl.value) return;
  const ok = await copyToClipboard(shareUrl.value);
  if (ok) {
    copied.value = true;
    toast.success('已复制分享链接');
    window.setTimeout(() => (copied.value = false), 1500);
  } else {
    toast.error('复制失败');
  }
}

function downloadQr() {
  if (!qrDataUrl.value || !props.share) return;
  const a = document.createElement('a');
  a.href = qrDataUrl.value;
  a.download = `share-${props.share.name}.png`;
  a.click();
}

function typeIcon(type: ShareResourceType) {
  if (type === 'file') return FileCode2;
  if (type === 'col') return Layers;
  return Rss;
}

function emblemClass(type: ShareResourceType) {
  if (type === 'file') return 'emblem-sky';
  if (type === 'col') return 'emblem-emerald';
  return 'emblem-amber';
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
