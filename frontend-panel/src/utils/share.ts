import type { ShareExpirationUnit, ShareResourceType, ShareTokenItem } from '@/types';
import { formatDate } from './format';

export const DURATION_UNIT_DAYS: Record<ShareExpirationUnit, number> = {
  day: 1,
  month: 30,
  season: 90,
  year: 365,
};

export const DURATION_UNIT_LABELS: Record<ShareExpirationUnit, string> = {
  day: '天',
  month: '月 (30天)',
  season: '季 (90天)',
  year: '年 (365天)',
};

export const CLIENT_TARGETS = [
  { id: '', label: '默认链接' },
  { id: 'ClashMeta', label: 'Mihomo' },
  { id: 'Shadowrocket', label: 'Shadowrocket' },
  { id: 'V2Ray', label: 'V2Ray / URI' },
  { id: 'Surge', label: 'Surge' },
  { id: 'sing-box', label: 'sing-box' },
  { id: 'Loon', label: 'Loon' },
  { id: 'QX', label: 'Quantumult X' },
] as const;

export function isShareActive(share: ShareTokenItem, now = Date.now()): boolean {
  if (share.mode === 'count') {
    const count = Number(share.count);
    const used = Number(share.usedCount ?? 0);
    return Number.isFinite(count) && count > 0 && used < count;
  }
  if (share.exp != null) {
    const exp = Number(share.exp);
    return Number.isFinite(exp) && exp > now;
  }
  return true;
}

export function shareValidityText(share: ShareTokenItem, now = Date.now()): { text: string; active: boolean } {
  const active = isShareActive(share, now);
  if (share.mode === 'count') {
    const used = Number(share.usedCount ?? 0);
    const total = Number(share.count ?? 0);
    return { text: active ? `已用 ${used}/${total} 次` : `已耗尽 (${used}/${total})`, active };
  }
  if (share.exp != null) {
    const exp = Number(share.exp);
    if (!active) return { text: `已过期 · ${formatDate(exp)}`, active: false };
    const diffMs = exp - now;
    const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    if (days >= 3650) return { text: '长期有效', active: true };
    if (days >= 365) return { text: `剩余 ${Math.floor(days / 365)} 年`, active: true };
    if (days > 1) return { text: `剩余 ${days} 天`, active: true };
    const hours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
    return { text: `剩余 ${hours} 小时`, active: true };
  }
  return { text: '永久有效', active: true };
}

export function buildShareUrl(
  share: Pick<ShareTokenItem, 'type' | 'name' | 'token'>,
  options: { shareBaseUrl?: string; target?: string } = {},
): string {
  const base = (options.shareBaseUrl || window.location.origin).replace(/\/+$/, '');
  const qs = new URLSearchParams({ token: share.token });
  if (options.target && share.type !== 'file') {
    qs.set('target', options.target);
  }
  return `${base}/share/${share.type}/${encodeURIComponent(share.name)}?${qs.toString()}`;
}

export function shareTypeLabel(type: ShareResourceType): string {
  if (type === 'file') return '文件';
  if (type === 'col') return '组合订阅';
  return '单条订阅';
}
