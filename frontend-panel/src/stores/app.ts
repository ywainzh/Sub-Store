import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/api';
import type {
  Collection,
  CollectionStatus,
  EnvInfo,
  SettingsData,
  ShareTokenItem,
  SubFlowInfo,
  Subscription,
  SubscriptionStatus,
  SubStoreFile,
} from '@/types';

export const useAppStore = defineStore('app', () => {
  const subs = ref<Subscription[]>([]);
  const collections = ref<Collection[]>([]);
  const files = ref<SubStoreFile[]>([]);
  const shares = ref<ShareTokenItem[]>([]);
  const settings = ref<SettingsData>({});
  const env = ref<EnvInfo>({});

  const subStatuses = ref<Record<string, SubscriptionStatus>>({});
  const colStatuses = ref<Record<string, CollectionStatus>>({});
  const flows = ref<Record<string, SubFlowInfo | null>>({});

  const loading = ref(false);
  const refreshing = ref(false);
  const initialized = ref(false);
  const loadError = ref('');

  let flowAbort: AbortController | null = null;
  let flowsFetchedAt = 0;
  let fetchAllInFlight: Promise<void> | null = null;

  function pruneFlows(validSubs: Subscription[]) {
    const names = new Set(validSubs.map((s) => s.name));
    const current = flows.value;
    let changed = false;
    const next: Record<string, SubFlowInfo | null> = {};
    for (const key of Object.keys(current)) {
      if (names.has(key)) {
        next[key] = current[key];
      } else {
        changed = true;
      }
    }
    if (changed) {
      flows.value = next;
    }
  }

  async function fetchAll(options: { throwOnError?: boolean; refresh?: boolean } = {}) {
    if (fetchAllInFlight) {
      await fetchAllInFlight;
      if (options.throwOnError && loadError.value) {
        throw new Error(loadError.value);
      }
      return;
    }

    const isRefresh = Boolean(options.refresh || initialized.value);
    const task = (async () => {
      loading.value = true;
      if (isRefresh) refreshing.value = true;
      try {
        const [subsRes, colsRes, filesRes, sharesRes, settingsRes, envRes, statusRes] =
          await Promise.allSettled([
            api.getSubs(),
            api.getCollections(),
            api.getWholeFiles(),
            api.getShares(),
            api.getSettings(),
            api.getEnv(),
            api.getStatuses(),
          ]);

        if (subsRes.status === 'fulfilled' && Array.isArray(subsRes.value)) {
          subs.value = subsRes.value;
          pruneFlows(subsRes.value);
        }
        if (colsRes.status === 'fulfilled' && Array.isArray(colsRes.value)) {
          collections.value = colsRes.value;
        }
        if (filesRes.status === 'fulfilled' && Array.isArray(filesRes.value)) {
          files.value = filesRes.value;
        }
        if (sharesRes.status === 'fulfilled' && Array.isArray(sharesRes.value)) {
          shares.value = sharesRes.value;
        }
        if (settingsRes.status === 'fulfilled' && settingsRes.value) {
          settings.value = settingsRes.value;
        }
        if (envRes.status === 'fulfilled' && envRes.value) {
          env.value = envRes.value;
        }
        if (statusRes.status === 'fulfilled' && statusRes.value) {
          applyStatuses(statusRes.value);
        }

        const coreResults = [subsRes, colsRes, filesRes, sharesRes, statusRes];
        const firstRejected = coreResults.find((r): r is PromiseRejectedResult => r.status === 'rejected');
        const anyCoreFulfilled = coreResults.some((r) => r.status === 'fulfilled');

        if (firstRejected) {
          const msg = (firstRejected.reason as any)?.message || '加载页面数据失败';
          loadError.value = msg;
        } else {
          loadError.value = '';
        }

        if (anyCoreFulfilled) {
          initialized.value = true;
        }
      } finally {
        loading.value = false;
        refreshing.value = false;
      }
    })();

    fetchAllInFlight = task;
    try {
      await task;
    } finally {
      if (fetchAllInFlight === task) fetchAllInFlight = null;
    }

    if (options.throwOnError && loadError.value) {
      throw new Error(loadError.value);
    }
  }

  async function refreshAll(options: { includeFlows?: boolean } = {}) {
    await fetchAll({ throwOnError: true, refresh: true });
    if (options.includeFlows) {
      void fetchFlows(true);
    }
  }

  function applyStatuses(data: { subscriptions?: SubscriptionStatus[]; collections?: CollectionStatus[] }) {
    const nextSubs: Record<string, SubscriptionStatus> = {};
    for (const s of data.subscriptions || []) {
      nextSubs[s.name] = s;
    }
    subStatuses.value = nextSubs;

    const nextCols: Record<string, CollectionStatus> = {};
    for (const c of data.collections || []) {
      nextCols[c.name] = c;
    }
    colStatuses.value = nextCols;
  }

  async function fetchStatuses() {
    const res = await api.getStatuses();
    applyStatuses(res);
  }

  async function fetchSubsAndCollections() {
    const [s, c, st] = await Promise.all([api.getSubs(), api.getCollections(), api.getStatuses()]);
    subs.value = Array.isArray(s) ? s : [];
    pruneFlows(subs.value);
    collections.value = Array.isArray(c) ? c : [];
    applyStatuses(st);
  }

  async function fetchFiles() {
    const res = await api.getWholeFiles();
    files.value = Array.isArray(res) ? res : [];
  }

  async function fetchShares() {
    const res = await api.getShares();
    shares.value = Array.isArray(res) ? res : [];
  }

  async function fetchSettings() {
    const res = await api.getSettings();
    settings.value = res || {};
  }

  async function fetchFlows(force = false) {
    if (!force && flowsFetchedAt > 0 && Date.now() - flowsFetchedAt < 60_000) {
      return;
    }
    if (force) {
      flowsFetchedAt = 0;
    }
    cancelFlows();
    flowAbort = new AbortController();
    const signal = flowAbort.signal;

    const targets = subs.value.filter(
      (s) => !s.noFlow && (s.source !== 'local' || Boolean(s.subUserinfo) || Boolean(s.mergeSources)),
    );

    const queue = [...targets];
    const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
      while (queue.length && !signal.aborted) {
        const sub = queue.shift();
        if (!sub) break;
        try {
          const info = await api.getSubFlow(sub.name, signal);
          if (!signal.aborted) {
            flows.value = { ...flows.value, [sub.name]: info };
          }
        } catch {
          if (!signal.aborted && flows.value[sub.name] === undefined) {
            flows.value = { ...flows.value, [sub.name]: null };
          }
        }
      }
    });

    await Promise.allSettled(workers);
    if (!signal.aborted) {
      flowsFetchedAt = Date.now();
    }
  }

  function cancelFlows() {
    if (flowAbort) {
      flowAbort.abort();
      flowAbort = null;
    }
  }

  return {
    subs,
    collections,
    files,
    shares,
    settings,
    env,
    subStatuses,
    colStatuses,
    flows,
    loading,
    refreshing,
    initialized,
    loadError,
    fetchAll,
    refreshAll,
    fetchStatuses,
    fetchSubsAndCollections,
    fetchFiles,
    fetchShares,
    fetchSettings,
    fetchFlows,
    cancelFlows,
  };
});
