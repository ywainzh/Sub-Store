import { reactive } from 'vue';

export const authState = reactive({
  checked: false,
  enabled: true,
  authenticated: false,
  csrfToken: '',
  sessionExpiresAt: null as number | null,
  error: '',
});

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code = '',
    public details?: string,
    public deploymentId?: string,
  ) {
    super(message);
  }
}

export function getApiBase(): string {
  const configured = import.meta.env.VITE_API_URL || '';
  if (!configured || configured === '/') return '';
  return configured.replace(/\/+$/, '');
}

export function redirectToLogin() {
  authState.authenticated = false;
  authState.csrfToken = '';
  if (window.location.pathname !== '/login') {
    const redirect = window.location.pathname + window.location.search;
    window.location.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
  }
}

let inFlight: Promise<boolean> | null = null;

export async function ensureAuth(force = false): Promise<boolean> {
  if (!force && authState.checked) return authState.authenticated;
  if (inFlight) return inFlight;

  const task = (async () => {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/status`, {
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 404) {
        Object.assign(authState, {
          checked: true,
          enabled: false,
          authenticated: true,
          csrfToken: '',
          sessionExpiresAt: null,
          error: '',
        });
        return true;
      }
      const body = await res.json();
      if (!res.ok || body.status !== 'success') {
        throw new Error(body?.error?.message || '认证服务不可用');
      }
      Object.assign(authState, {
        checked: true,
        enabled: Boolean(body.data?.enabled),
        authenticated: Boolean(body.data?.authenticated),
        csrfToken: body.data?.csrfToken || '',
        sessionExpiresAt: body.data?.sessionExpiresAt || null,
        error: '',
      });
      return authState.authenticated;
    } catch {
      Object.assign(authState, {
        checked: false,
        authenticated: false,
        csrfToken: '',
        error: '无法连接后端服务',
      });
      return false;
    }
  })();

  inFlight = task;
  try {
    return await task;
  } finally {
    if (inFlight === task) inFlight = null;
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    params?: Record<string, string | number | boolean | undefined | null>;
    responseType?: 'json' | 'blob' | 'text';
    timeout?: number;
    skipAuthCheck?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    params,
    responseType = 'json',
    timeout = 30000,
    skipAuthCheck = false,
    signal,
  } = options;

  if (!skipAuthCheck && endpoint !== '/api/auth/login') {
    if (!(await ensureAuth())) {
      if (authState.checked) redirectToLogin();
      throw new ApiError(authState.error || '请先登录', authState.checked ? 401 : 0);
    }
  }

  let url = `${getApiBase()}${endpoint}`;
  if (params) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    }
    const str = qs.toString();
    if (str) url += (url.includes('?') ? '&' : '?') + str;
  }

  const headers = new Headers();
  if (responseType === 'json') headers.set('Accept', 'application/json');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (authState.csrfToken) headers.set('X-CSRF-Token', authState.csrfToken);

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: 'include',
    cache: 'no-store',
    signal: signal || AbortSignal.timeout(timeout),
  });

  if (res.status === 401 && endpoint !== '/api/auth/login') {
    redirectToLogin();
    throw new ApiError('请先登录', 401, 'UNAUTHORIZED');
  }

  if (responseType === 'blob') {
    if (!res.ok) throw new ApiError(`请求失败 (${res.status})`, res.status);
    return (await res.blob()) as T;
  }

  if (responseType === 'text') {
    const text = await res.text();
    if (!res.ok) throw new ApiError(text || `请求失败 (${res.status})`, res.status);
    return text as T;
  }

  let json: any;
  try {
    json = await res.json();
  } catch {
    throw new ApiError('服务器正在重启或响应异常', res.status);
  }

  if (!res.ok || json?.status === 'failed') {
    throw new ApiError(
      json?.error?.message || `请求失败 (${res.status})`,
      res.status,
      json?.error?.code || '',
      json?.error?.details,
      json?.error?.deploymentId,
    );
  }

  return (json?.data !== undefined ? json.data : json) as T;
}

export async function loginAdmin(password: string) {
  await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { username: 'admin', password },
    skipAuthCheck: true,
  });
  if (!(await ensureAuth(true))) {
    throw new ApiError('未能保持登录状态，请检查浏览器 Cookie 设置');
  }
}

export async function logoutAdmin() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST', body: {} });
  } finally {
    authState.checked = false;
    redirectToLogin();
  }
}
