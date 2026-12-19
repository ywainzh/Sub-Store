<template>
  <div class="space-y-5">
    <!-- Topbar Actions -->
    <Teleport defer to="#topbar-actions">
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        title="刷新页面状态"
        aria-label="刷新页面状态"
        :disabled="refreshing || app.loading"
        @click="refreshPage"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': refreshing || app.loading }" />
        <span class="hidden sm:inline">{{ refreshing ? '刷新中…' : '刷新' }}</span>
      </button>
      <button type="button" class="btn btn-primary btn-sm" @click="createOpen = true">
        <Plus class="w-4 h-4" />
        <span>新建分享</span>
      </button>
    </Teleport>

    <!-- Unified Filter Bar -->
    <ResourceFilterBar
      :tabs="typeTabs"
      :active-tab="typeFilter"
      :search="keyword"
      search-placeholder="搜索名称、备注或 Token…"
      :view-mode="viewMode"
      facet-label="状态"
      :facet-value="statusFilter"
      :facet-options="statusTabs"
      @update:active-tab="typeFilter = $event as 'all' | ShareResourceType"
      @update:search="keyword = $event"
      @update:view-mode="viewMode = $event"
      @update:facet-value="statusFilter = $event as 'all' | 'active' | 'expired'"
    />

    <!-- Loading -->
    <div
      v-if="app.loading && !app.initialized"
      class="panel h-52 flex items-center justify-center gap-2 text-sm text-slate-400"
    >
      <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
      <span>加载中…</span>
    </div>

    <!-- Load Error -->
    <div
      v-else-if="!app.initialized && app.loadError"
      class="panel py-16 px-6 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div class="w-11 h-11 rounded-xl bg-rose-500/12 flex items-center justify-center text-rose-400">
        <AlertCircle class="w-5 h-5" />
      </div>
      <div class="text-sm text-slate-300">{{ app.loadError }}</div>
      <button type="button" class="btn btn-secondary btn-sm" :disabled="refreshing" @click="refreshPage">
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': refreshing }" />
        <span>重新加载</span>
      </button>
    </div>

    <!-- Empty -->
    <div
      v-else-if="filteredShares.length === 0"
      class="panel py-16 px-6 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div class="w-11 h-11 rounded-xl bg-slate-400/10 flex items-center justify-center text-slate-500">
        <Share2 class="w-5 h-5" />
      </div>
      <div class="text-sm text-slate-400">
        {{ hasActiveFilters ? '没有匹配的分享' : '暂无分享链接' }}
      </div>
      <div class="flex items-center gap-2">
        <button v-if="hasActiveFilters" type="button" class="btn btn-secondary btn-sm" @click="resetFilters">
          重置筛选
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="createOpen = true">
          <Plus class="w-4 h-4" />
          <span>新建分享</span>
        </button>
      </div>
    </div>

    <!-- CARD VIEW (Default) -->
    <div
      v-else-if="viewMode === 'card'"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity duration-150"
      :class="{ 'opacity-65 pointer-events-none': refreshing }"
    >
      <article
        v-for="share in filteredShares"
        :key="shareKey(share)"
        class="resource-card p-4 flex flex-col justify-between gap-3.5"
        :class="{ 'opacity-60': !isShareActive(share) }"
      >
        <div class="space-y-3.5">
          <!-- Card Header -->
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <div class="card-emblem" :class="emblemClass(share.type)">
                <component :is="typeIcon(share.type)" class="w-4 h-4" />
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="text-[14.5px] font-semibold text-slate-100 truncate" :title="shareTitle(share)">
                  {{ shareTitle(share) }}
                </h3>
                <div class="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 min-w-0">
                  <span class="shrink-0">{{ shareTypeLabel(share.type) }}</span>
                  <template v-if="share.name !== shareTitle(share)">
                    <span class="text-slate-600 shrink-0">·</span>
                    <span class="font-mono-num truncate" :title="share.name">{{ share.name }}</span>
                  </template>
                </div>
              </div>
            </div>

            <span
              class="font-mono-num text-[11px] px-2 py-0.5 rounded-md shrink-0 mt-0.5"
              :class="
                shareValidityText(share).active
                  ? 'bg-emerald-500/12 text-emerald-300'
                  : 'bg-rose-500/12 text-rose-300'
              "
            >
              {{ shareValidityText(share).text }}
            </span>
          </div>

          <div
            v-if="share.configFile || (share.remark && share.remark !== shareTitle(share))"
            class="flex items-center flex-wrap gap-1.5 text-xs"
          >
            <span
              v-if="share.configFile"
              class="px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-300 text-[11px] truncate max-w-[160px]"
            >
              {{ share.configFile }}
            </span>
            <span
              v-if="share.remark && share.remark !== shareTitle(share)"
              class="text-slate-400 truncate"
            >
              {{ share.remark }}
            </span>
          </div>

          <!-- Inset Well: Share URL Slot -->
          <div class="card-well px-3 py-2 flex items-center gap-2">
            <code class="font-mono-num text-xs text-slate-300 truncate flex-1 select-all">
              {{ shortSharePath(share) }}
            </code>
            <button
              type="button"
              class="btn btn-ghost btn-icon shrink-0"
              :title="copiedKey === shareKey(share) ? '已复制' : '复制链接'"
              aria-label="复制链接"
              @click="copyShare(share)"
            >
              <Check v-if="copiedKey === shareKey(share)" class="w-3.5 h-3.5 text-emerald-400" />
              <Copy v-else class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-3 border-t border-slate-400/10 flex items-center justify-between gap-2">
          <span class="font-mono-num text-[11px] text-slate-500">
            {{ formatDate(share.createdAt) }}
          </span>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="btn btn-ghost btn-sm px-2.5 py-1 text-xs text-slate-200"
              @click="activeShare = share"
            >
              <QrCode class="w-3.5 h-3.5 text-amber-400" />
              <span>二维码</span>
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-icon text-slate-400 hover:text-rose-400"
              title="删除"
              aria-label="删除"
              @click="requestDelete(share)"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- TABLE VIEW -->
    <div
      v-else
      class="panel overflow-x-auto transition-opacity duration-150"
      :class="{ 'opacity-65 pointer-events-none': refreshing }"
    >
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-400/12 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-4 pr-2.5">名称</th>
            <th class="py-3 px-2.5">资源</th>
            <th class="py-3 px-2.5">分享链接</th>
            <th class="py-3 px-2.5 whitespace-nowrap">有效期</th>
            <th class="py-3 px-2.5 whitespace-nowrap hidden xl:table-cell">创建时间</th>
            <th class="py-3 pl-2.5 pr-4 text-right whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-400/10 text-sm">
          <tr
            v-for="share in filteredShares"
            :key="shareKey(share)"
            class="hover:bg-[#162038]/60 transition-colors"
            :class="{ 'opacity-60': !isShareActive(share) }"
          >
            <td class="py-3 pl-4 pr-2.5 max-w-[175px]">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="table-emblem" :class="emblemClass(share.type)">
                  <component :is="typeIcon(share.type)" class="w-3.5 h-3.5" />
                </div>
                <span class="font-medium text-slate-100 truncate" :title="shareTitle(share)">
                  {{ shareTitle(share) }}
                </span>
              </div>
            </td>

            <td class="py-3 px-2.5 max-w-[180px] whitespace-nowrap">
              <div class="flex items-center gap-1.5 min-w-0">
                <span
                  class="text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0"
                  :class="typeBadgeClass(share.type)"
                >
                  {{ shortTypeLabel(share.type) }}
                </span>
                <span
                  class="font-mono-num text-xs text-slate-300 truncate block min-w-0"
                  :title="share.name"
                >
                  {{ share.name }}
                </span>
                <span
                  v-if="share.configFile"
                  class="hidden 2xl:inline-block px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 text-[11px] truncate max-w-[96px] shrink-0"
                  :title="`配置模板: ${share.configFile}`"
                >
                  {{ share.configFile }}
                </span>
              </div>
            </td>

            <td class="py-3 px-2.5 max-w-[185px]">
              <div class="slot px-2 py-1 inline-flex items-center gap-1.5 max-w-full">
                <code class="font-mono-num text-xs text-slate-300 truncate">
                  {{ shortSharePath(share) }}
                </code>
                <button
                  type="button"
                  class="text-slate-400 hover:text-slate-100 p-0.5 shrink-0 cursor-pointer"
                  :title="copiedKey === shareKey(share) ? '已复制' : '复制链接'"
                  aria-label="复制链接"
                  @click="copyShare(share)"
                >
                  <Check v-if="copiedKey === shareKey(share)" class="w-3.5 h-3.5 text-emerald-400" />
                  <Copy v-else class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>

            <td class="py-3 px-2.5 whitespace-nowrap">
              <span
                class="font-mono-num text-xs px-2 py-0.5 rounded-md"
                :class="
                  shareValidityText(share).active
                    ? 'bg-emerald-500/12 text-emerald-300'
                    : 'bg-rose-500/12 text-rose-300'
                "
              >
                {{ shareValidityText(share).text }}
              </span>
            </td>

            <td class="py-3 px-2.5 font-mono-num text-xs text-slate-400 whitespace-nowrap hidden xl:table-cell">
              {{ formatDate(share.createdAt) }}
            </td>

            <td class="py-3 pl-2.5 pr-4 whitespace-nowrap">
              <div class="flex items-center justify-end gap-1">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  @click="activeShare = share"
                >
                  <QrCode class="w-3.5 h-3.5 text-amber-400" />
                  <span>二维码</span>
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon text-slate-400 hover:text-rose-400"
                  title="删除"
                  aria-label="删除"
                  @click="requestDelete(share)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create Share Modal -->
    <CreateShareModal
      :open="createOpen"
      @close="createOpen = false"
      @created="activeShare = $event"
    />

    <!-- Centered Share Detail & QR Modal -->
    <ShareDetailDrawer
      :share="activeShare"
      @close="activeShare = null"
      @delete="requestDelete"
    />

    <!-- Delete Confirmation -->
    <ConfirmDialog
      :open="Boolean(deletingShare)"
      title="删除分享"
      :message="
        deletingShare
          ? `确定删除分享「${shareTitle(deletingShare)}」？删除后该链接立即失效。`
          : ''
      "
      confirm-text="删除"
      danger
      :loading="deleting"
      @cancel="deletingShare = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  AlertCircle,
  Check,
  Copy,
  FileCode2,
  Layers,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Rss,
  Share2,
  Trash2,
} from 'lucide-vue-next';
import { api } from '@/api';
import type { ShareResourceType, ShareTokenItem } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { copyToClipboard, formatDate } from '@/utils/format';
import { buildShareUrl, isShareActive, shareTypeLabel, shareValidityText } from '@/utils/share';
import ResourceFilterBar from '@/components/ResourceFilterBar.vue';
import CreateShareModal from '@/components/CreateShareModal.vue';
import ShareDetailDrawer from '@/components/ShareDetailDrawer.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const VIEW_MODE_KEY = 'sub-store-panel-shares-view';

const route = useRoute();
const app = useAppStore();
const toast = useToastStore();

const typeFilter = ref<'all' | ShareResourceType>('all');
const statusFilter = ref<'all' | 'active' | 'expired'>('all');
const keyword = ref('');
const viewMode = ref<'card' | 'table'>(
  localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'card',
);

const createOpen = ref(false);
const activeShare = ref<ShareTokenItem | null>(null);
const copiedKey = ref('');
const deletingShare = ref<ShareTokenItem | null>(null);
const deleting = ref(false);
const refreshing = ref(false);

watch(viewMode, (mode) => {
  localStorage.setItem(VIEW_MODE_KEY, mode);
});

const typeTabs = computed(() => [
  { value: 'all' as const, label: '全部', count: app.shares.length },
  { value: 'file' as const, label: '文件', count: app.shares.filter((s) => s.type === 'file').length },
  { value: 'col' as const, label: '组合', count: app.shares.filter((s) => s.type === 'col').length },
  { value: 'sub' as const, label: '单条', count: app.shares.filter((s) => s.type === 'sub').length },
]);

const statusTabs = [
  { value: 'all', label: '全部', dotClass: 'bg-slate-400' },
  { value: 'active', label: '有效', dotClass: 'bg-emerald-400' },
  { value: 'expired', label: '已失效', dotClass: 'bg-rose-400' },
];

const hasActiveFilters = computed(
  () => typeFilter.value !== 'all' || statusFilter.value !== 'all' || Boolean(keyword.value),
);

const filteredShares = computed(() => {
  const q = keyword.value.toLowerCase();
  return app.shares.filter((share) => {
    if (typeFilter.value !== 'all' && share.type !== typeFilter.value) return false;
    const active = isShareActive(share);
    if (statusFilter.value === 'active' && !active) return false;
    if (statusFilter.value === 'expired' && active) return false;
    if (!q) return true;
    return (
      (share.name || '').toLowerCase().includes(q) ||
      (share.displayName || '').toLowerCase().includes(q) ||
      (share.remark || '').toLowerCase().includes(q) ||
      (share.token || '').toLowerCase().includes(q) ||
      (share.configFile || '').toLowerCase().includes(q)
    );
  });
});

function resetFilters() {
  typeFilter.value = 'all';
  statusFilter.value = 'all';
  keyword.value = '';
}

function shareKey(share: ShareTokenItem): string {
  return `${share.type}:${share.name}:${share.token}`;
}

function shareTitle(share: ShareTokenItem): string {
  return share.displayName || share.remark || share.name;
}

function shortTypeLabel(type: ShareResourceType): string {
  if (type === 'file') return '文件';
  if (type === 'col') return '组合';
  return '单条';
}

function typeIcon(type: ShareResourceType) {
  if (type === 'file') return FileCode2;
  if (type === 'col') return Layers;
  return Rss;
}

function emblemClass(type: ShareResourceType): string {
  if (type === 'file') return 'emblem-sky';
  if (type === 'col') return 'emblem-emerald';
  return 'emblem-amber';
}

function typeBadgeClass(type: ShareResourceType): string {
  if (type === 'file') return 'bg-sky-500/15 text-sky-300';
  if (type === 'col') return 'bg-emerald-500/15 text-emerald-300';
  return 'bg-amber-500/15 text-amber-300';
}

function shortSharePath(share: ShareTokenItem): string {
  return `/share/${share.type}/${share.name}?token=${share.token}`;
}

async function copyShare(share: ShareTokenItem) {
  const url = buildShareUrl(share, { shareBaseUrl: app.settings.shareBaseUrl });
  const ok = await copyToClipboard(url);
  if (ok) {
    const key = shareKey(share);
    copiedKey.value = key;
    toast.success('已复制分享链接');
    window.setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = '';
    }, 1500);
  } else {
    toast.error('复制失败');
  }
}

function requestDelete(share: ShareTokenItem) {
  deletingShare.value = share;
}

async function confirmDelete() {
  if (!deletingShare.value) return;
  deleting.value = true;
  try {
    const target = deletingShare.value;
    await api.deleteShare(target.token, target.type, target.name);
    await app.fetchShares();
    if (activeShare.value && shareKey(activeShare.value) === shareKey(target)) {
      activeShare.value = null;
    }
    deletingShare.value = null;
    toast.success('已删除分享');
  } catch (e: any) {
    toast.error(e?.message || '删除失败');
  } finally {
    deleting.value = false;
  }
}

async function refreshPage() {
  if (refreshing.value || app.loading) return;
  refreshing.value = true;
  try {
    await app.refreshAll();
    toast.success('已刷新');
  } catch (e: any) {
    toast.error(e?.message || '刷新失败');
  } finally {
    refreshing.value = false;
  }
}

onMounted(() => {
  const qType = route.query.type;
  if (qType === 'file' || qType === 'col' || qType === 'sub') {
    typeFilter.value = qType;
  }
  if (typeof route.query.q === 'string' && route.query.q) {
    keyword.value = route.query.q;
  }
  if (!app.initialized && !app.loading) {
    void app.fetchAll();
  }
});
</script>
