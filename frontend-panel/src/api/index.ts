import { apiRequest } from '@/utils/auth';
import type {
  Collection,
  CollectionStatus,
  DeploymentTask,
  EnvInfo,
  LogEntry,
  ProxyNode,
  SettingsData,
  ShareTokenItem,
  SubFlowInfo,
  Subscription,
  SubscriptionStatus,
  SubStoreFile,
  VersionListResponse,
} from '@/types';

export const api = {
  // Env & Misc
  getEnv: () => apiRequest<EnvInfo>('/api/utils/env'),
  getHealth: () =>
    apiRequest<{ ready: boolean; projectVersion?: string; commit?: string | null; authEnabled?: boolean }>(
      '/api/health',
      { skipAuthCheck: true },
    ),
  refreshCache: () => apiRequest('/api/utils/refresh'),
  downloadBackup: () => apiRequest<Blob>('/api/storage', { responseType: 'blob' }),
  restoreBackup: (content: string) =>
    apiRequest('/api/storage', { method: 'POST', body: { content } }),

  // Subscriptions
  getSubs: () => apiRequest<Subscription[]>('/api/subs'),
  getSub: (name: string) => apiRequest<Subscription>(`/api/sub/${encodeURIComponent(name)}`),
  createSub: (data: Partial<Subscription>) =>
    apiRequest<Subscription>('/api/subs', { method: 'POST', body: data }),
  updateSub: (name: string, data: Partial<Subscription>) =>
    apiRequest<Subscription>(`/api/sub/${encodeURIComponent(name)}`, { method: 'PATCH', body: data }),
  deleteSub: (name: string) =>
    apiRequest(`/api/sub/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  getStatuses: () =>
    apiRequest<{ subscriptions: SubscriptionStatus[]; collections: CollectionStatus[] }>('/api/subs/status'),
  checkSub: (name: string) =>
    apiRequest<SubscriptionStatus>(`/api/sub/${encodeURIComponent(name)}/check`, { method: 'POST', timeout: 60000 }),
  getSubFlow: (name: string, signal?: AbortSignal) =>
    apiRequest<SubFlowInfo>(`/api/sub/flow/${encodeURIComponent(name)}`, { signal, timeout: 25000 }),

  // Collections
  getCollections: () => apiRequest<Collection[]>('/api/collections'),
  getCollection: (name: string) => apiRequest<Collection>(`/api/collection/${encodeURIComponent(name)}`),
  createCollection: (data: Partial<Collection>) =>
    apiRequest<Collection>('/api/collections', { method: 'POST', body: data }),
  updateCollection: (name: string, data: Partial<Collection>) =>
    apiRequest<Collection>(`/api/collection/${encodeURIComponent(name)}`, { method: 'PATCH', body: data }),
  deleteCollection: (name: string) =>
    apiRequest(`/api/collection/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  // Previews
  previewSub: (data: Partial<Subscription>) =>
    apiRequest<{ original: ProxyNode[]; processed: ProxyNode[] }>('/api/preview/sub', {
      method: 'POST',
      body: data,
      timeout: 60000,
    }),
  previewCollection: (data: Partial<Collection>) =>
    apiRequest<{ original: ProxyNode[]; processed: ProxyNode[] }>('/api/preview/collection', {
      method: 'POST',
      body: data,
      timeout: 60000,
    }),
  previewFile: (data: Partial<SubStoreFile>) =>
    apiRequest<{ original: string; processed: string }>('/api/preview/file', {
      method: 'POST',
      body: data,
      timeout: 60000,
    }),

  // Files
  getWholeFiles: () => apiRequest<SubStoreFile[]>('/api/wholeFiles'),
  getWholeFile: (name: string) => apiRequest<SubStoreFile>(`/api/wholeFile/${encodeURIComponent(name)}`),
  createFile: (data: Partial<SubStoreFile>) =>
    apiRequest<SubStoreFile>('/api/files', { method: 'POST', body: data }),
  updateFile: (name: string, data: Partial<SubStoreFile>) =>
    apiRequest<SubStoreFile>(`/api/file/${encodeURIComponent(name)}`, { method: 'PATCH', body: data }),
  deleteFile: (name: string) =>
    apiRequest(`/api/file/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  // Shares
  getShares: (params?: { type?: string; name?: string }) =>
    apiRequest<ShareTokenItem[]>('/api/tokens', { params }),
  createShare: (payload: Record<string, any>, options?: Record<string, any>) =>
    apiRequest<{ token: string }>('/api/token', { method: 'POST', body: { payload, options } }),
  deleteShare: (token: string, type: string, name: string) =>
    apiRequest(`/api/token/${encodeURIComponent(token)}`, {
      method: 'DELETE',
      params: { type, name },
    }),

  // Settings
  getSettings: () => apiRequest<SettingsData>('/api/settings'),
  updateSettings: (data: Partial<SettingsData>) =>
    apiRequest<SettingsData>('/api/settings', { method: 'PATCH', body: data }),

  // Logs
  getLogs: (params?: { limit?: number; keyword?: string; ignoreCase?: boolean }) =>
    apiRequest<{ logs: LogEntry[]; total: number; maxCount: number }>('/api/logs', { params }),
  clearLogs: () => apiRequest('/api/logs', { method: 'DELETE' }),

  // Online Deployment
  getVersions: (page = 1) =>
    apiRequest<VersionListResponse>('/api/system/versions', { params: { page } }),
  createDeployment: (tag: string, restoreData = false) =>
    apiRequest<DeploymentTask>('/api/system/deployments', {
      method: 'POST',
      body: { tag, restoreData },
    }),
  getDeployment: (id: string) =>
    apiRequest<DeploymentTask>(`/api/system/deployments/${encodeURIComponent(id)}`),
};
