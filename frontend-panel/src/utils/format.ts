export function formatBytes(bytes?: number | null): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[i]}`;
}

export function formatDateTime(ts?: number | string | null): string {
  if (!ts) return '—';
  const d = new Date(typeof ts === 'number' && ts < 1e12 ? ts * 1000 : ts);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDate(ts?: number | string | null): string {
  if (!ts) return '—';
  const d = new Date(typeof ts === 'number' && ts < 1e12 ? ts * 1000 : ts);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function displayNameOf(item?: { name?: string; displayName?: string; 'display-name'?: string } | null): string {
  if (!item) return '';
  return item.displayName || item['display-name'] || item.name || '';
}

export function byteLength(text?: string | null): number {
  if (!text) return 0;
  return new TextEncoder().encode(text).length;
}

export function detectFileBadge(file: { name?: string; type?: string }): { label: string; lang: 'yaml' | 'json' | 'js' | 'text' } {
  if (file.type === 'mihomoConfig') return { label: 'MIHOMO', lang: 'yaml' };
  const lower = (file.name || '').toLowerCase();
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return { label: 'YAML', lang: 'yaml' };
  if (lower.endsWith('.json') || lower.endsWith('.json5')) return { label: 'JSON', lang: 'json' };
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return { label: 'JS', lang: 'js' };
  if (lower.endsWith('.conf')) return { label: 'CONF', lang: 'text' };
  if (lower.endsWith('.list')) return { label: 'LIST', lang: 'text' };
  return { label: 'FILE', lang: 'text' };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function statusReasonLabel(reason?: string | null): string {
  switch (reason) {
    case 'manual':
      return '已停用';
    case 'expired':
      return '已到期';
    case 'exhausted':
      return '流量用尽';
    case 'empty':
      return '无可用源';
    default:
      return '不可用';
  }
}
