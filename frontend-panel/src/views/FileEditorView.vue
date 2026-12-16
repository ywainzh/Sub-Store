<template>
  <div class="space-y-5">
    <!-- Topbar Actions -->
    <Teleport defer to="#topbar-actions">
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        :disabled="loadingRecord || saving"
        @click="handlePreview"
      >
        <Eye class="w-3.5 h-3.5" />
        <span>预览输出</span>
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
      <!-- Metadata Bar -->
      <div class="panel p-5 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">名称 *</label>
            <input
              v-model.trim="form.name"
              type="text"
              placeholder="如 Clash-Full"
              class="field-input font-mono-num"
              required
            />
          </div>
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">显示名称</label>
            <input v-model.trim="form.displayName" type="text" placeholder="可选" class="field-input" />
          </div>
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">备注</label>
            <input v-model.trim="form.remark" type="text" placeholder="可选" class="field-input" />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">文件类型</label>
            <select v-model="form.type" class="field-input" @change="onTypeChange">
              <option value="mihomoConfig">Mihomo 配置</option>
              <option value="file">普通文件</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">内容来源</label>
            <select v-model="form.sourceMode" class="field-input">
              <option value="local">本地内容</option>
              <option value="remote">远程链接</option>
              <template v-if="form.type === 'mihomoConfig'">
                <option value="collection">组合订阅</option>
                <option value="subscription">单条订阅</option>
              </template>
            </select>
          </div>

          <div
            v-if="form.type === 'mihomoConfig' && (form.sourceMode === 'collection' || form.sourceMode === 'subscription')"
            class="space-y-1.5"
          >
            <label class="text-xs font-medium text-slate-400">
              {{ form.sourceMode === 'collection' ? '目标组合订阅' : '目标单条订阅' }}
            </label>
            <select v-model="form.sourceName" class="field-input">
              <option value="" disabled>请选择</option>
              <option
                v-for="item in sourceNameOptions"
                :key="item.name"
                :value="item.name"
              >
                {{ item.label }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Content Editor (Local) -->
      <div v-if="form.sourceMode === 'local'" class="panel p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="text-xs font-medium text-slate-400">文件内容</span>
            <span class="font-mono-num text-[11px] text-slate-500">
              {{ formatBytes(byteLength(form.content)) }} · {{ contentLineCount }} 行
            </span>
          </div>
          <div class="inline-flex p-0.5 rounded-md bg-[#0B1120] border border-slate-400/12">
            <button
              v-for="lang in langOptions"
              :key="lang.value"
              type="button"
              class="px-2 py-0.5 rounded text-[11px] font-mono-num transition-colors cursor-pointer"
              :class="
                editorLang === lang.value
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              "
              @click="editorLang = lang.value"
            >
              {{ lang.label }}
            </button>
          </div>
        </div>

        <CodeEditor v-model="form.content" :lang="editorLang" min-height="460px" />
      </div>

      <!-- Remote URL -->
      <div v-else-if="form.sourceMode === 'remote'" class="panel p-5 space-y-1.5">
        <label class="text-xs font-medium text-slate-400">远程文件链接</label>
        <textarea
          v-model="form.url"
          rows="4"
          placeholder="https://...（多条链接每行一个）"
          class="field-input font-mono-num text-xs leading-relaxed resize-y"
        />
      </div>

      <!-- Advanced Options -->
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
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">User-Agent</label>
              <input v-model.trim="form.ua" type="text" placeholder="可选" class="field-input font-mono-num text-xs" />
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">代理 / 策略</label>
              <input v-model.trim="form.proxy" type="text" placeholder="可选" class="field-input font-mono-num text-xs" />
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">标签</label>
              <input v-model="form.tagsInput" type="text" placeholder="逗号分隔" class="field-input text-xs" />
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-6">
            <label class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input v-model="form.download" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
              <span>以附件形式下载</span>
            </label>
            <label class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input v-model="form.ignoreFailedRemoteFile" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
              <span>忽略远程拉取失败</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Existing Process Pipeline (collapsed by default, supports inline script & JSON) -->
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

        <div v-if="showProcess" class="px-5 pb-5 pt-2 border-t border-slate-400/10 space-y-4">
          <div class="flex items-center justify-between gap-2">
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
              class="btn btn-ghost btn-sm text-xs shrink-0"
              @click="editingProcessJson = !editingProcessJson"
            >
              {{ editingProcessJson ? '收起 JSON' : '编辑 JSON' }}
            </button>
          </div>

          <!-- Inline JS script quick editors if present -->
          <div
            v-for="(item, idx) in processItems"
            v-show="!editingProcessJson && isInlineScript(item)"
            :key="`script-${item.id || idx}`"
            class="space-y-1.5"
          >
            <div class="text-xs font-medium text-slate-400">
              {{ item.customName || `内联脚本 #${idx + 1}` }}
            </div>
            <CodeEditor
              :model-value="item.args?.content || ''"
              lang="js"
              min-height="240px"
              @update:model-value="updateInlineScript(idx, $event)"
            />
          </div>

          <!-- Raw JSON editor -->
          <div v-if="editingProcessJson" class="space-y-1.5">
            <CodeEditor v-model="processJsonText" lang="json" min-height="240px" />
            <p v-if="processJsonError" class="text-xs text-rose-400">{{ processJsonError }}</p>
          </div>
        </div>
      </div>
    </form>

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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ChevronDown, Eye, Loader2, Save } from 'lucide-vue-next';
import { api } from '@/api';
import type { ProcessItem, SubStoreFile } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { byteLength, detectFileBadge, displayNameOf, formatBytes } from '@/utils/format';
import CodeEditor from '@/components/CodeEditor.vue';
import FilePreviewDrawer from '@/components/FilePreviewDrawer.vue';

const route = useRoute();
const router = useRouter();
const app = useAppStore();
const toast = useToastStore();

const isEdit = computed(() => Boolean(route.params.name));
const originalName = computed(() => (route.params.name ? String(route.params.name) : ''));

const loadingRecord = ref(false);
const saving = ref(false);
const showAdvanced = ref(false);
const showProcess = ref(false);
const editingProcessJson = ref(false);

const originalRecord = ref<SubStoreFile | null>(null);
const processItems = ref<ProcessItem[]>([]);
const processJsonText = ref('[]');
const processJsonError = ref('');

const editorLang = ref<'yaml' | 'json' | 'js' | 'text'>('yaml');

const langOptions = [
  { value: 'yaml' as const, label: 'YAML' },
  { value: 'json' as const, label: 'JSON' },
  { value: 'js' as const, label: 'JS' },
  { value: 'text' as const, label: 'TEXT' },
];

const form = reactive({
  name: '',
  displayName: '',
  remark: '',
  type: 'mihomoConfig' as 'mihomoConfig' | 'file',
  sourceMode: 'local' as 'local' | 'remote' | 'collection' | 'subscription',
  sourceName: '',
  url: '',
  content: '',
  ua: '',
  proxy: '',
  download: false,
  ignoreFailedRemoteFile: false,
  tagsInput: '',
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

const contentLineCount = computed(() => (form.content ? form.content.split(/\r?\n/).length : 0));

const sourceNameOptions = computed(() => {
  if (form.sourceMode === 'collection') {
    return app.collections.map((c) => ({ name: c.name, label: displayNameOf(c) }));
  }
  return app.subs.map((s) => ({ name: s.name, label: displayNameOf(s) }));
});

function onTypeChange() {
  if (form.type === 'file' && (form.sourceMode === 'collection' || form.sourceMode === 'subscription')) {
    form.sourceMode = 'local';
  }
  if (form.type === 'mihomoConfig') {
    editorLang.value = 'yaml';
  }
}

function isInlineScript(item: ProcessItem): boolean {
  return item.type === 'Script Operator' && item.args?.mode === 'script';
}

function updateInlineScript(idx: number, nextContent: string) {
  const next = processItems.value.map((item, i) =>
    i === idx ? { ...item, args: { ...(item.args || {}), content: nextContent } } : item,
  );
  processItems.value = next;
  processJsonText.value = JSON.stringify(next, null, 2);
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

function buildPayload(): Partial<SubStoreFile> {
  const base = originalRecord.value ? { ...originalRecord.value } : {};
  const tags = form.tagsInput
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const payload: Record<string, any> = {
    ...base,
    name: form.name.trim(),
    displayName: form.displayName.trim(),
    'display-name': form.displayName.trim(),
    remark: form.remark.trim(),
    type: form.type,
    ua: form.ua.trim(),
    proxy: form.proxy.trim(),
    download: form.download,
    ignoreFailedRemoteFile: form.ignoreFailedRemoteFile,
    tag: tags,
    process: processItems.value,
  };

  if (form.type === 'mihomoConfig') {
    payload.sourceType = form.sourceMode;
    payload.source = form.sourceMode === 'remote' ? 'remote' : 'local';
    if (form.sourceMode === 'collection' || form.sourceMode === 'subscription') {
      payload.sourceName = form.sourceName;
    } else {
      delete payload.sourceName;
    }
  } else {
    payload.source = form.sourceMode === 'remote' ? 'remote' : 'local';
    delete payload.sourceType;
    delete payload.sourceName;
  }

  if (form.sourceMode === 'local') {
    payload.content = form.content;
  } else if (form.sourceMode === 'remote') {
    payload.url = form.url;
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
  previewState.title = payload.displayName || payload.name || '预览输出';
  previewState.fileName = payload.name
    ? payload.name.includes('.')
      ? payload.name
      : `${payload.name}.${editorLang.value === 'yaml' ? 'yaml' : 'txt'}`
    : 'preview.yaml';
  previewState.lang = editorLang.value;
  previewState.loading = true;
  previewState.error = '';
  previewState.content = '';
  try {
    const res = await api.previewFile(payload);
    previewState.content = res?.processed ?? res?.original ?? '';
  } catch (e: any) {
    previewState.error = e?.message || '预览失败';
  } finally {
    previewState.loading = false;
  }
}

async function handleSave() {
  if (!form.name.trim()) {
    toast.error('请输入文件名称');
    return;
  }
  if (processJsonError.value) {
    toast.error(processJsonError.value);
    return;
  }

  saving.value = true;
  try {
    const payload = buildPayload();
    if (isEdit.value) {
      await api.updateFile(originalName.value, payload);
    } else {
      await api.createFile(payload);
    }
    await app.fetchFiles();
    toast.success(isEdit.value ? '已保存' : '已创建');
    router.push('/files');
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
  if (!isEdit.value) return;

  loadingRecord.value = true;
  try {
    const data = await api.getWholeFile(originalName.value);
    originalRecord.value = data;
    form.name = data.name || '';
    form.displayName = data.displayName || data['display-name'] || '';
    form.remark = data.remark || '';
    const isMihomo = data.type === 'mihomoConfig' || data.type === 'mihomoProfile';
    form.type = isMihomo ? 'mihomoConfig' : 'file';

    if (isMihomo) {
      const st = data.sourceType || (data.url ? 'remote' : 'local');
      form.sourceMode =
        st === 'remote' || st === 'collection' || st === 'subscription' ? st : 'local';
      form.sourceName = data.sourceName || '';
    } else {
      form.sourceMode = data.source === 'remote' ? 'remote' : 'local';
    }

    form.url = data.url || '';
    form.content = data.content || '';
    form.ua = data.ua || '';
    form.proxy = data.proxy || '';
    form.download = Boolean(data.download);
    form.ignoreFailedRemoteFile = Boolean(data.ignoreFailedRemoteFile);
    form.tagsInput = Array.isArray(data.tag) ? data.tag.join(', ') : '';

    editorLang.value = detectFileBadge(data).lang;
    processItems.value = Array.isArray(data.process) ? JSON.parse(JSON.stringify(data.process)) : [];
    processJsonText.value = JSON.stringify(processItems.value, null, 2);
  } catch (e: any) {
    toast.error(e?.message || '加载失败');
    router.replace('/files');
  } finally {
    loadingRecord.value = false;
  }
}

onMounted(loadInitial);
</script>
