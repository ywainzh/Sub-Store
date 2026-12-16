<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      @click.self="$emit('close')"
    >
      <div class="panel w-full max-w-lg overflow-hidden shadow-2xl">
        <div class="px-5 h-14 border-b border-slate-400/12 flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-100">新建分享</h3>
          <button type="button" class="btn btn-ghost btn-icon" aria-label="关闭" @click="$emit('close')">
            <X class="w-4 h-4" />
          </button>
        </div>

        <form class="p-5 space-y-4" @submit.prevent="submit">
          <!-- Type -->
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">资源类型</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="t in typeOptions"
                :key="t.value"
                type="button"
                class="py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                :class="
                  form.type === t.value
                    ? 'bg-amber-500/14 border-amber-500/40 text-amber-300'
                    : 'bg-[#0B1120] border-slate-400/12 text-slate-400 hover:text-slate-200'
                "
                @click="selectType(t.value)"
              >
                {{ t.label }}
              </button>
            </div>
          </div>

          <!-- Source Name -->
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">目标资源</label>
            <select v-model="form.name" class="field-input" required>
              <option value="" disabled>请选择</option>
              <option v-for="item in sourceOptions" :key="item.name" :value="item.name">
                {{ item.label }}
              </option>
            </select>
          </div>

          <!-- Expiration mode -->
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">有效期</label>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="m in modeOptions"
                :key="m.value"
                type="button"
                class="py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                :class="
                  form.expirationType === m.value
                    ? 'bg-amber-500/14 border-amber-500/40 text-amber-300'
                    : 'bg-[#0B1120] border-slate-400/12 text-slate-400 hover:text-slate-200'
                "
                @click="form.expirationType = m.value"
              >
                {{ m.label }}
              </button>
            </div>
          </div>

          <!-- Duration input -->
          <div v-if="form.expirationType === 'duration'" class="grid grid-cols-2 gap-2.5">
            <input
              v-model.number="form.expiresValue"
              type="number"
              min="1"
              step="1"
              placeholder="时长"
              class="field-input font-mono-num"
              required
            />
            <select v-model="form.expiresUnit" class="field-input">
              <option v-for="(label, unit) in DURATION_UNIT_LABELS" :key="unit" :value="unit">
                {{ label }}
              </option>
            </select>
          </div>

          <!-- Datetime input -->
          <div v-else-if="form.expirationType === 'datetime'">
            <input
              v-model="form.datetimeLocal"
              type="datetime-local"
              class="field-input font-mono-num"
              required
            />
          </div>

          <!-- Count input -->
          <div v-else-if="form.expirationType === 'count'">
            <input
              v-model.number="form.count"
              type="number"
              min="1"
              step="1"
              placeholder="可用次数"
              class="field-input font-mono-num"
              required
            />
          </div>

          <!-- Display Name & Remark -->
          <div class="grid grid-cols-2 gap-2.5">
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">显示名称</label>
              <input v-model.trim="form.displayName" type="text" placeholder="可选" class="field-input" />
            </div>
            <div class="space-y-1.5">
              <label class="text-xs font-medium text-slate-400">备注</label>
              <input v-model.trim="form.remark" type="text" placeholder="可选" class="field-input" />
            </div>
          </div>

          <!-- Optional ConfigFile (only for sub / col) -->
          <div v-if="form.type !== 'file' && app.files.length > 0" class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">绑定配置模板</label>
            <select v-model="form.configFile" class="field-input">
              <option value="">不绑定</option>
              <option v-for="f in app.files" :key="f.name" :value="f.name">
                {{ displayNameOf(f) }}
              </option>
            </select>
          </div>

          <!-- Custom Token -->
          <div class="space-y-1.5">
            <label class="text-xs font-medium text-slate-400">自定义 Token</label>
            <input
              v-model.trim="form.customToken"
              type="text"
              placeholder="留空自动生成"
              class="field-input font-mono-num"
            />
          </div>

          <div class="pt-2 flex justify-end gap-2.5">
            <button type="button" class="btn btn-secondary btn-sm" @click="$emit('close')">取消</button>
            <button type="submit" class="btn btn-primary btn-sm" :disabled="submitting || !form.name">
              {{ submitting ? '创建中…' : '创建分享' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { X } from 'lucide-vue-next';
import { api } from '@/api';
import type { ShareExpirationUnit, ShareResourceType, ShareTokenItem } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import { displayNameOf } from '@/utils/format';
import { DURATION_UNIT_DAYS, DURATION_UNIT_LABELS } from '@/utils/share';

const props = defineProps<{
  open: boolean;
  presetType?: ShareResourceType;
  presetName?: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'created', share: ShareTokenItem): void;
}>();

const app = useAppStore();
const toast = useToastStore();
const submitting = ref(false);

const typeOptions: { value: ShareResourceType; label: string }[] = [
  { value: 'file', label: '文件' },
  { value: 'col', label: '组合订阅' },
  { value: 'sub', label: '单条订阅' },
];

const modeOptions = [
  { value: 'never', label: '永久' },
  { value: 'duration', label: '按时长' },
  { value: 'datetime', label: '指定日期' },
  { value: 'count', label: '按次数' },
] as const;

const form = reactive({
  type: 'file' as ShareResourceType,
  name: '',
  expirationType: 'never' as 'never' | 'duration' | 'datetime' | 'count',
  expiresValue: 30,
  expiresUnit: 'day' as ShareExpirationUnit,
  datetimeLocal: '',
  count: 5,
  displayName: '',
  remark: '',
  configFile: '',
  customToken: '',
});

const sourceOptions = computed(() => {
  if (form.type === 'file') {
    return app.files.map((f) => ({ name: f.name, label: displayNameOf(f) }));
  }
  if (form.type === 'col') {
    return app.collections.map((c) => ({ name: c.name, label: displayNameOf(c) }));
  }
  return app.subs.map((s) => ({ name: s.name, label: displayNameOf(s) }));
});

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return;
    form.type = props.presetType || (app.files.length ? 'file' : app.collections.length ? 'col' : 'sub');
    form.name = props.presetName || sourceOptions.value[0]?.name || '';
    form.expirationType = 'never';
    form.expiresValue = 30;
    form.expiresUnit = 'day';
    form.datetimeLocal = '';
    form.count = 5;
    form.displayName = '';
    form.remark = '';
    form.configFile = '';
    form.customToken = '';
  },
);

function selectType(type: ShareResourceType) {
  form.type = type;
  form.name = sourceOptions.value[0]?.name || '';
  if (type === 'file') form.configFile = '';
}

async function submit() {
  if (!form.name) return;
  submitting.value = true;
  try {
    const payload: Record<string, any> = {
      type: form.type,
      name: form.name,
    };
    if (form.displayName) payload.displayName = form.displayName;
    if (form.remark) payload.remark = form.remark;
    if (form.customToken) payload.token = form.customToken;
    if (form.type !== 'file' && form.configFile) payload.configFile = form.configFile;

    const options: Record<string, any> = {};
    if (form.expirationType === 'duration') {
      const days = Number(form.expiresValue) * DURATION_UNIT_DAYS[form.expiresUnit];
      options.mode = 'duration';
      options.expiresIn = `${days}d`;
      options.expiresValue = String(form.expiresValue);
      options.expiresUnit = form.expiresUnit;
    } else if (form.expirationType === 'datetime') {
      const ts = new Date(form.datetimeLocal).getTime();
      if (!Number.isFinite(ts) || ts <= Date.now()) {
        toast.error('请选择晚于当前的时间');
        return;
      }
      options.mode = 'datetime';
      options.exp = ts;
    } else if (form.expirationType === 'count') {
      options.mode = 'count';
      options.count = Number(form.count);
    }

    const res = await api.createShare(payload, options);
    await app.fetchShares();
    const created =
      app.shares.find(
        (s) => s.token === res.token && s.type === form.type && s.name === form.name,
      ) || ({ ...payload, token: res.token, createdAt: Date.now() } as ShareTokenItem);

    toast.success('分享已创建');
    emit('created', created);
    emit('close');
  } catch (e: any) {
    toast.error(e?.message || '创建失败');
  } finally {
    submitting.value = false;
  }
}
</script>
