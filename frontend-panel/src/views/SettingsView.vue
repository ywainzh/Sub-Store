<template>
  <div class="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-start">
    <!-- Secondary Nav -->
    <nav class="panel p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
        :class="
          activeTab === tab.id
            ? 'bg-amber-500/12 text-amber-400 border border-amber-500/20'
            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-400/8 border border-transparent'
        "
        @click="switchTab(tab.id)"
      >
        <component :is="tab.icon" class="w-4 h-4 shrink-0" />
        <span>{{ tab.label }}</span>
      </button>
    </nav>

    <!-- Main Panel -->
    <div class="min-w-0 space-y-5">
      <!-- 1. Versions & Deployment -->
      <section v-if="activeTab === 'versions'" class="space-y-4">
        <div class="panel p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-sm font-semibold text-slate-100">版本与部署</h2>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                :disabled="busy || checking === 'rollback'"
                @click="openRollback"
              >
                <Loader2 v-if="checking === 'rollback'" class="w-3.5 h-3.5 animate-spin" />
                <History v-else class="w-3.5 h-3.5" />
                <span>历史版本</span>
              </button>
              <button
                type="button"
                class="btn btn-primary btn-sm"
                :disabled="busy || checking === 'update'"
                @click="openUpdate"
              >
                <Loader2 v-if="checking === 'update'" class="w-3.5 h-3.5 animate-spin" />
                <RefreshCw v-else class="w-3.5 h-3.5" />
                <span>检查更新</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="slot p-3.5">
              <div class="text-[11px] text-slate-500">当前版本</div>
              <div class="mt-1 font-mono-num text-sm font-semibold text-slate-100">
                {{ currentVersion }}
              </div>
            </div>
            <div class="slot p-3.5">
              <div class="text-[11px] text-slate-500">后端版本</div>
              <div class="mt-1 font-mono-num text-sm text-slate-200">
                {{ app.env.version || '—' }}
              </div>
            </div>
            <div class="slot p-3.5">
              <div class="text-[11px] text-slate-500">前端版本</div>
              <div class="mt-1 font-mono-num text-sm text-slate-200">
                {{ frontendVersion }}
              </div>
            </div>
          </div>

          <!-- Deployment Status -->
          <div
            v-if="deployment"
            class="slot p-4 flex items-center justify-between gap-3"
            :class="{
              'border-amber-500/35': !isTerminalPhase(deployment.phase),
              'border-emerald-500/35': deployment.phase === 'succeeded',
              'border-rose-500/35': deployment.phase === 'failed' || deployment.phase === 'recovery-required',
            }"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <Loader2
                v-if="!isTerminalPhase(deployment.phase)"
                class="w-4 h-4 animate-spin text-amber-400 shrink-0"
              />
              <CheckCircle2
                v-else-if="deployment.phase === 'succeeded'"
                class="w-4 h-4 text-emerald-400 shrink-0"
              />
              <AlertCircle v-else class="w-4 h-4 text-rose-400 shrink-0" />
              <div class="min-w-0">
                <div class="text-xs font-medium text-slate-100 font-mono-num">
                  {{ deployment.tag }} · {{ phaseLabel }}
                </div>
                <div v-if="reconnecting" class="text-[11px] text-amber-300 mt-0.5">
                  服务重启中，正在重新连接…
                </div>
                <div v-else-if="deployment.phase === 'failed'" class="text-[11px] text-rose-300 mt-0.5">
                  {{ deployment.restored ? '部署未完成，已恢复原版本' : '部署未完成，当前版本不变' }}
                </div>
              </div>
            </div>
          </div>

          <p v-if="versionMessage" class="text-xs text-slate-400">{{ versionMessage }}</p>
        </div>

        <!-- Deployment Confirm Modal -->
        <Teleport to="body">
          <div
            v-if="deployDialogOpen"
            class="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
            @click.self="deployDialogOpen = false"
          >
            <div class="panel w-full max-w-lg overflow-hidden shadow-2xl">
              <div class="px-5 h-14 border-b border-slate-400/12 flex items-center justify-between">
                <h3 class="text-sm font-semibold text-slate-100">
                  {{ deployMode === 'update' ? '安装更新' : '回退版本' }}
                </h3>
                <button type="button" class="btn btn-ghost btn-icon" aria-label="关闭" @click="deployDialogOpen = false">
                  <X class="w-4 h-4" />
                </button>
              </div>

              <div class="p-5 space-y-4">
                <div v-if="deployMode === 'rollback'" class="space-y-2">
                  <div class="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    <button
                      v-for="v in rollbackVersions"
                      :key="v.tag"
                      type="button"
                      class="w-full slot px-3.5 py-2.5 flex items-center justify-between text-left transition-colors cursor-pointer"
                      :class="
                        selectedTag === v.tag
                          ? 'border-amber-500/45 bg-amber-500/10'
                          : 'hover:border-slate-400/25'
                      "
                      @click="selectedTag = v.tag"
                    >
                      <div class="flex items-center gap-2">
                        <span class="font-mono-num text-sm font-medium text-slate-100">{{ v.tag }}</span>
                        <span
                          v-if="v.previous"
                          class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300"
                        >
                          上一版
                        </span>
                        <span
                          v-if="v.local"
                          class="text-[10px] px-1.5 py-0.5 rounded bg-slate-400/12 text-slate-300"
                        >
                          本地
                        </span>
                      </div>
                      <span class="font-mono-num text-xs text-slate-500">
                        {{ v.publishedAt ? formatDate(v.publishedAt) : '' }}
                      </span>
                    </button>
                  </div>
                  <button
                    v-if="versions?.nextPage"
                    type="button"
                    class="btn btn-ghost btn-sm text-xs w-full"
                    :disabled="checking === 'older'"
                    @click="loadOlderVersions"
                  >
                    {{ checking === 'older' ? '加载中…' : '加载更早版本' }}
                  </button>
                </div>

                <div v-if="selectedVersion" class="slot p-3.5 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="font-mono-num text-sm font-semibold text-amber-300">
                      {{ selectedVersion.tag }}
                    </span>
                    <span v-if="selectedVersion.publishedAt" class="font-mono-num text-xs text-slate-500">
                      {{ formatDateTime(selectedVersion.publishedAt) }}
                    </span>
                  </div>
                  <pre
                    v-if="selectedVersion.notes"
                    class="text-xs text-slate-300 whitespace-pre-wrap max-h-40 overflow-y-auto font-sans leading-relaxed"
                  >{{ selectedVersion.notes }}</pre>
                </div>

                <label
                  v-if="selectedVersion?.canRestoreData"
                  class="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none"
                >
                  <input v-model="restoreSnapshot" type="checkbox" class="accent-amber-500 w-4 h-4 rounded" />
                  <span>同时恢复部署前的数据快照</span>
                </label>

                <p v-if="deployDialogError" class="text-xs text-rose-400">{{ deployDialogError }}</p>

                <div class="pt-1 flex justify-end gap-2.5">
                  <button type="button" class="btn btn-secondary btn-sm" @click="deployDialogOpen = false">
                    取消
                  </button>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    :disabled="submittingDeploy || !selectedTag"
                    @click="submitDeployment"
                  >
                    {{ submittingDeploy ? '提交中…' : deployMode === 'update' ? '开始更新' : '开始回退' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Teleport>
      </section>

      <!-- 2. Backup & Cache -->
      <section v-else-if="activeTab === 'backup'" class="panel p-5 space-y-4">
        <h2 class="text-sm font-semibold text-slate-100">备份与缓存</h2>

        <input
          ref="backupFileInput"
          type="file"
          accept=".json,.txt,application/json,text/plain"
          class="hidden"
          @change="onBackupFileSelected"
        />

        <div class="divide-y divide-slate-400/10">
          <div class="py-3.5 first:pt-1 flex items-center justify-between gap-4">
            <div class="text-sm text-slate-200">导出数据备份</div>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              :disabled="backupLoading"
              @click="handleDownloadBackup"
            >
              <Loader2 v-if="backupLoading" class="w-3.5 h-3.5 animate-spin" />
              <Download v-else class="w-3.5 h-3.5" />
              <span>导出 JSON</span>
            </button>
          </div>

          <div class="py-3.5 flex items-center justify-between gap-4">
            <div class="text-sm text-slate-200">从本地文件恢复备份</div>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              :disabled="restoreLoading"
              @click="backupFileInput?.click()"
            >
              <Loader2 v-if="restoreLoading" class="w-3.5 h-3.5 animate-spin" />
              <Upload v-else class="w-3.5 h-3.5" />
              <span>选择文件</span>
            </button>
          </div>

          <div class="py-3.5 last:pb-1 flex items-center justify-between gap-4">
            <div class="text-sm text-slate-200">后端资源缓存</div>
            <button
              type="button"
              class="btn btn-amber-soft btn-sm"
              :disabled="clearingCache"
              @click="handleRefreshCache"
            >
              <Loader2 v-if="clearingCache" class="w-3.5 h-3.5 animate-spin" />
              <RotateCcw v-else class="w-3.5 h-3.5" />
              <span>清空缓存</span>
            </button>
          </div>
        </div>
      </section>

      <!-- 3. Request Settings -->
      <section v-else-if="activeTab === 'request'" class="panel p-5 space-y-5">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-sm font-semibold text-slate-100">请求参数</h2>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="savingSettings"
            @click="saveSettings"
          >
            <Loader2 v-if="savingSettings" class="w-3.5 h-3.5 animate-spin" />
            <Save v-else class="w-3.5 h-3.5" />
            <span>{{ savingSettings ? '保存中…' : '保存' }}</span>
          </button>
        </div>

        <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" @submit.prevent="saveSettings">
          <div class="space-y-1.5 sm:col-span-2">
            <label class="text-xs font-medium text-slate-400">分享基础域名</label>
            <input
              v-model.trim="settingsForm.shareBaseUrl"
              type="text"
              placeholder="留空默认使用当前站点地址"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">默认代理</label>
            <input
              v-model.trim="settingsForm.defaultProxy"
              type="text"
              placeholder="可选"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">请求超时 (ms)</label>
            <input
              v-model="settingsForm.defaultTimeout"
              type="number"
              min="1"
              placeholder="8000"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">默认 User-Agent</label>
            <input
              v-model.trim="settingsForm.defaultUserAgent"
              type="text"
              placeholder="可选"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">流量 User-Agent</label>
            <input
              v-model.trim="settingsForm.defaultFlowUserAgent"
              type="text"
              placeholder="可选"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">资源缓存 TTL (秒)</label>
            <input
              v-model="settingsForm.resourceCacheTtl"
              type="number"
              min="1"
              placeholder="默认"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">响应头缓存 TTL (秒)</label>
            <input
              v-model="settingsForm.headersCacheTtl"
              type="number"
              min="1"
              placeholder="默认"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">脚本缓存 TTL (秒)</label>
            <input
              v-model="settingsForm.scriptCacheTtl"
              type="number"
              min="1"
              placeholder="默认"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">缓存阈值 (KB)</label>
            <input
              v-model="settingsForm.cacheThreshold"
              type="number"
              min="1"
              placeholder="1024"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">并发请求数</label>
            <input
              v-model="settingsForm.backendRequestConcurrency"
              type="number"
              min="1"
              placeholder="默认"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">并发等待间隔 (ms)</label>
            <input
              v-model="settingsForm.backendRequestConcurrencyWaitTime"
              type="number"
              min="0"
              placeholder="默认"
              class="field-input font-mono-num text-xs"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">日志保留条数</label>
            <input
              v-model="settingsForm.logsMaxCount"
              type="number"
              min="0"
              placeholder="500"
              class="field-input font-mono-num text-xs"
            />
          </div>
        </form>
      </section>

      <!-- 4. Runtime Logs -->
      <section v-else-if="activeTab === 'logs'" class="panel p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex items-center gap-2.5">
            <h2 class="text-sm font-semibold text-slate-100">运行日志</h2>
            <span class="font-mono-num text-xs text-slate-500">
              {{ logs.length }} / {{ logsMaxCount }}
            </span>
          </div>

          <div class="flex items-center gap-2 w-full sm:w-auto">
            <div class="relative flex-1 sm:w-52">
              <Search class="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                v-model.trim="logKeyword"
                type="text"
                placeholder="过滤关键词…"
                class="field-input pl-8 py-1 text-xs"
                @keyup.enter="loadLogs"
              />
            </div>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              :disabled="logsLoading"
              @click="loadLogs"
            >
              <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': logsLoading }" />
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              :disabled="logs.length === 0"
              @click="copyAllLogs"
            >
              <Copy class="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              class="btn btn-danger-soft btn-sm"
              :disabled="logs.length === 0"
              @click="confirmClearLogsOpen = true"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div class="slot p-3 h-[520px] overflow-y-auto font-mono-num text-xs space-y-1.5">
          <div v-if="logsLoading && logs.length === 0" class="h-full flex items-center justify-center text-slate-500">
            加载中…
          </div>
          <div v-else-if="logs.length === 0" class="h-full flex items-center justify-center text-slate-500">
            暂无日志
          </div>
          <div
            v-for="entry in logs"
            :key="entry.id"
            class="flex items-start gap-2.5 py-1 border-b border-slate-400/6 last:border-b-0 leading-relaxed"
          >
            <span class="text-slate-500 shrink-0">{{ formatLogTime(entry.time) }}</span>
            <span
              class="px-1.5 py-0.2 rounded text-[10px] uppercase shrink-0"
              :class="logLevelClass(entry.level)"
            >
              {{ entry.level }}
            </span>
            <span class="text-slate-200 break-all whitespace-pre-wrap flex-1">{{ entry.message }}</span>
          </div>
        </div>
      </section>

      <!-- 5. Auth & Security -->
      <section v-else-if="activeTab === 'security'" class="panel p-5 space-y-4">
        <h2 class="text-sm font-semibold text-slate-100">登录安全</h2>

        <div class="divide-y divide-slate-400/10 text-sm">
          <div class="py-3 first:pt-1 flex items-center justify-between gap-4">
            <span class="text-slate-400">管理认证</span>
            <span
              class="text-xs px-2 py-0.5 rounded-md"
              :class="
                authState.enabled
                  ? 'bg-emerald-500/12 text-emerald-300'
                  : 'bg-slate-400/12 text-slate-400'
              "
            >
              {{ authState.enabled ? '已启用' : '未启用' }}
            </span>
          </div>

          <div v-if="authState.enabled" class="py-3 flex items-center justify-between gap-4">
            <span class="text-slate-400">会话到期</span>
            <span class="font-mono-num text-xs text-slate-200">
              {{ formatDateTime(authState.sessionExpiresAt) }}
            </span>
          </div>

          <div v-if="authState.enabled" class="pt-4 flex justify-end">
            <button
              type="button"
              class="btn btn-danger-soft btn-sm"
              :disabled="loggingOut"
              @click="handleLogout"
            >
              <LogOut class="w-3.5 h-3.5" />
              <span>{{ loggingOut ? '退出中…' : '退出登录' }}</span>
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- Confirm Restore Backup -->
    <ConfirmDialog
      :open="pendingRestore !== null"
      title="恢复数据备份"
      :message="pendingRestore ? `确定从「${pendingRestore.fileName}」覆盖当前数据？` : ''"
      confirm-text="覆盖恢复"
      danger
      :loading="restoreLoading"
      @cancel="pendingRestore = null"
      @confirm="confirmRestoreBackup"
    />

    <!-- Confirm Clear Logs -->
    <ConfirmDialog
      :open="confirmClearLogsOpen"
      title="清空运行日志"
      message="确定清空当前所有运行日志？"
      confirm-text="清空"
      danger
      :loading="clearingLogs"
      @cancel="confirmClearLogsOpen = false"
      @confirm="confirmClearLogs"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Database,
  Download,
  History,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sliders,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next';
import { api } from '@/api';
import type { DeploymentTask, LogEntry, VersionListResponse } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { ApiError, authState, logoutAdmin } from '@/utils/auth';
import { copyToClipboard, formatDate, formatDateTime } from '@/utils/format';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

type TabId = 'versions' | 'backup' | 'request' | 'logs' | 'security';

const tabs: { id: TabId; label: string; icon: any }[] = [
  { id: 'versions', label: '版本管理', icon: Package },
  { id: 'backup', label: '备份与缓存', icon: Database },
  { id: 'request', label: '请求参数', icon: Sliders },
  { id: 'logs', label: '运行日志', icon: Terminal },
  { id: 'security', label: '登录安全', icon: Shield },
];

const phaseNames: Record<string, string> = {
  queued: '等待开始',
  resolving: '检查目标版本',
  downloading: '下载发布包',
  verifying: '校验发布包',
  preparing: '准备新版本',
  stopping: '停止服务',
  snapshotting: '保存数据快照',
  switching: '切换版本',
  starting: '启动服务',
  checking: '检查服务状态',
  cleaning: '清理临时文件',
  'rolling-back': '正在恢复原版本',
  succeeded: '部署完成',
  failed: '部署失败',
  'recovery-required': '需要检查恢复状态',
};

const app = useAppStore();
const toast = useToastStore();

const activeTab = ref<TabId>('versions');
const frontendVersion = import.meta.env.PACKAGE_VERSION || '1.0.0';

// Versions & Deployment state
const versions = ref<VersionListResponse | null>(null);
const deployment = ref<DeploymentTask | null>(null);
const checking = ref('');
const versionMessage = ref('');
const reconnecting = ref(false);
const deployDialogOpen = ref(false);
const deployMode = ref<'update' | 'rollback'>('update');
const selectedTag = ref('');
const restoreSnapshot = ref(false);
const submittingDeploy = ref(false);
const deployDialogError = ref('');

let pollTimer: number | undefined;
let disposed = false;
let polling = false;

const isTerminalPhase = (phase: string) => phase === 'succeeded' || phase === 'failed';
const phaseLabel = computed(() => phaseNames[deployment.value?.phase || ''] || '查询状态');
const busy = computed(
  () => submittingDeploy.value || Boolean(deployment.value && !isTerminalPhase(deployment.value.phase)),
);
const currentVersion = computed(
  () =>
    versions.value?.current ||
    app.env.projectVersion ||
    import.meta.env.VITE_PROJECT_VERSION ||
    '开发版本',
);
const selectedVersion = computed(() =>
  versions.value?.versions.find((item) => item.tag === selectedTag.value),
);

function isOlderTag(tag: string, current: string): boolean {
  const a = tag.replace(/^v/, '').split('.').map(Number);
  const b = current.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  }
  return false;
}

const rollbackVersions = computed(() =>
  (versions.value?.versions || []).filter(
    (item) => versions.value?.current && isOlderTag(item.tag, versions.value.current),
  ),
);

// Backup & Cache state
const backupFileInput = ref<HTMLInputElement | null>(null);
const backupLoading = ref(false);
const restoreLoading = ref(false);
const clearingCache = ref(false);
const pendingRestore = ref<{ fileName: string; content: string } | null>(null);

// Request settings state
const savingSettings = ref(false);
const settingsForm = reactive({
  shareBaseUrl: '',
  defaultProxy: '',
  defaultUserAgent: '',
  defaultFlowUserAgent: '',
  defaultTimeout: '' as string | number,
  cacheThreshold: '' as string | number,
  resourceCacheTtl: '' as string | number,
  headersCacheTtl: '' as string | number,
  scriptCacheTtl: '' as string | number,
  backendRequestConcurrency: '' as string | number,
  backendRequestConcurrencyWaitTime: '' as string | number,
  logsMaxCount: '' as string | number,
});

// Logs state
const logs = ref<LogEntry[]>([]);
const logsMaxCount = ref(500);
const logsLoading = ref(false);
const logKeyword = ref('');
const confirmClearLogsOpen = ref(false);
const clearingLogs = ref(false);

// Security state
const loggingOut = ref(false);

function syncSettingsForm() {
  const s = app.settings || {};
  settingsForm.shareBaseUrl = s.shareBaseUrl || '';
  settingsForm.defaultProxy = s.defaultProxy || '';
  settingsForm.defaultUserAgent = s.defaultUserAgent || '';
  settingsForm.defaultFlowUserAgent = s.defaultFlowUserAgent || '';
  settingsForm.defaultTimeout = s.defaultTimeout ?? '';
  settingsForm.cacheThreshold = s.cacheThreshold ?? '';
  settingsForm.resourceCacheTtl = s.resourceCacheTtl ?? '';
  settingsForm.headersCacheTtl = s.headersCacheTtl ?? '';
  settingsForm.scriptCacheTtl = s.scriptCacheTtl ?? '';
  settingsForm.backendRequestConcurrency = s.backendRequestConcurrency ?? '';
  settingsForm.backendRequestConcurrencyWaitTime = s.backendRequestConcurrencyWaitTime ?? '';
  settingsForm.logsMaxCount = s.logsMaxCount ?? '';
}

watch(() => app.settings, syncSettingsForm, { immediate: true });

function switchTab(id: TabId) {
  activeTab.value = id;
  if (id === 'logs' && logs.value.length === 0) {
    void loadLogs();
  }
}

// Deployment actions
function rememberDeployment(task: DeploymentTask) {
  deployment.value = task;
  sessionStorage.setItem('sub-store-deployment', JSON.stringify({ id: task.id, tag: task.tag }));
}

async function loadVersions(page = 1) {
  const result = await api.getVersions(page);
  if (page > 1 && versions.value) {
    const combined = new Map(versions.value.versions.map((item) => [item.tag, item]));
    for (const item of result.versions) combined.set(item.tag, item);
    result.versions = [...combined.values()];
  }
  versions.value = result;
  if (result.activeDeployment) {
    rememberDeployment(result.activeDeployment);
    void pollDeployment();
  }
  return result;
}

async function openUpdate() {
  checking.value = 'update';
  versionMessage.value = '';
  deployDialogError.value = '';
  try {
    const result = await loadVersions(1);
    if (!result.enabled) {
      versionMessage.value = '当前环境未启用在线部署助手';
      return;
    }
    if (busy.value) return;
    if (!result.latest) {
      versionMessage.value = result.remoteError || '已是最新兼容版本';
      return;
    }
    deployMode.value = 'update';
    selectedTag.value = result.latest;
    restoreSnapshot.value = false;
    deployDialogOpen.value = true;
  } catch (e: any) {
    versionMessage.value = e?.message || '检查更新失败';
  } finally {
    checking.value = '';
  }
}

async function openRollback() {
  checking.value = 'rollback';
  versionMessage.value = '';
  deployDialogError.value = '';
  try {
    const result = await loadVersions(1);
    if (!result.enabled) {
      versionMessage.value = '当前环境未启用在线部署助手';
      return;
    }
    if (busy.value) return;
    if (!rollbackVersions.value.length && !result.nextPage) {
      versionMessage.value = result.remoteError || '暂无可回退的历史版本';
      return;
    }
    deployMode.value = 'rollback';
    selectedTag.value = rollbackVersions.value[0]?.tag || '';
    restoreSnapshot.value = false;
    deployDialogOpen.value = true;
  } catch (e: any) {
    versionMessage.value = e?.message || '获取历史版本失败';
  } finally {
    checking.value = '';
  }
}

async function loadOlderVersions() {
  if (!versions.value?.nextPage) return;
  checking.value = 'older';
  try {
    await loadVersions(versions.value.nextPage);
  } catch {
    deployDialogError.value = '加载更早版本失败';
  } finally {
    checking.value = '';
  }
}

async function submitDeployment() {
  if (busy.value || !selectedTag.value) return;
  submittingDeploy.value = true;
  deployDialogError.value = '';
  try {
    const task = await api.createDeployment(selectedTag.value, restoreSnapshot.value);
    rememberDeployment(task);
    deployDialogOpen.value = false;
    void pollDeployment();
  } catch (e: any) {
    if (e instanceof ApiError && e.deploymentId) {
      rememberDeployment({ id: e.deploymentId, tag: selectedTag.value, phase: 'queued' });
      deployDialogOpen.value = false;
      void pollDeployment();
    } else {
      deployDialogError.value = e?.message || '部署请求失败';
      try {
        await loadVersions(1);
        if (deployment.value) deployDialogOpen.value = false;
      } catch {
        // keep dialog error
      }
    }
  } finally {
    submittingDeploy.value = false;
  }
}

async function pollDeployment() {
  if (!deployment.value || polling || disposed) return;
  window.clearTimeout(pollTimer);
  polling = true;
  try {
    const task = await api.getDeployment(deployment.value.id);
    deployment.value = task;
    reconnecting.value = false;
    if (task.phase === 'succeeded') {
      const health = await api.getHealth();
      if (!health.ready || (task.current && health.projectVersion !== task.current)) {
        throw new Error('等待目标版本就绪');
      }
      sessionStorage.removeItem('sub-store-deployment');
      sessionStorage.setItem('sub-store-deployment-notice', `已切换到 ${task.current || task.tag}`);
      window.setTimeout(() => window.location.reload(), 300);
      return;
    }
    if (task.phase === 'failed') {
      sessionStorage.removeItem('sub-store-deployment');
      await loadVersions(1);
      return;
    }
  } catch {
    reconnecting.value = true;
  } finally {
    polling = false;
  }
  if (!disposed) {
    pollTimer = window.setTimeout(pollDeployment, 2000);
  }
}

// Backup & Cache actions
async function handleDownloadBackup() {
  backupLoading.value = true;
  try {
    const blob = await api.downloadBackup();
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `sub-store_backup_${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('备份已导出');
  } catch (e: any) {
    toast.error(e?.message || '导出失败');
  } finally {
    backupLoading.value = false;
  }
}

function onBackupFileSelected(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pendingRestore.value = {
      fileName: file.name,
      content: String(reader.result || ''),
    };
  };
  reader.readAsText(file);
}

async function confirmRestoreBackup() {
  if (!pendingRestore.value) return;
  restoreLoading.value = true;
  try {
    await api.restoreBackup(pendingRestore.value.content);
    pendingRestore.value = null;
    await app.fetchAll();
    toast.success('备份已恢复');
  } catch (e: any) {
    toast.error(e?.message || '恢复失败');
  } finally {
    restoreLoading.value = false;
  }
}

async function handleRefreshCache() {
  clearingCache.value = true;
  try {
    await api.refreshCache();
    toast.success('缓存已清空');
  } catch (e: any) {
    toast.error(e?.message || '清理失败');
  } finally {
    clearingCache.value = false;
  }
}

// Request settings actions
function optionalNum(val: string | number): number | '' {
  if (val === '' || val === null || val === undefined) return '';
  const n = Number(val);
  return Number.isFinite(n) ? n : '';
}

async function saveSettings() {
  savingSettings.value = true;
  try {
    await api.updateSettings({
      shareBaseUrl: settingsForm.shareBaseUrl,
      defaultProxy: settingsForm.defaultProxy,
      defaultUserAgent: settingsForm.defaultUserAgent,
      defaultFlowUserAgent: settingsForm.defaultFlowUserAgent,
      defaultTimeout: optionalNum(settingsForm.defaultTimeout) as any,
      cacheThreshold: optionalNum(settingsForm.cacheThreshold) as any,
      resourceCacheTtl: optionalNum(settingsForm.resourceCacheTtl) as any,
      headersCacheTtl: optionalNum(settingsForm.headersCacheTtl) as any,
      scriptCacheTtl: optionalNum(settingsForm.scriptCacheTtl) as any,
      backendRequestConcurrency: optionalNum(settingsForm.backendRequestConcurrency) as any,
      backendRequestConcurrencyWaitTime: optionalNum(
        settingsForm.backendRequestConcurrencyWaitTime,
      ) as any,
      logsMaxCount: optionalNum(settingsForm.logsMaxCount) as any,
    });
    await app.fetchSettings();
    toast.success('参数已保存');
  } catch (e: any) {
    toast.error(e?.message || '保存失败');
  } finally {
    savingSettings.value = false;
  }
}

// Logs actions
async function loadLogs() {
  logsLoading.value = true;
  try {
    const res = await api.getLogs({
      limit: 300,
      keyword: logKeyword.value || undefined,
      ignoreCase: true,
    });
    logs.value = Array.isArray(res?.logs) ? res.logs : [];
    logsMaxCount.value = res?.maxCount ?? 500;
  } catch (e: any) {
    toast.error(e?.message || '读取日志失败');
  } finally {
    logsLoading.value = false;
  }
}

async function copyAllLogs() {
  const text = logs.value
    .map((e) => `${formatDateTime(e.time)} [${e.level.toUpperCase()}] ${e.message}`)
    .join('\n');
  const ok = await copyToClipboard(text);
  if (ok) toast.success('已复制日志');
  else toast.error('复制失败');
}

async function confirmClearLogs() {
  clearingLogs.value = true;
  try {
    await api.clearLogs();
    logs.value = [];
    confirmClearLogsOpen.value = false;
    toast.success('日志已清空');
  } catch (e: any) {
    toast.error(e?.message || '清空失败');
  } finally {
    clearingLogs.value = false;
  }
}

function formatLogTime(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function logLevelClass(level: string): string {
  if (level === 'error') return 'bg-rose-500/15 text-rose-300';
  if (level === 'warn') return 'bg-amber-500/15 text-amber-300';
  if (level === 'info') return 'bg-sky-500/15 text-sky-300';
  return 'bg-slate-400/12 text-slate-400';
}

// Security actions
async function handleLogout() {
  loggingOut.value = true;
  try {
    await logoutAdmin();
  } catch {
    toast.error('退出失败');
  } finally {
    loggingOut.value = false;
  }
}

onMounted(async () => {
  const notice = sessionStorage.getItem('sub-store-deployment-notice');
  if (notice) {
    versionMessage.value = notice;
    sessionStorage.removeItem('sub-store-deployment-notice');
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem('sub-store-deployment') || 'null');
    if (saved?.id) {
      deployment.value = { ...saved, phase: 'queued' };
      void pollDeployment();
    }
  } catch {
    sessionStorage.removeItem('sub-store-deployment');
  }
  try {
    await loadVersions(1);
  } catch {
    // Version endpoint may be disabled in dev mode
  }
});

onBeforeUnmount(() => {
  disposed = true;
  window.clearTimeout(pollTimer);
});
</script>
