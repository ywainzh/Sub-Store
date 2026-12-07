<template>
  <div class="page-wrapper">
    <section class="preset-section">
      <div class="preset-header">
        <span class="preset-title">推荐现代配色</span>
        <span class="preset-sub">点击即可快速切换日间 / 夜间主题</span>
      </div>
      <div class="preset-grid">
        <button
          v-for="item in featuredThemes"
          :key="item.value"
          type="button"
          class="preset-card"
          :class="{ active: isFeaturedActive(item) }"
          @click="applyQuickTheme(item)"
        >
          <span class="preset-swatch" :style="{ background: item.bg }">
            <span
              class="swatch-bar"
              :style="{ background: `linear-gradient(135deg, ${item.primary}, ${item.accent})` }"
            />
            <span class="swatch-line" :style="{ background: item.label === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.14)' }" />
          </span>
          <span class="preset-meta">
            <span class="preset-name">{{ item.shortName }}</span>
            <span class="preset-tag">{{ item.label === 'dark' ? '夜间' : '日间' }}</span>
          </span>
        </button>
      </div>
    </section>

    <nut-cell :title="$t(`themeSettingPage.auto`)" class="cell-item standalone-cell">
      <template v-slot:link>
        <nut-switch
          class="my-switch"
          v-model="autoSwitch"
          size="mini"
          @change="autoSwitchIsChange"
        />
      </template>
    </nut-cell>

    <nut-cell-group
      class="cell-group"
      v-if="theme.auto"
      :title="$t(`themeSettingPage.themeSettingTitle`)"
    >
      <nut-cell
        class="cell-item"
        :title="$t(`themeSettingPage.light`)"
        :desc="themeDes.lightDes"
        @click="openPicker('light')"
      >
        <template v-slot:link>
          <nut-icon name="rect-right"></nut-icon>
        </template>
      </nut-cell>

      <nut-cell
        class="cell-item"
        :title="$t(`themeSettingPage.dark`)"
        :desc="themeDes.darkDes"
        @click="openPicker('dark')"
      >
        <template v-slot:link>
          <nut-icon name="rect-right"></nut-icon>
        </template>
      </nut-cell>
    </nut-cell-group>
    <nut-cell
      v-else
      class="cell-item standalone-cell"
      :title="$t(`themeSettingPage.themeSettingTitle`)"
      :desc="themeDes.nameDes"
      @click="openPicker('name')"
      is-link
    />
  </div>

  <DesktopPicker
    v-model="selectedValue"
    v-model:visible="showThemePicker"
    :columns="pickerColumn"
    :title="$t(`themeSettingPage.themePicker.title`)"
    :cancel-text="$t(`themeSettingPage.themePicker.cancel`)"
    :ok-text="$t(`themeSettingPage.themePicker.confirm`)"
    @confirm="confirm"
  ></DesktopPicker>
</template>

<script lang="ts" setup>
  import DesktopPicker from '@/components/DesktopPicker.vue';
  import { useThemes } from '@/hooks/useThemes';
  import { useSettingsStore } from '@/store/settings';
  import { storeToRefs } from 'pinia';
  import { computed, ref, toRaw, watchEffect } from 'vue';

  const pickerType = ref('');
  const autoSwitch = ref(false);
  const showThemePicker = ref(false);

  const settingsStore = useSettingsStore();
  const { changeTheme } = settingsStore;
  const { theme } = storeToRefs(settingsStore);
  const { pickerList, pickerLightList, pickerDarkList, isAuto } = useThemes();
  const selectedValue = ref(['dark']);

  const featuredOrder = ['light', 'lavender', 'lightblue', 'dark'];
  const featuredThemes = computed(() => {
    return featuredOrder
      .map(key => pickerList.value.find(item => item.value === key))
      .filter(Boolean)
      .map(item => ({
        ...item,
        shortName: item.text.split(' - ')[0],
      }));
  });

  const isFeaturedActive = (item: { value: string; label?: string }) => {
    if (theme.value.auto) {
      return item.label === 'dark'
        ? theme.value.dark === item.value
        : theme.value.light === item.value;
    }
    return theme.value.name === item.value;
  };

  const applyQuickTheme = (item: { value: string; label?: string }) => {
    const data = { ...theme.value };
    if (data.auto) {
      if (item.label === 'dark') data.dark = item.value;
      else data.light = item.value;
    } else {
      data.name = item.value;
    }
    changeTheme({ theme: data });
  };

  const themeDes = computed(() => {
    return {
      lightDes:
        pickerLightList.value.find(item => item.value === theme.value.light)?.text ||
        theme.value.light,
      darkDes:
        pickerDarkList.value.find(item => item.value === theme.value.dark)?.text ||
        theme.value.dark,
      nameDes:
        pickerList.value.find(item => item.value === theme.value.name)?.text ||
        theme.value.name,
    };
  });

  const openPicker = (type: 'dark' | 'light' | 'name') => {
    showThemePicker.value = true;
    pickerType.value = type;
    selectedValue.value = [toRaw(theme.value[type])];
  };

  const pickerColumn = computed(() => {
    switch (pickerType.value) {
      case 'dark':
        return toRaw(pickerDarkList.value);
      case 'light':
        return toRaw(pickerLightList.value);
      case 'name':
        return toRaw(pickerList.value);
    }
  });

  const confirm = ({ selectedValue }) => {
    const data = { ...theme.value };
    data[pickerType.value] = selectedValue[0] ?? pickerColumn.value[0].value;
    changeTheme({ theme: data });
  };

  const autoSwitchIsChange = val => {
    const data = { ...theme.value };
    data.auto = val;
    changeTheme({ theme: data });
  };

  watchEffect(() => {
    autoSwitch.value = isAuto();
  });
</script>

<style lang="scss" scoped>
  .page-wrapper {
    height: 100%;
    padding: 12px var(--safe-area-side) 28px;
    display: flex;
    flex-direction: column;
    gap: 14px;

    .preset-section {
      background: var(--card-color);
      border: 1px solid var(--card-border-color);
      border-radius: var(--item-card-radios);
      box-shadow: var(--card-shadow);
      padding: 16px;
    }

    .preset-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }

    .preset-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--primary-text-color);
    }

    .preset-sub {
      font-size: 12px;
      color: var(--comment-text-color);
    }

    .preset-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;

      @media screen and (min-width: 600px) {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    .preset-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border-radius: 12px;
      border: 1.5px solid var(--card-border-color);
      background: var(--surface-subtle);
      cursor: pointer;
      text-align: left;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.12s ease;

      &:hover {
        border-color: var(--card-border-hover);
      }

      &.active {
        border-color: var(--primary-color);
        background: var(--primary-soft-bg);
        box-shadow: 0 0 0 2px var(--primary-soft-bg);
      }
    }

    .preset-swatch {
      height: 44px;
      border-radius: 8px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 1px solid rgba(15, 23, 42, 0.08);
    }

    .swatch-bar {
      width: 62%;
      height: 8px;
      border-radius: 999px;
    }

    .swatch-line {
      width: 85%;
      height: 5px;
      border-radius: 999px;
    }

    .preset-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .preset-name {
      font-size: 13px;
      font-weight: 600;
      color: var(--primary-text-color);
    }

    .preset-tag {
      font-size: 11px;
      color: var(--comment-text-color);
    }

    .standalone-cell {
      border: 1px solid var(--card-border-color);
      box-shadow: var(--card-shadow) !important;
      margin: 0;
    }

    .cell-item {
      box-shadow: none;
      background: var(--card-color);
      border-radius: var(--item-card-radios);
      font-weight: 600;
      display: flex;
      align-items: center;

      :deep(.nut-cell__value) {
        font-weight: normal;
        color: var(--comment-text-color);
      }
    }

    .cell-group {
      width: 100%;

      :deep(.nut-cell-group__warp) {
        border-radius: var(--item-card-radios);
        overflow: hidden;
      }
    }
  }

  .nut-icon {
    color: var(--comment-text-color);
  }
</style>
