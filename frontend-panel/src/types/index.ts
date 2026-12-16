export interface ProcessItem {
  id?: string;
  type: string;
  args?: any;
  disabled?: boolean;
  customName?: string;
  [key: string]: any;
}

export interface Subscription {
  name: string;
  displayName?: string;
  'display-name'?: string;
  remark?: string;
  source?: 'remote' | 'local';
  url?: string;
  content?: string;
  ua?: string;
  proxy?: string;
  mergeSources?: '' | 'localFirst' | 'remoteFirst';
  noFlow?: boolean;
  subUserinfo?: string;
  enabled?: boolean;
  autoManage?: boolean;
  ignoreFailedRemoteSub?: boolean | 'quiet' | 'enabled' | 'disabled';
  tag?: string[];
  icon?: string;
  process?: ProcessItem[];
  [key: string]: any;
}

export interface Collection {
  name: string;
  displayName?: string;
  'display-name'?: string;
  remark?: string;
  subscriptions: string[];
  subscriptionTags?: string[];
  enabled?: boolean;
  ignoreFailedRemoteSub?: boolean | 'quiet' | 'enabled' | 'disabled';
  tag?: string[];
  icon?: string;
  process?: ProcessItem[];
  [key: string]: any;
}

export interface SubFlowInfo {
  total?: number;
  usage?: {
    upload?: number;
    download?: number;
  };
  expires?: number;
  remainingDays?: number;
  showRemaining?: boolean;
  planName?: string;
  appUrl?: string;
  name?: string;
}

export interface SubscriptionSourceStatus {
  index: number;
  active: boolean;
  reason: string | null;
  checkedAt: number | null;
  checkState: string;
  flow?: {
    total?: number;
    usage?: { upload?: number; download?: number };
    expires?: number;
  } | null;
}

export interface SubscriptionStatus {
  name: string;
  enabled: boolean;
  autoManage?: boolean;
  active: boolean;
  reason: string | null;
  partial: boolean;
  availableSources: number;
  sourceCount: number;
  sources?: SubscriptionSourceStatus[];
  checkedAt: number | null;
}

export interface CollectionStatus {
  name: string;
  enabled: boolean;
  active: boolean;
  reason: string | null;
  partial: boolean;
  availableSources: number;
  sourceCount: number;
  firstAvailable?: string | null;
  checkedAt: number | null;
}

export interface SubStoreFile {
  name: string;
  displayName?: string;
  'display-name'?: string;
  remark?: string;
  type?: 'mihomoConfig' | 'file' | string;
  sourceType?: 'local' | 'remote' | 'none' | string;
  source?: 'local' | 'remote' | string;
  sourceName?: string;
  url?: string;
  content?: string;
  ua?: string;
  proxy?: string;
  download?: boolean;
  ignoreFailedRemoteFile?: boolean;
  tag?: string[];
  icon?: string;
  process?: ProcessItem[];
  [key: string]: any;
}

export type ShareResourceType = 'sub' | 'col' | 'file';
export type ShareExpirationMode = 'duration' | 'datetime' | 'count';
export type ShareExpirationUnit = 'day' | 'month' | 'season' | 'year';

export interface ShareTokenItem {
  token: string;
  type: ShareResourceType;
  name: string;
  displayName?: string;
  remark?: string;
  createdAt?: number;
  mode?: ShareExpirationMode;
  exp?: number;
  expiresIn?: string;
  expiresValue?: string | number;
  expiresUnit?: ShareExpirationUnit;
  count?: number;
  usedCount?: number;
  configFile?: string;
  tag?: string[];
  [key: string]: any;
}

export interface SettingsData {
  defaultProxy?: string;
  defaultUserAgent?: string;
  defaultFlowUserAgent?: string;
  defaultTimeout?: number;
  cacheThreshold?: number;
  resourceCacheTtl?: number;
  headersCacheTtl?: number;
  scriptCacheTtl?: number;
  logsMaxCount?: number;
  backendRequestConcurrency?: number;
  backendRequestConcurrencyWaitTime?: number;
  shareBaseUrl?: string;
  [key: string]: any;
}

export interface EnvInfo {
  backend?: string;
  version?: string;
  projectVersion?: string;
  feature?: {
    share?: boolean;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface LogEntry {
  id: string;
  time: number;
  level: 'log' | 'info' | 'warn' | 'error' | 'debug' | string;
  message: string;
}

export interface ReleaseVersion {
  tag: string;
  notes: string;
  publishedAt?: string | null;
  local: boolean;
  previous?: boolean;
  compatible: boolean;
  canRestoreData: boolean;
  versions?: { backend?: string; frontend?: string };
}

export interface DeploymentTask {
  id: string;
  tag: string;
  phase: string;
  restoreData?: boolean;
  current?: string;
  restored?: boolean;
}

export interface VersionListResponse {
  enabled: boolean;
  current: string | null;
  previous: string | null;
  latest: string | null;
  versions: ReleaseVersion[];
  snapshot?: { tag: string; createdAt?: string; dataSchema?: string } | null;
  page?: number;
  nextPage?: number | null;
  remoteError?: string | null;
  activeDeployment?: DeploymentTask | null;
}

export interface ProxyNode {
  id?: number;
  name: string;
  type: string;
  server?: string;
  port?: number | string;
  _subName?: string;
  _subDisplayName?: string;
  [key: string]: any;
}
