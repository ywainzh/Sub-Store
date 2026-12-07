<template>
  <aside class="side-bar-wrapper" :class="{ 'is-expanded': isExpanded }" aria-label="Main navigation">
    <div class="sidebar-content">
      <div class="sidebar-brand" @click="router.push('/subs')">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <rect x="2.5" y="2.5" width="19" height="19" rx="6" fill="url(#subStoreBrandGrad)" />
            <path d="M8 9.25C8 8.01 9.01 7 10.25 7H15.5M16 14.75C16 15.99 14.99 17 13.75 17H8.5M8.5 12H15.5" stroke="#fff" stroke-width="1.9" stroke-linecap="round" />
            <defs>
              <linearGradient id="subStoreBrandGrad" x1="2.5" y1="2.5" x2="21.5" y2="21.5" gradientUnits="userSpaceOnUse">
                <stop stop-color="var(--primary-color)" />
                <stop offset="1" stop-color="var(--primary-color-end)" />
              </linearGradient>
            </defs>
          </svg>
        </span>
        <span v-show="isExpanded" class="brand-name">Sub-Store</span>
      </div>

      <div class="sidebar-divider" aria-hidden="true" />

      <div class="menu-items">
        <button
          type="button"
          class="menu-item"
          :class="{ active: activeTab === 0 }"
          :title="!isExpanded ? $t('tabBar.sub') : undefined"
          @click="router.push('/subs')"
        >
          <span class="icon-container">
            <nut-icon name="link" size="18px" />
          </span>
          <span class="label" v-show="isExpanded">{{ $t('tabBar.sub') }}</span>
        </button>

        <button
          v-show="!shouldHideFilesTab"
          type="button"
          class="menu-item"
          :class="{ active: activeTab === 1 }"
          :title="!isExpanded ? $t('tabBar.file') : undefined"
          @click="router.push('/files')"
        >
          <span class="icon-container">
            <nut-icon name="category" size="18px" />
          </span>
          <span class="label" v-show="isExpanded">{{ $t('tabBar.file') }}</span>
        </button>

        <button
          v-show="shouldShowShareTab"
          type="button"
          class="menu-item"
          :class="{ active: activeTab === 2 }"
          :title="!isExpanded ? $t('tabBar.share') : undefined"
          @click="router.push('/shares')"
        >
          <span class="icon-container">
            <font-awesome-icon icon="fa-solid fa-share-nodes" class="fa-nav-icon" />
          </span>
          <span class="label" v-show="isExpanded">{{ $t('tabBar.share') }}</span>
        </button>

        <button
          type="button"
          class="menu-item"
          :class="{ active: activeTab === 3 }"
          :title="!isExpanded ? $t('tabBar.my') : undefined"
          @click="router.push('/my')"
        >
          <span class="icon-container">
            <nut-icon name="setting" size="18px" />
            <span v-if="env.hasNewVersion" class="nut-badge__content sup is-dot"></span>
          </span>
          <span class="label" v-show="isExpanded">{{ $t('tabBar.my') }}</span>
        </button>
      </div>
    </div>
  </aside>
</template>

<script lang="ts" setup>
import { useGlobalStore } from '@/store/global';
import { useSettingsStore } from '@/store/settings';
import { useSystemStore, SIDEBAR_EXPANDED_BREAKPOINT } from '@/store/system';
import { storeToRefs } from 'pinia';
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWindowSize } from '@vueuse/core';

const route = useRoute();
const router = useRouter();
const routeList = ['/subs', '/files', '/shares', '/my'];
const activeTab = ref(routeList.indexOf(route.path));

watch(
  () => route.path,
  (newPath) => {
    let matchedIndex = routeList.indexOf(newPath);
    if (matchedIndex === -1) {
      if (newPath.includes('/files')) matchedIndex = 1;
      else if (newPath.includes('/subs')) matchedIndex = 0;
      else if (newPath.includes('/shares')) matchedIndex = 2;
      else if (newPath.includes('/my') || newPath.includes('/settings') || newPath.includes('/aboutUs')) matchedIndex = 3;
    }
    if (matchedIndex !== -1) {
      activeTab.value = matchedIndex;
    }
  },
  { immediate: true }
);

const { width: windowWidth } = useWindowSize();

const isExpanded = computed(() => {
  return windowWidth.value >= SIDEBAR_EXPANDED_BREAKPOINT;
});

const globalStore = useGlobalStore();
const settingsStore = useSettingsStore();
const systemStore = useSystemStore();

const { appearanceSetting, hasFetchedSettings, hasCachedAppearanceNavigationSetting } = storeToRefs(settingsStore);
const { env } = storeToRefs(globalStore);
const { navBarHeight } = storeToRefs(systemStore);

const shouldHideFilesTab = computed(() => {
  if (hasCachedAppearanceNavigationSetting.value) {
    return !!appearanceSetting.value.istabBar2;
  }
  if (!hasFetchedSettings.value) {
    return false;
  }
  return !!appearanceSetting.value.istabBar2;
});
const shouldHideShareTab = computed(() => {
  if (hasCachedAppearanceNavigationSetting.value) {
    return !!appearanceSetting.value.istabBar3;
  }
  if (!hasFetchedSettings.value) {
    return false;
  }
  return !!appearanceSetting.value.istabBar3;
});
const shouldShowShareTab = computed(() => {
  return !!env.value?.feature?.share && !shouldHideShareTab.value;
});
</script>

<style lang="scss" scoped>
.side-bar-wrapper {
  display: none;

  @media screen and (min-width: 768px) {
    display: flex;
    flex-direction: column;
    position: fixed;
    height: max-content;
    top: calc(v-bind(navBarHeight) + 18px);
    width: 56px;
    padding: 10px 8px;
    box-sizing: border-box;
    transition: width 0.24s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease;
    z-index: 101;

    background: var(--tab-bar-color);
    border: 1px solid var(--card-border-color);
    border-radius: 16px;
    box-shadow: var(--card-shadow);
    backdrop-filter: blur(var(--tab-bar-blur, 18px));
    -webkit-backdrop-filter: blur(var(--tab-bar-blur, 18px));

    left: calc(50vw - 310px - 12px);
    transform: translateX(-100%);
  }

  @media screen and (min-width: 900px) {
    left: calc(50vw - 360px - 14px);
  }

  @media screen and (min-width: 1200px) {
    left: calc(50vw - 450px - 16px);
  }

  @media screen and (min-width: 1440px) {
    left: calc(50vw - 510px - 18px);
  }

  &.is-expanded {
    width: 164px;
    padding: 12px 10px;
  }

  .sidebar-content {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    padding: 4px 6px 8px;
    cursor: pointer;
    user-select: none;

    .brand-mark {
      display: inline-flex;
      width: 28px;
      height: 28px;
      flex-shrink: 0;

      svg {
        width: 28px;
        height: 28px;
        display: block;
      }
    }

    .brand-name {
      font-size: 14.5px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--primary-text-color);
      white-space: nowrap;
    }
  }

  .sidebar-divider {
    height: 1px;
    background: var(--divider-color);
    margin: 2px 4px 8px;
  }

  .menu-items {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }

  .menu-item {
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 11px;
    border: 0;
    background: transparent;
    color: var(--comment-text-color);
    width: 100%;
    padding: 10px 11px;
    border-radius: 11px;
    transition: color 0.18s ease, background-color 0.18s ease;
    text-align: left;

    &:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    &.active {
      color: var(--primary-color);
      background: var(--primary-soft-bg);
    }

    &:hover:not(.active) {
      color: var(--primary-text-color);
      background: var(--surface-subtle);
    }

    .icon-container {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      flex-shrink: 0;

      :deep(.nut-icon) {
        color: currentColor;
      }

      .fa-nav-icon {
        width: 16px;
        height: 16px;
        font-size: 16px;
      }
    }

    .label {
      font-weight: 600;
      white-space: nowrap;
      font-size: 13.5px;
      line-height: 1.2;
    }
  }

  &:not(.is-expanded) {
    .sidebar-brand {
      justify-content: center;
      padding: 2px 0 8px;
    }

    .menu-item {
      padding: 10px 0;
      justify-content: center;
    }
  }

  .nut-badge__content.is-dot {
    position: absolute;
    top: -2px;
    right: -2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--danger-color, #ef4444);
    box-shadow: 0 0 0 2px var(--card-color);
  }
}
</style>
