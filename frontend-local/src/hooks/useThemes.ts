import { useSettingsStore } from '@/store/settings';
import { useEventListener } from '@vueuse/core';
import { storeToRefs } from 'pinia';
import { ref, watchEffect } from 'vue';

const mql = window.matchMedia('(prefers-color-scheme: dark)');

// 通用结构变量
const commonVariables = {
  'safe-area-side': '16px',
  'item-card-radios': '14px',
};

// 兼容旧版自定义主题的语义兜底变量
const lightSemanticDefaults = {
  'primary-soft-bg': 'rgba(59, 130, 246, 0.10)',
  'primary-soft-bg-hover': 'rgba(59, 130, 246, 0.16)',
  'danger-soft-bg': 'rgba(239, 68, 68, 0.10)',
  'succeed-soft-bg': 'rgba(16, 185, 129, 0.11)',
  'warning-color': '#F59E0B',
  'surface-subtle': '#EDF2FA',
  'surface-hover': '#E5EEFA',
  'card-border-color': 'rgba(15, 23, 42, 0.08)',
  'card-border-hover': 'rgba(59, 130, 246, 0.35)',
  'card-shadow': '0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px rgba(15, 23, 42, 0.04)',
  'card-shadow-hover': '0 4px 12px rgba(15, 23, 42, 0.06), 0 10px 26px rgba(59, 130, 246, 0.09)',
  'nav-shadow': '0 2px 12px rgba(15, 23, 42, 0.05)',
};

const darkSemanticDefaults = {
  'primary-soft-bg': 'rgba(96, 165, 250, 0.14)',
  'primary-soft-bg-hover': 'rgba(96, 165, 250, 0.22)',
  'danger-soft-bg': 'rgba(248, 113, 113, 0.14)',
  'succeed-soft-bg': 'rgba(52, 211, 153, 0.14)',
  'warning-color': '#FBBF24',
  'surface-subtle': 'rgba(255, 255, 255, 0.05)',
  'surface-hover': 'rgba(255, 255, 255, 0.09)',
  'card-border-color': 'rgba(255, 255, 255, 0.08)',
  'card-border-hover': 'rgba(96, 165, 250, 0.35)',
  'card-shadow': '0 1px 2px rgba(0, 0, 0, 0.32), 0 6px 20px rgba(0, 0, 0, 0.22)',
  'card-shadow-hover': '0 6px 18px rgba(0, 0, 0, 0.42), 0 10px 28px rgba(96, 165, 250, 0.10)',
  'nav-shadow': '0 4px 16px rgba(0, 0, 0, 0.32)',
};

// 获取主题文件夹内的主题
const getThemeModules = () => {
  const allThemes: Record<string, any> = {};
  const modulesFiles = import.meta.globEager('@/themes/*.ts');
  const keys = Object.keys(modulesFiles);

  keys.forEach(path => {
    const paths = path.split('/');
    const modulesName = paths[paths.length - 1].replace('.ts', '');
    allThemes[modulesName] = (modulesFiles[path] as any)?.default;
  });

  // 处理继承关系
  for (const key in allThemes) {
    const current = allThemes[key];
    const extend = current?.meta?.extend;
    if (extend) {
      const extendModule = allThemes[extend];
      if (extendModule) {
        current.colors = {
          ...extendModule.colors,
          ...current.colors,
        };
      } else {
        console.error(`${extend} 主题不存在`);
      }
    }
  }
  return allThemes;
};
const modules = getThemeModules();

// 修改 root 变量
const changeVariables = (newMode: CustomTheme) => {
  const resolved = modules[newMode] ? newMode : 'light';
  const themeEntry = modules[resolved];
  if (!themeEntry) return;

  const isDark = themeEntry.meta?.label === 'dark';
  const defaults = isDark ? darkSemanticDefaults : lightSemanticDefaults;
  const map = { ...defaults, ...themeEntry.colors, ...commonVariables };

  Object.keys(map).forEach(key => {
    document.documentElement.style.setProperty(`--${key}`, map[key]);
  });

  document.documentElement.dataset.themeMode = isDark ? 'dark' : 'light';
  document.documentElement.dataset.themeName = resolved;

  const themeColorMeta = document.getElementById('theme__color');
  if (themeColorMeta) {
    themeColorMeta.setAttribute(
      'content',
      themeEntry.colors['status-bar-background-color'] || themeEntry.colors['background-color']
    );
  }
  document.body.style.backgroundColor = themeEntry.colors['background-color'] || '';
};

export const useThemes = () => {
  const settingsStore = useSettingsStore();
  const { theme } = storeToRefs(settingsStore);

  const pickerList = ref<Array<{ text: string; value: string; label?: string; primary?: string; bg?: string; accent?: string }>>([]);
  const pickerDarkList = ref<Array<{ text: string; value: string; label?: string; primary?: string; bg?: string; accent?: string }>>([]);
  const pickerLightList = ref<Array<{ text: string; value: string; label?: string; primary?: string; bg?: string; accent?: string }>>([]);

  // 优先展示现代核心主题
  const priorityOrder = ['light', 'lavender', 'lightblue', 'dark', 'darkblue', 'sereneblues', 'mocha', 'monokai', 'pureblack'];
  const sortedKeys = Object.keys(modules).sort((a, b) => {
    const ia = priorityOrder.indexOf(a);
    const ib = priorityOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  for (const key of sortedKeys) {
    const entry = modules[key];
    const item = {
      text: entry.meta.name + ' - ' + entry.meta.author,
      value: key,
      label: entry.meta.label,
      primary: entry.colors['primary-color'],
      accent: entry.colors['primary-color-end'],
      bg: entry.colors['background-color'],
    };
    if (entry.meta.label === 'dark') {
      pickerDarkList.value.push(item);
    } else if (entry.meta.label === 'light') {
      pickerLightList.value.push(item);
    }
    pickerList.value.push(item);
  }

  const autoTheme = (el: MediaQueryList | MediaQueryListEvent) => {
    el.matches
      ? changeVariables(theme.value.dark)
      : changeVariables(theme.value.light);
  };

  watchEffect(async () => {
    if (theme.value.auto) {
      if (theme.value.dark && theme.value.light) {
        autoTheme(mql);
        useEventListener(mql, 'change', autoTheme);
      }
    } else {
      mql.removeEventListener('change', autoTheme);
      changeVariables(theme.value.name);
    }
  });

  return {
    currentMode: () => theme.value.name,
    pickerList,
    pickerDarkList,
    pickerLightList,
    isAuto: () => theme.value.auto,
  };
};
