import { reactive } from 'vue';

export type ThemePresetId =
  | 'amber-obsidian'
  | 'aurora-cyan'
  | 'deep-nebula'
  | 'minimal-dark';

export interface ThemePresetMeta {
  id: ThemePresetId;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  previewBg: string;
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'amber-obsidian',
    name: '琥珀深海',
    subtitle: '深海青蓝与暖琥珀金微光，沉稳高质感',
    swatches: ['#0EA5E9', '#F59E0B', '#10B981'],
    previewBg:
      'radial-gradient(circle at 18% 22%, rgba(14,165,233,0.42), transparent 55%), radial-gradient(circle at 84% 24%, rgba(245,158,11,0.34), transparent 52%), radial-gradient(circle at 30% 88%, rgba(16,185,129,0.28), transparent 55%), linear-gradient(160deg, #091120 0%, #050912 100%)',
  },
  {
    id: 'aurora-cyan',
    name: '极光冰蓝',
    subtitle: '天青、靛蓝与薄荷极光，清爽通透',
    swatches: ['#38BDF8', '#6366F1', '#2DD4BF'],
    previewBg:
      'radial-gradient(circle at 16% 20%, rgba(56,189,248,0.44), transparent 56%), radial-gradient(circle at 82% 26%, rgba(99,102,241,0.38), transparent 54%), radial-gradient(circle at 42% 88%, rgba(45,212,191,0.30), transparent 55%), linear-gradient(160deg, #081222 0%, #050A14 100%)',
  },
  {
    id: 'deep-nebula',
    name: '星云暗紫',
    subtitle: '午夜靛紫与柔玫瑰星云，氛围层次更丰富',
    swatches: ['#818CF8', '#EC4899', '#0284C7'],
    previewBg:
      'radial-gradient(circle at 20% 24%, rgba(129,140,248,0.42), transparent 56%), radial-gradient(circle at 82% 22%, rgba(236,72,153,0.30), transparent 52%), radial-gradient(circle at 32% 88%, rgba(2,132,199,0.32), transparent 55%), linear-gradient(160deg, #0B0E21 0%, #060812 100%)',
  },
  {
    id: 'minimal-dark',
    name: '极简深色',
    subtitle: '纯净无光晕暗黑底色，专注低干扰阅读',
    swatches: ['#1E293B', '#334155', '#F59E0B'],
    previewBg: 'linear-gradient(160deg, #0C1322 0%, #070B14 100%)',
  },
];

interface AppearanceState {
  theme: ThemePresetId;
  texture: boolean;
  motion: boolean;
}

const STORAGE_KEY = 'sub-store-panel-appearance';

const VALID_THEMES = new Set<string>(THEME_PRESETS.map((t) => t.id));

function readSaved(): AppearanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: VALID_THEMES.has(parsed?.theme) ? parsed.theme : 'amber-obsidian',
        texture: typeof parsed?.texture === 'boolean' ? parsed.texture : true,
        motion: typeof parsed?.motion === 'boolean' ? parsed.motion : true,
      };
    }
  } catch {
    // 忽略本地存储读取异常
  }
  return {
    theme: 'amber-obsidian',
    texture: true,
    motion: true,
  };
}

export const appearanceState = reactive<AppearanceState>(readSaved());

function persistAndApply() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: appearanceState.theme,
        texture: appearanceState.texture,
        motion: appearanceState.motion,
      }),
    );
  } catch {
    // 忽略本地存储写入异常
  }
  applyAppearanceToDocument();
}

export function applyAppearanceToDocument() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-bg-theme', appearanceState.theme);
  root.setAttribute('data-bg-texture', appearanceState.texture ? 'on' : 'off');
  root.setAttribute('data-bg-motion', appearanceState.motion ? 'on' : 'off');
}

export function initAppearance() {
  applyAppearanceToDocument();
}

export function setThemePreset(theme: ThemePresetId) {
  if (!VALID_THEMES.has(theme)) return;
  appearanceState.theme = theme;
  persistAndApply();
}

export function cycleThemePreset(): ThemePresetMeta {
  const idx = THEME_PRESETS.findIndex((t) => t.id === appearanceState.theme);
  const next = THEME_PRESETS[(idx + 1) % THEME_PRESETS.length];
  setThemePreset(next.id);
  return next;
}

export function setBackgroundTexture(enabled: boolean) {
  appearanceState.texture = enabled;
  persistAndApply();
}

export function setBackgroundMotion(enabled: boolean) {
  appearanceState.motion = enabled;
  persistAndApply();
}

export function getCurrentThemeMeta(): ThemePresetMeta {
  return THEME_PRESETS.find((t) => t.id === appearanceState.theme) || THEME_PRESETS[0];
}
