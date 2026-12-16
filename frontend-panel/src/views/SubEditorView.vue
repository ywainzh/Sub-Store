<template>
  <div class="max-w-4xl mx-auto space-y-5">
    <!-- Topbar Actions -->
    <Teleport defer to="#topbar-actions">
      <RouterLink to="/subs" class="btn btn-secondary btn-sm">
        <ArrowLeft class="w-3.5 h-3.5" />
        <span>返回</span>
      </RouterLink>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        :disabled="loadingRecord || saving"
        @click="handlePreview"
      >
        <Eye class="w-3.5 h-3.5" />
        <span>预览节点</span>
      </button>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="loadingRecord || saving || !form.name.trim()"
        @click="handleSave"
      >
        <Loader2 v-if="saving" class="w-3.5 h-3.5 animate-spin" />
        <Save v-else class="w-3.5 h-3.5" />
        <span>{{ saving ? '保存中…' : '保存' }}</span>
      </button>
    </Teleport>

    <!-- Loading -->
    <div v-if="loadingRecord" class="panel h-52 flex items-center justify-center gap-2 text-sm text-slate-400">
      <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
      <span>加载中…</span>
    </div>

    <form v-else class="space-y-5" @submit.prevent="handleSave">
      <!-- Resource Type Switcher (only when creating) -->
      <div v-if="!isEdit" class="panel p-4 flex items-center justify-between gap-4">
        <span class="text-xs font-medium text-slate-400">订阅类型</span>
        <div class="inline-flex p-1 rounded-lg bg-[#0B1120] border border-slate-400/12">
          <button
            type="button"
            class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer"
            :class="
              kind === 'sub'
                ? 'bg-amber-500/16 text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            "
            @click="kind = 'sub'"
          >
            单条订阅
          </button>
          <button
            type="button"
            class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer"
            :class="
              kind === 'col'
                ? 'bg-emerald-500/16 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            "
            @click="kind = 'col'"
          >
            组合订阅
          </button>
        </div>
      </div>

      <!-- Basic Info -->
      <div class="panel p-5 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">名称 *</label>
            <input
              v-model.trim="form.name"
              type="text"
              placeholder="唯一标识，不能包含 /"
              class="field-input font-mono-num"
              required
            />
          </div>
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">显示名称</label>
            <input
              v-model.trim="form.displayName"
              type="text"
              placeholder="留空则使用名称"
              class="field-input"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">备注</label>
            <input v-model.trim="form.remark" type="text" placeholder="可选" class="field-input" />
          </div>
          <div class="flex items-center gap-5 h-[38px]">
            <label class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input v-model="form.enabled" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
              <span>启用</span>
            </label>
            <label
              v-if="kind === 'sub' && form.source !== 'local'"
              class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none"
            >
              <input v-model="form.autoManage" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
              <span>自动检测状态</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Single Sub Source -->
      <div v-if="kind === 'sub'" class="panel p-5 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs font-medium text-slate-400">来源</span>
          <div class="inline-flex p-1 rounded-lg bg-[#0B1120] border border-slate-400/12">
            <button
              type="button"
              class="px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
              :class="
                form.source === 'remote'
                  ? 'bg-amber-500/16 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              "
              @click="form.source = 'remote'"
            >
              远程链接
            </button>
            <button
              type="button"
              class="px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer"
              :class="
                form.source === 'local'
                  ? 'bg-amber-500/16 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              "
              @click="form.source = 'local'"
            >
              本地节点
            </button>
          </div>
        </div>

        <div v-if="form.source === 'remote'" class="space-y-1.5">
          <label class="text-xs font-medium text-slate-400">订阅链接</label>
          <textarea
            v-model="form.url"
            rows="4"
            placeholder="https://...（多条链接每行一个）"
            class="field-input font-mono-num text-xs leading-relaxed resize-y"
          />
        </div>

        <div v-else class="space-y-1.5">
          <label class="text-xs font-medium text-slate-400">节点内容</label>
          <CodeEditor v-model="form.content" lang="text" min-height="260px" />
        </div>
      </div>

      <!-- Collection Subscriptions Picker -->
      <div v-else class="panel p-5 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium text-slate-400">包含的单条订阅</span>
            <span class="font-mono-num text-xs px-1.5 py-0.5 rounded bg-emerald-500/14 text-emerald-300">
              {{ form.subscriptions.length }}
            </span>
          </div>
          <div class="relative w-52">
            <Search class="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              v-model.trim="subSearch"
              type="text"
              placeholder="筛选订阅…"
              class="field-input pl-8 py-1 text-xs"
            />
          </div>
        </div>

        <!-- Selected ordered chips -->
        <div v-if="form.subscriptions.length > 0" class="flex flex-wrap gap-1.5">
          <div
            v-for="(name, idx) in form.subscriptions"
            :key="name"
            class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/12 border border-emerald-500/25 text-xs text-emerald-200"
          >
            <button
              v-if="idx > 0"
              type="button"
              class="text-emerald-400/70 hover:text-emerald-200 cursor-pointer"
              title="前移"
              @click="moveSub(idx, -1)"
            >
              <ChevronLeft class="w-3 h-3" />
            </button>
            <span>{{ subLabel(name) }}</span>
            <button
              v-if="idx < form.subscriptions.length - 1"
              type="button"
              class="text-emerald-400/70 hover:text-emerald-200 cursor-pointer"
              title="后移"
              @click="moveSub(idx, 1)"
            >
              <ChevronRight class="w-3 h-3" />
            </button>
            <button
              type="button"
              class="ml-0.5 text-emerald-400/70 hover:text-rose-300 cursor-pointer"
              title="移除"
              @click="toggleSubSelection(name)"
            >
              <X class="w-3 h-3" />
            </button>
          </div>
        </div>

        <!-- All available subs grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
          <button
            v-for="s in filteredSelectableSubs"
            :key="s.name"
            type="button"
            class="slot px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
            :class="
              form.subscriptions.includes(s.name)
                ? 'border-emerald-500/45 bg-emerald-500/8'
                : 'hover:border-slate-400/25'
            "
            @click="toggleSubSelection(s.name)"
          >
            <div class="min-w-0">
              <div class="text-xs font-medium text-slate-200 truncate">{{ displayNameOf(s) }}</div>
              <div class="font-mono-num text-[11px] text-slate-500 truncate">{{ s.name }}</div>
            </div>
            <Check
              v-if="form.subscriptions.includes(s.name)"
              class="w-4 h-4 text-emerald-400 shrink-0"
            />
          </button>
        </div>
      </div>

      <!-- Advanced Options (collapsed by default) -->
      <div class="panel overflow-hidden">
        <button
          type="button"
          class="w-full px-5 py-3.5 flex items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          @click="showAdvanced = !showAdvanced"
        >
          <span>高级设置</span>
          <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': showAdvanced }" />
        </button>

        <div v-if="showAdvanced" class="px-5 pb-5 pt-2 border-t border-slate-400/10 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">标签</label>
              <input
                v-model="form.tagsInput"
                type="text"
                placeholder="多个标签用逗号分隔"
                class="field-input text-xs"
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">远程失败处理</label>
              <select v-model="form.ignoreFailedRemoteSub" class="field-input text-xs">
                <option value="">默认</option>
                <option value="quiet">静默忽略</option>
                <option value="enabled">忽略并通知</option>
                <option value="disabled">直接报错</option>
              </select>
            </div>
          </div>

          <template v-if="kind === 'sub'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="text-xs font-medium text-slate-400">User-Agent</label>
                <input v-model.trim="form.ua" type="text" placeholder="留空使用默认" class="field-input font-mono-num text-xs" />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-medium text-slate-400">代理 / 策略</label>
                <input v-model.trim="form.proxy" type="text" placeholder="留空直连" class="field-input font-mono-num text-xs" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div class="space-y-1.5">
                <label class="text-xs font-medium text-slate-400">自定义流量信息</label>
                <input
                  v-model.trim="form.subUserinfo"
                  type="text"
                  placeholder="流量链接或 header 值"
                  class="field-input font-mono-num text-xs"
                />
              </div>
              <label class="inline-flex items-center gap-2 text-xs text-slate-300 h-[34px] cursor-pointer select-none">
                <input v-model="form.noFlow" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
                <span>不获取流量信息</span>
              </label>
            </div>
          </template>

          <div v-else class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">按标签包含订阅</label>
            <input
              v-model="form.subscriptionTagsInput"
              type="text"
              placeholder="多个标签用逗号分隔"
              class="field-input text-xs"
            />
          </div>
        </div>
      </div>

      <!-- Existing Process Pipeline (collapsed by default, lossless preservation) -->
      <div v-if="processItems.length > 0 || showProcess" class="panel overflow-hidden">
        <button
          type="button"
          class="w-full px-5 py-3.5 flex items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          @click="toggleProcessPanel"
        >
          <span class="flex items-center gap-2">
            <span>处理流程</span>
            <span class="font-mono-num px-1.5 py-0.5 rounded bg-slate-400/12 text-slate-300">
              {{ processItems.length }}
            </span>
          </span>
          <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': showProcess }" />
        </button>

        <div v-if="showProcess" class="px-5 pb-5 pt-2 border-t border-slate-400/10 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="(item, idx) in processItems"
                :key="item.id || idx"
                type="button"
                class="px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer"
                :class="
                  item.disabled
                    ? 'bg-slate-900 border-slate-700 text-slate-500 line-through'
                    : 'bg-[#0B1120] border-slate-400/18 text-slate-200'
                "
                @click="toggleOperator(idx)"
              >
                {{ item.customName || item.type }}
              </button>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-sm text-xs"
              @click="editingProcessJson = !editingProcessJson"
            >
              {{ editingProcessJson ? '收起 JSON' : '编辑 JSON' }}
            </button>
          </div>

          <div v-if="editingProcessJson" class="space-y-1.5">
            <CodeEditor v-model="processJsonText" lang="json" min-height="220px" />
            <p v-if="processJsonError" class="text-xs text-rose-400">{{ processJsonError }}</p>
          </div>
        </div>
      </div>
    </form>

    <!-- Node Preview Drawer -->
    <NodePreviewDrawer
      :open="previewState.open"
      :title="previewState.title"
      :loading="previewState.loading"
      :error="previewState.error"
      :nodes="previewState.nodes"
      @close="previewState.open = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Save,
  Search,
  X,
} from 'lucide-vue-next';
import { api } from '@/api';
import type { ProcessItem, ProxyNode } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { displayNameOf } from '@/utils/format';
import CodeEditor from '@/components/CodeEditor.vue';
import NodePreviewDrawer from '@/components/NodePreviewDrawer.vue';

const route = useRoute();
const router = useRouter();
const app = useAppStore();
const toast = useToastStore();

const isEdit = computed(() => Boolean(route.params.name));
const originalName = computed(() => (route.params.name ? String(route.params.name) : ''));
const kind = ref<'sub' | 'col'>(route.params.type === 'col' ? 'col' : 'sub');

const loadingRecord = ref(false);
const saving = ref(false);
const showAdvanced = ref(false);
const showProcess = ref(false);
const editingProcessJson = ref(false);
const subSearch = ref('');

const originalRecord = ref<Record<string, any> | null>(null);
const processItems = ref<ProcessItem[]>([]);
const processJsonText = ref('[]');
const processJsonError = ref('');

const form = reactive({
  name: '',
  displayName: '',
  remark: '',
  enabled: true,
  autoManage: true,
  source: 'remote' as 'remote' | 'local',
  url: '',
  content: '',
  ua: '',
  proxy: '',
  noFlow: false,
  subUserinfo: '',
  ignoreFailedRemoteSub: '',
  tagsInput: '',
  subscriptions: [] as string[],
  subscriptionTagsInput: '',
});

const previewState = reactive({
  open: false,
  title: '',
  loading: false,
  error: '',
  nodes: [] as ProxyNode[],
});

const filteredSelectableSubs = computed(() => {
  const q = subSearch.value.toLowerCase();
  if (!q) return app.subs;
  return app.subs.filter(
    (s) => s.name.toLowerCase().includes(q) || displayNameOf(s).toLowerCase().includes(q),
  );
});

function subLabel(name: string): string {
  const found = app.subs.find((s) => s.name === name);
  return found ? displayNameOf(found) : name;
}

function toggleSubSelection(name: string) {
  const idx = form.subscriptions.indexOf(name);
  if (idx >= 0) {
    form.subscriptions.splice(idx, 1);
  } else {
    form.subscriptions.push(name);
  }
}

function moveSub(idx: number, delta: number) {
  const next = idx + delta;
  if (next < 0 || next >= form.subscriptions.length) return;
  const arr = [...form.subscriptions];
  [arr[idx], arr[next]] = [arr[next], arr[idx]];
  form.subscriptions = arr;
}

function parseTags(input: string): string[] {
  return input
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeIgnoreMode(val: any): string {
  if (val === true) return 'enabled';
  if (val === false) return 'disabled';
  if (val === 'quiet' || val === 'enabled' || val === 'disabled') return val;
  return '';
}

function toggleProcessPanel() {
  showProcess.value = !showProcess.value;
  if (showProcess.value) {
    processJsonText.value = JSON.stringify(processItems.value, null, 2);
  }
}

function toggleOperator(idx: number) {
  const next = processItems.value.map((item, i) =>
    i === idx ? { ...item, disabled: !item.disabled } : item,
  );
  processItems.value = next;
  processJsonText.value = JSON.stringify(next, null, 2);
}

watch(processJsonText, (text) => {
  if (!editingProcessJson.value) return;
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) {
      processJsonError.value = '处理流程必须是 JSON 数组';
      return;
    }
    processItems.value = parsed;
    processJsonError.value = '';
  } catch {
    processJsonError.value = 'JSON 格式无效';
  }
});

function buildPayload(): Record<string, any> {
  const base = originalRecord.value ? { ...originalRecord.value } : {};
  const tags = parseTags(form.tagsInput);

  if (kind.value === 'sub') {
    const payload: Record<string, any> = {
      ...base,
      name: form.name.trim(),
      displayName: form.displayName.trim(),
      'display-name': form.displayName.trim(),
      remark: form.remark.trim(),
      enabled: form.enabled,
      source:
        form.source === 'remote'
          ? originalRecord.value?.source === 'url'
            ? 'url'
            : 'remote'
          : 'local',
      url: form.source === 'remote' ? form.url : base.url || '',
      content: form.source === 'local' ? form.content : base.content || '',
      ua: form.ua.trim(),
      proxy: form.proxy.trim(),
      noFlow: form.noFlow,
      subUserinfo: form.subUserinfo.trim(),
      tag: tags,
      process: processItems.value,
    };
    if (form.source !== 'local') {
      payload.autoManage = form.autoManage;
    } else {
      payload.autoManage = false;
    }
    if (form.ignoreFailedRemoteSub) {
      payload.ignoreFailedRemoteSub = form.ignoreFailedRemoteSub;
    } else {
      delete payload.ignoreFailedRemoteSub;
    }
    return payload;
  }

  const subTags = parseTags(form.subscriptionTagsInput);
  const payload: Record<string, any> = {
    ...base,
    name: form.name.trim(),
    displayName: form.displayName.trim(),
    'display-name': form.displayName.trim(),
    remark: form.remark.trim(),
    enabled: form.enabled,
    subscriptions: [...form.subscriptions],
    subscriptionTags: subTags,
    tag: tags,
    process: processItems.value,
  };
  if (form.ignoreFailedRemoteSub) {
    payload.ignoreFailedRemoteSub = form.ignoreFailedRemoteSub;
  } else {
    delete payload.ignoreFailedRemoteSub;
  }
  return payload;
}

async function handlePreview() {
  if (processJsonError.value) {
    toast.error(processJsonError.value);
    return;
  }
  const payload = buildPayload();
  previewState.open = true;
  previewState.title = payload.displayName || payload.name || '预览';
  previewState.loading = true;
  previewState.error = '';
  previewState.nodes = [];
  try {
    const res =
      kind.value === 'col'
        ? await api.previewCollection(payload)
        : await api.previewSub(payload);
    previewState.nodes = Array.isArray(res?.processed) ? res.processed : [];
  } catch (e: any) {
    previewState.error = e?.message || '解析失败';
  } finally {
    previewState.loading = false;
  }
}

async function handleSave() {
  if (!form.name.trim()) {
    toast.error('请输入名称');
    return;
  }
  if (form.name.includes('/')) {
    toast.error('名称不能包含 /');
    return;
  }
  if (processJsonError.value) {
    toast.error(processJsonError.value);
    return;
  }

  saving.value = true;
  try {
    const payload = buildPayload();
    if (kind.value === 'col') {
      if (isEdit.value) {
        await api.updateCollection(originalName.value, payload);
      } else {
        await api.createCollection(payload);
      }
    } else {
      if (isEdit.value) {
        await api.updateSub(originalName.value, payload);
      } else {
        await api.createSub(payload);
      }
    }
    await app.fetchSubsAndCollections();
    toast.success(isEdit.value ? '已保存' : '已创建');
    router.push('/subs');
  } catch (e: any) {
    toast.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function loadInitial() {
  if (!app.initialized) {
    await app.fetchAll();
  }
  if (!isEdit.value) {
    if (route.query.type === 'col') kind.value = 'col';
    return;
  }

  loadingRecord.value = true;
  try {
    kind.value = route.params.type === 'col' ? 'col' : 'sub';
    const data =
      kind.value === 'col'
        ? await api.getCollection(originalName.value)
        : await api.getSub(originalName.value);
    originalRecord.value = data;
    form.name = data.name || '';
    form.displayName = data.displayName || data['display-name'] || '';
    form.remark = data.remark || '';
    form.enabled = data.enabled !== false;
    form.tagsInput = Array.isArray(data.tag) ? data.tag.join(', ') : '';
    form.ignoreFailedRemoteSub = normalizeIgnoreMode(data.ignoreFailedRemoteSub);
    processItems.value = Array.isArray(data.process) ? JSON.parse(JSON.stringify(data.process)) : [];
    processJsonText.value = JSON.stringify(processItems.value, null, 2);

    if (kind.value === 'sub') {
      form.source = data.source === 'local' ? 'local' : 'remote';
      form.url = data.url || '';
      form.content = data.content || '';
      form.ua = data.ua || '';
      form.proxy = data.proxy || '';
      form.noFlow = Boolean(data.noFlow);
      form.subUserinfo = data.subUserinfo || '';
      form.autoManage = data.autoManage !== false;
    } else {
      form.subscriptions = Array.isArray(data.subscriptions) ? [...data.subscriptions] : [];
      form.subscriptionTagsInput = Array.isArray(data.subscriptionTags)
        ? data.subscriptionTags.join(', ')
        : '';
    }
  } catch (e: any) {
    toast.error(e?.message || '加载失败');
    router.replace('/subs');
  } finally {
    loadingRecord.value = false;
  }
}

onMounted(loadInitial);
</script>
