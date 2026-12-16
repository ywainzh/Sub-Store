<template>
  <div class="space-y-5" @click="openMenuName = null">
    <!-- Topbar Actions -->
    <Teleport defer to="#topbar-actions">
      <RouterLink to="/files/new" class="btn btn-primary btn-sm">
        <Plus class="w-4 h-4" />
        <span>新建文件</span>
      </RouterLink>
    </Teleport>

    <!-- Unified Toolbar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="toolbar-group self-start">
        <button
          v-for="tab in filterTabs"
          :key="tab.value"
          type="button"
          class="px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
          :class="
            typeFilter === tab.value
              ? 'bg-[#172137] text-slate-100'
              : 'text-slate-400 hover:text-slate-200'
          "
          @click="typeFilter = tab.value"
        >
          <span>{{ tab.label }}</span>
          <span class="font-mono-num text-[11px] opacity-70">{{ tab.count }}</span>
        </button>
      </div>

      <div class="flex items-center gap-2.5">
        <div class="relative flex-1 sm:w-60 sm:flex-none">
          <Search class="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model.trim="keyword"
            type="text"
            placeholder="搜索文件…"
            class="field-input pl-8 py-1.5 text-xs"
          />
        </div>
        <ViewModeToggle v-model="viewMode" />
      </div>
    </div>

    <!-- Loading -->
    <div
      v-if="app.loading && !app.initialized"
      class="panel h-52 flex items-center justify-center gap-2 text-sm text-slate-400"
    >
      <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
      <span>加载中…</span>
    </div>

    <!-- Empty -->
    <div
      v-else-if="filteredFiles.length === 0"
      class="panel py-16 px-6 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div class="w-11 h-11 rounded-xl bg-slate-400/10 flex items-center justify-center text-slate-500">
        <FileCode2 class="w-5 h-5" />
      </div>
      <div class="text-sm text-slate-400">
        {{ keyword || typeFilter !== 'all' ? '没有匹配的文件' : '暂无文件' }}
      </div>
      <RouterLink v-if="!keyword && typeFilter === 'all'" to="/files/new" class="btn btn-primary btn-sm">
        <Plus class="w-4 h-4" />
        <span>新建文件</span>
      </RouterLink>
    </div>

    <!-- CARD VIEW (Default) -->
    <div
      v-else-if="viewMode === 'card'"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      <article
        v-for="file in filteredFiles"
        :key="file.name"
        class="resource-card p-4 flex flex-col justify-between gap-3.5"
      >
        <div class="space-y-3.5">
          <!-- Card Header -->
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <div class="card-emblem" :class="fileEmblemClass(file)">
                <FileCode2 class="w-4 h-4" />
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="text-[14.5px] font-semibold text-slate-100 truncate" :title="displayNameOf(file)">
                  {{ displayNameOf(file) }}
                </h3>
                <div class="mt-0.5 text-xs text-slate-400 truncate">
                  {{ sourceLabel(file) }}
                </div>
              </div>
            </div>

            <span
              class="font-mono-num text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 mt-0.5"
              :class="badgeClass(file)"
            >
              {{ detectFileBadge(file).label }}
            </span>
          </div>

          <p v-if="file.remark" class="text-xs text-slate-400 truncate">{{ file.remark }}</p>

          <!-- Inset Well: File Spec -->
          <div class="card-well px-3 py-2.5 flex items-center justify-between gap-3 text-xs">
            <span class="font-mono-num text-slate-200 truncate">
              {{ sizeLabel(file) }}
            </span>
            <span
              v-if="file.displayName && file.displayName !== file.name"
              class="font-mono-num text-[11px] text-slate-500 truncate max-w-[120px]"
            >
              {{ file.name }}
            </span>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-3 border-t border-slate-400/10 flex items-center justify-between gap-2">
          <span class="text-[11px] text-slate-500 truncate">
            {{ isMihomo(file) ? 'Mihomo 配置' : '普通文件' }}
          </span>

          <div class="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              class="btn btn-ghost btn-sm px-2 py-1 text-xs"
              @click="openPreview(file)"
            >
              <Eye class="w-3.5 h-3.5" />
              <span>预览</span>
            </button>
            <RouterLink
              :to="`/files/edit/${encodeURIComponent(file.name)}`"
              class="btn btn-ghost btn-sm px-2 py-1 text-xs"
            >
              <Pencil class="w-3.5 h-3.5" />
              <span>编辑</span>
            </RouterLink>
            <button
              type="button"
              class="btn btn-ghost btn-sm px-2 py-1 text-xs"
              :class="shareCountOf(file.name) > 0 ? 'text-amber-300 hover:text-amber-200' : ''"
              @click="handleShare(file.name)"
            >
              <Share2 class="w-3.5 h-3.5" />
              <span>分享</span>
              <span
                v-if="shareCountOf(file.name) > 0"
                class="font-mono-num text-[11px] px-1 rounded bg-amber-500/15 text-amber-300"
              >
                {{ shareCountOf(file.name) }}
              </span>
            </button>

            <div class="relative" @click.stop>
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label="更多"
                @click="openMenuName = openMenuName === file.name ? null : file.name"
              >
                <MoreHorizontal class="w-4 h-4" />
              </button>
              <div
                v-if="openMenuName === file.name"
                class="absolute right-0 bottom-full mb-1.5 z-40 w-36 rounded-lg bg-[#162036] border border-slate-400/20 shadow-xl py-1 text-xs"
              >
                <button
                  type="button"
                  class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                  @click="openCreateShare(file.name)"
                >
                  <Plus class="w-3.5 h-3.5 text-amber-400" />
                  <span>新建分享</span>
                </button>
                <button
                  type="button"
                  class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                  @click="copyInternalUrl(file.name)"
                >
                  <Copy class="w-3.5 h-3.5 text-slate-400" />
                  <span>复制内部链接</span>
                </button>
                <div class="my-1 border-t border-slate-400/10" />
                <button
                  type="button"
                  class="w-full px-3 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                  @click="requestDelete(file)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                  <span>删除</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>

    <!-- TABLE VIEW -->
    <div v-else class="panel overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-400/12 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-4 pr-2.5">名称</th>
            <th class="py-3 px-2.5 whitespace-nowrap">格式</th>
            <th class="py-3 px-2.5 whitespace-nowrap">来源</th>
            <th class="py-3 px-2.5 whitespace-nowrap">内容</th>
            <th class="py-3 pl-2.5 pr-4 text-right whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-400/10 text-sm">
          <tr
            v-for="file in filteredFiles"
            :key="file.name"
            class="hover:bg-[#162038]/60 transition-colors"
          >
            <td class="py-3 pl-4 pr-2.5 max-w-[220px]">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="table-emblem" :class="fileEmblemClass(file)">
                  <FileCode2 class="w-3.5 h-3.5" />
                </div>
                <span class="font-medium text-slate-100 truncate" :title="displayNameOf(file)">
                  {{ displayNameOf(file) }}
                </span>
              </div>
            </td>

            <td class="py-3 px-2.5 whitespace-nowrap">
              <span
                class="font-mono-num text-[10px] font-semibold px-2 py-0.5 rounded-md"
                :class="badgeClass(file)"
              >
                {{ detectFileBadge(file).label }}
              </span>
            </td>

            <td class="py-3 px-2.5 text-xs text-slate-300 whitespace-nowrap">
              {{ sourceLabel(file) }}
            </td>

            <td class="py-3 px-2.5 font-mono-num text-xs text-slate-400 whitespace-nowrap">
              {{ sizeLabel(file) }}
            </td>

            <td class="py-3 pl-2.5 pr-4 whitespace-nowrap">
              <div class="flex items-center justify-end gap-0.5">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  @click="openPreview(file)"
                >
                  <Eye class="w-3.5 h-3.5" />
                  <span>预览</span>
                </button>
                <RouterLink
                  :to="`/files/edit/${encodeURIComponent(file.name)}`"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                >
                  <Pencil class="w-3.5 h-3.5" />
                  <span>编辑</span>
                </RouterLink>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon"
                  :class="shareCountOf(file.name) > 0 ? 'text-amber-300' : ''"
                  title="分享"
                  aria-label="分享"
                  @click="handleShare(file.name)"
                >
                  <Share2 class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon text-slate-400 hover:text-rose-400"
                  title="删除"
                  aria-label="删除"
                  @click="requestDelete(file)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- File Preview Drawer -->
    <FilePreviewDrawer
      :open="previewState.open"
      :title="previewState.title"
      :file-name="previewState.fileName"
      :lang="previewState.lang"
      :loading="previewState.loading"
      :error="previewState.error"
      :content="previewState.content"
      @close="previewState.open = false"
    />

    <!-- Create Share Modal -->
    <CreateShareModal
      :open="createShareState.open"
      preset-type="file"
      :preset-name="createShareState.name"
      @close="createShareState.open = false"
      @created="activeShare = $event"
    />

    <!-- Centered Share Detail Modal -->
    <ShareDetailDrawer
      :share="activeShare"
      @close="activeShare = null"
      @delete="requestDeleteShare"
    />

    <!-- Delete Confirmation -->
    <ConfirmDialog
      :open="deleteState.open"
      :title="deleteState.title"
      :message="deleteState.message"
      confirm-text="删除"
      danger
      :loading="deleteState.loading"
      @cancel="deleteState.open = false"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import {
  Copy,
  Eye,
  FileCode2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-vue-next';
import { api } from '@/api';
import type { ShareTokenItem, SubStoreFile } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import {
  byteLength,
  copyToClipboard,
  detectFileBadge,
  displayNameOf,
  formatBytes,
} from '@/utils/format';
import { isShareActive } from '@/utils/share';
import ViewModeToggle from '@/components/ViewModeToggle.vue';
import FilePreviewDrawer from '@/components/FilePreviewDrawer.vue';
import CreateShareModal from '@/components/CreateShareModal.vue';
import ShareDetailDrawer from '@/components/ShareDetailDrawer.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const VIEW_MODE_KEY = 'sub-store-panel-files-view';

const router = useRouter();
const app = useAppStore();
const toast = useToastStore();

const typeFilter = ref<'all' | 'mihomo' | 'file'>('all');
const keyword = ref('');
const viewMode = ref<'card' | 'table'>(
  localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'card',
);
const openMenuName = ref<string | null>(null);
const activeShare = ref<ShareTokenItem | null>(null);

watch(viewMode, (mode) => {
  localStorage.setItem(VIEW_MODE_KEY, mode);
});

const previewState = reactive({
  open: false,
  title: '',
  fileName: '',
  lang: 'yaml' as 'yaml' | 'json' | 'js' | 'text',
  loading: false,
  error: '',
  content: '',
});

const createShareState = reactive({
  open: false,
  name: '',
});

const deleteState = reactive({
  open: false,
  kind: 'file' as 'file' | 'share',
  name: '',
  shareItem: null as ShareTokenItem | null,
  title: '',
  message: '',
  loading: false,
});

function isMihomo(file: SubStoreFile): boolean {
  return file.type === 'mihomoConfig' || file.type === 'mihomoProfile';
}

const filterTabs = computed(() => [
  { value: 'all' as const, label: '全部', count: app.files.length },
  { value: 'mihomo' as const, label: 'Mihomo', count: app.files.filter(isMihomo).length },
  { value: 'file' as const, label: '普通文件', count: app.files.filter((f) => !isMihomo(f)).length },
]);

const filteredFiles = computed(() => {
  const q = keyword.value.toLowerCase();
  return app.files.filter((f) => {
    if (typeFilter.value === 'mihomo' && !isMihomo(f)) return false;
    if (typeFilter.value === 'file' && isMihomo(f)) return false;
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      displayNameOf(f).toLowerCase().includes(q) ||
      (f.remark || '').toLowerCase().includes(q)
    );
  });
});

function fileEmblemClass(file: SubStoreFile): string {
  const label = detectFileBadge(file).label;
  if (label === 'MIHOMO') return 'emblem-sky';
  if (label === 'JSON') return 'emblem-emerald';
  if (label === 'YAML') return 'emblem-amber';
  return 'emblem-slate';
}

function badgeClass(file: SubStoreFile): string {
  const label = detectFileBadge(file).label;
  if (label === 'MIHOMO') return 'bg-sky-500/15 text-sky-300';
  if (label === 'YAML') return 'bg-amber-500/15 text-amber-300';
  if (label === 'JSON') return 'bg-emerald-500/15 text-emerald-300';
  if (label === 'JS') return 'bg-violet-500/15 text-violet-300';
  return 'bg-slate-400/12 text-slate-300';
}

function effectiveSource(file: SubStoreFile): string {
  if (isMihomo(file)) {
    return file.sourceType || (file.url ? 'remote' : 'local');
  }
  return file.source || (file.url ? 'remote' : 'local');
}

function sourceLabel(file: SubStoreFile): string {
  const src = effectiveSource(file);
  if (src === 'remote') return '远程链接';
  if (src === 'collection') return `组合 · ${file.sourceName || ''}`;
  if (src === 'subscription') return `订阅 · ${file.sourceName || ''}`;
  if (src === 'none') return '空模板';
  return '本地内容';
}

function sizeLabel(file: SubStoreFile): string {
  const src = effectiveSource(file);
  if (src === 'remote') {
    const firstUrl = (file.url || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0];
    if (!firstUrl) return '未配置链接';
    try {
      return new URL(firstUrl).host;
    } catch {
      return firstUrl;
    }
  }
  if (!file.content) return '0 B';
  const lines = file.content.split(/\r?\n/).length;
  return `${formatBytes(byteLength(file.content))} · ${lines} 行`;
}

function shareCountOf(name: string): number {
  return app.shares.filter((s) => s.type === 'file' && s.name === name && isShareActive(s)).length;
}

async function openPreview(file: SubStoreFile) {
  const badge = detectFileBadge(file);
  previewState.open = true;
  previewState.title = displayNameOf(file);
  previewState.fileName = file.name.includes('.') ? file.name : `${file.name}.${badge.lang === 'yaml' ? 'yaml' : 'txt'}`;
  previewState.lang = badge.lang;
  previewState.loading = true;
  previewState.error = '';
  previewState.content = '';
  try {
    const res = await api.previewFile(file);
    previewState.content = res?.processed ?? res?.original ?? '';
  } catch (e: any) {
    previewState.error = e?.message || '预览失败';
  } finally {
    previewState.loading = false;
  }
}

function handleShare(name: string) {
  const existing = app.shares.filter((s) => s.type === 'file' && s.name === name);
  if (existing.length > 0) {
    router.push({ path: '/shares', query: { type: 'file', q: name } });
  } else {
    openCreateShare(name);
  }
}

function openCreateShare(name: string) {
  openMenuName.value = null;
  createShareState.name = name;
  createShareState.open = true;
}

async function copyInternalUrl(name: string) {
  openMenuName.value = null;
  const url = `${window.location.origin}/api/file/${encodeURIComponent(name)}`;
  const ok = await copyToClipboard(url);
  if (ok) toast.success('已复制内部链接');
  else toast.error('复制失败');
}

function requestDelete(file: SubStoreFile) {
  openMenuName.value = null;
  deleteState.kind = 'file';
  deleteState.name = file.name;
  deleteState.shareItem = null;
  deleteState.title = '删除文件';
  deleteState.message = `确定删除「${displayNameOf(file)}」？此操作不可撤销。`;
  deleteState.open = true;
}

function requestDeleteShare(share: ShareTokenItem) {
  deleteState.kind = 'share';
  deleteState.name = share.name;
  deleteState.shareItem = share;
  deleteState.title = '删除分享';
  deleteState.message = `确定删除分享「${share.displayName || share.remark || share.name}」？`;
  deleteState.open = true;
}

async function confirmDelete() {
  deleteState.loading = true;
  try {
    if (deleteState.kind === 'file') {
      await api.deleteFile(deleteState.name);
      await app.fetchFiles();
      toast.success('已删除文件');
    } else if (deleteState.shareItem) {
      const s = deleteState.shareItem;
      await api.deleteShare(s.token, s.type, s.name);
      await app.fetchShares();
      if (activeShare.value?.token === s.token) activeShare.value = null;
      toast.success('已删除分享');
    }
    deleteState.open = false;
  } catch (e: any) {
    toast.error(e?.message || '删除失败');
  } finally {
    deleteState.loading = false;
  }
}
</script>
