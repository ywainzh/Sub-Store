<template>
  <div
    class="modern-card sub-item-wrapper"
    :class="{
      disabled: props.disabled,
      'is-dual-column': props.isDualColumn,
      'is-simple': appearanceSetting.isSimpleMode,
      'is-paused': isExpired,
    }"
    :style="{ padding: itemPadding, '--icon-fit': shareIconFit }"
    data-testid="link-card"
    @click="onClickPreviews"
  >
    <div class="modern-card__body">
      <div
        v-if="appearanceSetting.isShowIcon"
        class="modern-card__avatar"
        @click.stop="onClickEdit"
      >
        <nut-avatar
          :class="{ 'modern-card__customer-icon': !isIconColor }"
          :size="avatarSize"
          :url="shareIcon"
          bg-color=""
        />
      </div>

      <div class="modern-card__main">
        <div class="modern-card__header">
          <h3 class="modern-card__title" :title="displayName || name">
            {{ displayName || name }}
          </h3>

          <div
            v-if="!appearanceSetting.isSimpleMode && leftTime"
            class="modern-card__status"
          >
            <span
              class="modern-card__badge modern-card__badge--dot"
              :class="
                isExpired
                  ? 'modern-card__badge--danger'
                  : 'modern-card__badge--success'
              "
            >
              {{ leftTime }}
            </span>
          </div>

          <div
            v-else-if="appearanceSetting.isSimpleMode"
            class="modern-card__simple-actions"
          >
            <button
              type="button"
              class="card-btn card-btn--primary card-btn--compact"
              :class="{ 'is-copied': isCopied }"
              :disabled="props.disabled"
              @pointerdown.stop
              @click.stop="onClickCopyLink"
            >
              <font-awesome-icon
                :icon="isCopied ? 'fa-solid fa-check' : 'fa-solid fa-clone'"
              />
              <span>{{
                isCopied ? t("cardActions.copied") : t("cardActions.copy")
              }}</span>
            </button>
            <button
              type="button"
              class="card-tool-btn card-tool-btn--compact"
              :disabled="props.disabled"
              :title="t('cardActions.edit')"
              :aria-label="t('cardActions.edit')"
              @pointerdown.stop
              @click.stop="onClickEdit"
            >
              <font-awesome-icon icon="fa-solid fa-pen-nib" />
            </button>
            <button
              type="button"
              class="card-tool-btn card-tool-btn--compact card-tool-btn--danger"
              data-testid="link-delete-button"
              :aria-label="t('sharePage.selectMode.delete')"
              :title="t('sharePage.selectMode.delete')"
              :disabled="props.disabled"
              @pointerdown.stop
              @click.stop="onClickDelete"
            >
              <font-awesome-icon icon="fa-solid fa-trash-can" />
            </button>
          </div>
        </div>

        <div
          v-if="!appearanceSetting.isSimpleMode && (shareTags.length > 0 || configFile)"
          class="modern-card__tags"
        >
          <span
            v-if="configFile"
            class="modern-card__tag modern-card__tag--config"
          >
            {{ t("specificWord.config") }}: {{ configFileDisplayName }}
          </span>
          <span v-for="item in shareTags" :key="item" class="modern-card__tag">
            {{ item }}
          </span>
        </div>

        <div class="modern-card__meta">
          <p
            v-if="!appearanceSetting.isSimpleMode && createTime"
            class="modern-card__line modern-card__line--single"
          >
            {{ t("sharePage.createTimeLabel") }}{{ createTime }}
          </p>
          <p
            v-if="appearanceSetting.isSimpleMode ? detailLine : nonSimpleSecondLine"
            class="modern-card__line modern-card__line--single modern-card__line--subtle"
          >
            {{ appearanceSetting.isSimpleMode ? detailLine : nonSimpleSecondLine }}
          </p>
          <p
            v-if="
              remark &&
              (appearanceSetting.isSimpleMode
                ? appearanceSetting.isSimpleShowRemark &&
                  !shouldInlineRemarkInSecondLine
                : !isDualNonSimpleMode)
            "
            class="modern-card__line modern-card__line--subtle"
          >
            {{ remark }}
          </p>
        </div>
      </div>
    </div>

    <div v-if="!appearanceSetting.isSimpleMode" class="modern-card__footer">
      <div class="modern-card__pills">
        <button
          type="button"
          class="card-btn card-btn--primary"
          :class="{ 'is-copied': isCopied }"
          :disabled="props.disabled"
          @pointerdown.stop
          @click.stop="onClickCopyLink"
        >
          <font-awesome-icon
            :icon="isCopied ? 'fa-solid fa-check' : 'fa-solid fa-clone'"
          />
          <span>{{
            isCopied ? t("cardActions.copied") : t("cardActions.copy")
          }}</span>
        </button>

        <button
          type="button"
          class="card-btn card-btn--secondary"
          :disabled="props.disabled"
          @pointerdown.stop
          @click.stop="onClickEdit"
        >
          <font-awesome-icon icon="fa-solid fa-pen-nib" />
          <span>{{ t("cardActions.edit") }}</span>
        </button>
      </div>

      <div class="modern-card__tools">
        <button
          v-if="type !== 'file' && !configFile"
          type="button"
          class="card-tool-btn"
          :disabled="props.disabled"
          :title="t('cardActions.preview')"
          :aria-label="t('cardActions.preview')"
          @pointerdown.stop
          @click.stop="onClickPreviews"
        >
          <font-awesome-icon icon="fa-solid fa-eye" />
        </button>

        <button
          type="button"
          class="card-tool-btn card-tool-btn--danger"
          data-testid="link-delete-button"
          :aria-label="t('sharePage.selectMode.delete')"
          :title="t('sharePage.selectMode.delete')"
          :disabled="props.disabled"
          @pointerdown.stop
          @click.stop="onClickDelete"
        >
          <font-awesome-icon icon="fa-solid fa-trash-can" />
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Dialog, Toast } from "@nutui/nutui";
import dayjs from "dayjs";
import { storeToRefs } from "pinia";
import { computed, createVNode, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

import logoIcon from "@/assets/icons/logo.png";
import logoRedIcon from "@/assets/icons/logo-red.png";
import PreviewPanel from "@/components/PreviewPanel.vue";
import { useBackend } from "@/hooks/useBackend";
import { useHostAPI } from "@/hooks/useHostAPI";
import { useAppNotifyStore } from "@/store/appNotify";
import { useSettingsStore } from "@/store/settings";
import { useSubsStore } from "@/store/subs";
import { copyText } from "@/utils/clipboard";
import { openDeleteDialog } from "@/utils/deleteDialog";
import { createGithubProxyUrlRewriter } from "@/utils/githubProxy";
import { resolveImageFit } from "@/utils/iconFit";
import {
  formatShareTimestamp,
  getShareEditPath,
  getSharePublicUrl,
  resolveShareDisplayIconState,
} from "@/utils/share";
import { normalizeTagArray } from "@/utils/shareTags";

const { showNotify } = useAppNotifyStore();
const router = useRouter();
const props = defineProps<{
  data: Share;
  disabled?: boolean;
  isDualColumn?: boolean;
}>();
const { t } = useI18n();
const { env } = useBackend();
const settingsStore = useSettingsStore();
const subsStore = useSubsStore();
const { appearanceSetting, githubProxy, githubProxyRegex } =
  storeToRefs(settingsStore);
const { currentUrl: host, currentShareBaseUrl } = useHostAPI();

const isCopied = ref(false);
let copyResetTimer: ReturnType<typeof setTimeout> | null = null;
onBeforeUnmount(() => {
  if (copyResetTimer) clearTimeout(copyResetTimer);
});

const avatarSize = computed(() => {
  if (appearanceSetting.value.isSimpleMode) return "36";
  return props.isDualColumn ? "40" : "44";
});
const itemPadding = computed(() => {
  if (appearanceSetting.value.isSimpleMode) return "10px 12px";
  return props.isDualColumn ? "13px 14px" : "15px 16px";
});

const name = computed(() => props?.data?.name);
const displayName = computed(() => props?.data?.displayName);
const remark = computed(() => props?.data?.remark);

const shouldInlineRemarkInSecondLine = computed(() => {
  return Boolean(
    props.isDualColumn &&
      appearanceSetting.value.isSimpleMode &&
      remark.value &&
      appearanceSetting.value.isSimpleShowRemark,
  );
});
const isDualNonSimpleMode = computed(() => {
  return Boolean(props.isDualColumn && !appearanceSetting.value.isSimpleMode);
});
const type = computed(() => props?.data?.type);
const token = computed(() => props?.data?.token);
const configFile = computed(() => props?.data?.configFile || "");
const configFileDisplayName = computed(() => {
  if (!configFile.value) return "";
  const matched = subsStore.getOneFile(configFile.value);
  return matched?.displayName || matched?.["display-name"] || configFile.value;
});
const shareTags = computed(() => normalizeTagArray(props?.data?.tag));
const expiresTime = computed(() => formatShareTimestamp(props?.data?.exp));
const createTime = computed(() => formatShareTimestamp(props?.data?.createdAt));

const isExpired = computed(() => {
  if (props?.data?.mode === "count") {
    const count = Number(props?.data?.count);
    const usedCount =
      props?.data?.usedCount == null ? 0 : Number(props?.data?.usedCount);
    if (
      !Number.isSafeInteger(count) ||
      count <= 0 ||
      !Number.isSafeInteger(usedCount) ||
      usedCount < 0
    ) {
      return true;
    }
    return usedCount >= count;
  }
  return Boolean(props?.data?.exp && dayjs(props?.data?.exp).diff(dayjs(), "second") <= 0);
});

const leftTime = computed(() => {
  if (props?.data?.mode === "count") {
    const count = Number(props?.data?.count);
    const usedCount =
      props?.data?.usedCount == null ? 0 : Number(props?.data?.usedCount);
    return Number.isSafeInteger(count) &&
      count > 0 &&
      Number.isSafeInteger(usedCount) &&
      usedCount >= 0
      ? `${t("sharePage.countUsage")} ${Math.min(usedCount, count)}/${count}`
      : t("sharePage.expired");
  }

  return props?.data?.exp
    ? dayjs(props?.data?.exp).diff(dayjs(), "second") > 0
      ? `${t("sharePage.leftTime")} ${dayjs(props?.data?.exp)
          .diff(dayjs(), "day", true)
          .toFixed(0)} ${t("sharePage.createShare.unit.day")}`
      : t("sharePage.expired")
    : "";
});

const detailLine = computed(() => {
  const baseLine = [expiresTime.value, leftTime.value]
    .filter(Boolean)
    .join(" · ");
  if (!shouldInlineRemarkInSecondLine.value) {
    return baseLine;
  }
  return [baseLine, remark.value].filter(Boolean).join(" · ");
});

const nonSimpleSecondLine = computed(() => {
  const baseLine = expiresTime.value
    ? `${t("sharePage.expiredLabel")}${expiresTime.value}`
    : "";
  return isDualNonSimpleMode.value
    ? [baseLine, remark.value].filter(Boolean).join(" · ")
    : baseLine;
});

const icon = computed(() => {
  return appearanceSetting.value.isDefaultIcon ? logoIcon : logoRedIcon;
});
const githubUrlRewriter = computed(() => {
  return createGithubProxyUrlRewriter(githubProxy.value, githubProxyRegex.value);
});
const sourceItem = computed(() => {
  switch (type.value) {
    case "sub":
      return subsStore.getOneSub(name.value) || null;
    case "col":
      return subsStore.getOneCollection(name.value) || null;
    case "file":
      return subsStore.getOneFile(name.value) || null;
    default:
      return null;
  }
});
const shareIconState = computed(() => {
  return resolveShareDisplayIconState({
    share: props.data,
    source: sourceItem.value,
    fallbackIcon: icon.value,
  });
});
const shareIcon = computed(() => {
  return (
    githubUrlRewriter.value(shareIconState.value.icon) ||
    shareIconState.value.icon
  );
});
const isIconColor = computed(() => shareIconState.value.isIconColor);
const shareIconFit = computed(() => {
  return resolveImageFit(
    shareIconState.value.iconFit,
    appearanceSetting.value.iconFit,
  );
});

const onDeleteConfirm = async () => {
  await subsStore.deleteShare(token.value, type.value, name.value);
};

const onClickEdit = () => {
  if (props.disabled || !type.value || !name.value || !token.value) {
    return;
  }
  router.push(getShareEditPath(type.value, name.value, token.value));
};

const markCopied = () => {
  isCopied.value = true;
  if (copyResetTimer) clearTimeout(copyResetTimer);
  copyResetTimer = setTimeout(() => {
    isCopied.value = false;
  }, 1500);
};

const onClickCopyLink = async () => {
  if (props.disabled) return;
  const url = getShareUrl();
  if (!url) return;
  try {
    await copyText(url);
    markCopied();
    showNotify({ title: t("sharePage.copyShare.succeedNotify") });
  } catch (error) {
    Toast.fail(
      t("globalNotify.copyFailed", { e: error?.message ?? String(error) }),
    );
  }
};

const onClickDelete = () => {
  if (props.disabled) return;
  openDeleteDialog({
    title: t("sharePage.deleteShare.title"),
    content: t("sharePage.deleteShare.desc", {
      displayName: name.value,
    }),
    cancelText: t("sharePage.deleteShare.btn.cancel"),
    confirmText: t("sharePage.deleteShare.btn.confirm"),
    onConfirm: () => onDeleteConfirm(),
  });
};

const secretPath = computed(() => {
  return env.value?.meta?.node?.env?.SUB_STORE_FRONTEND_BACKEND_PATH || "";
});

const getShareUrl = () => {
  try {
    if (!props.data.type || !props.data.name || !props.data.token) {
      return "";
    }
    return getSharePublicUrl({
      host: host.value,
      shareBaseUrl: currentShareBaseUrl.value,
      secretPath: secretPath.value,
      type: props.data.type,
      name: props.data.name,
      token: props.data.token,
    });
  } catch (error) {
    Toast.fail(t("sharePage.magicPathErrorNotify"));
    console.error(error);
    return "";
  }
};

const onClickPreviews = () => {
  if (props.disabled || type.value === "file" || Boolean(configFile.value)) {
    return;
  }
  const url = getShareUrl();
  if (!url) {
    return;
  }

  Dialog({
    title: t("subPage.previewTitle"),
    content: createVNode(PreviewPanel, {
      name: name.value,
      displayName: displayName.value,
      type: "share",
      url,
      general: t("subPage.panel.general"),
      notify: t("subPage.copyNotify.succeedWithShare"),
      includeUnsupportedProxyLabel: t(
        "subPage.panel.options.includeUnsupportedProxy",
      ),
      prettyYamlLabel: t("subPage.panel.options.prettyYaml"),
      noFlowLabel: t("subPage.panel.options.noFlow"),
      displayPreviewInWebPageLabel: t("moreSettingPage.displayPreviewInWebPage"),
      tipsTitle: t("subPage.panel.tips.title"),
      tipsContent: `${t("subPage.panel.tips.content")}\n${t(
        "resourceOptions.includeUnsupportedProxy.tips.content",
      )}`,
      desc: t("subPage.panel.tips.desc"),
      tipsOkText: t("subPage.panel.tips.ok"),
      tipsCancelText: t("subPage.panel.tips.cancel"),
    }),
    popClass: "auto-dialog",
    // @ts-ignore
    closeOnClickOverlay: true,
    noOkBtn: true,
    noCancelBtn: true,
    closeOnPopstate: true,
    lockScroll: false,
  });
};
</script>

<style lang="scss" scoped>
@import "@/assets/styles/modern-card.scss";

.modern-card__tag--config {
  color: var(--primary-color);
  background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  border-color: color-mix(in srgb, var(--primary-color) 24%, transparent);
  font-weight: 500;
}
</style>
