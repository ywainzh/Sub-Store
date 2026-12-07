<template>
  <div
    class="modern-card sub-item-wrapper"
    :class="{
      'is-dual-column': props.isDualColumn,
      'is-simple': appearanceSetting.isSimpleMode,
      disabled: props.disabled,
    }"
    :style="{ padding: itemPadding, '--icon-fit': iconFit }"
    @click="handleContentClick"
  >
    <div class="modern-card__body">
      <div
        v-if="appearanceSetting.isShowIcon"
        class="modern-card__avatar"
        @click.stop="previewFile"
      >
        <nut-avatar
          :class="{ 'modern-card__customer-icon': !isIconColor }"
          :size="avatarSize"
          :url="rewriteGithubUrl(props[props.type].icon || icon)"
          bg-color=""
        />
      </div>

      <div class="modern-card__main">
        <div class="modern-card__header">
          <h3 class="modern-card__title" :title="displayName">
            {{ displayName }}
          </h3>

          <div v-if="!appearanceSetting.isSimpleMode" class="modern-card__status">
            <span
              class="modern-card__badge"
              :class="
                isMihomoFile
                  ? 'modern-card__badge--primary'
                  : 'modern-card__badge--muted'
              "
            >
              {{ flow }}
            </span>
          </div>

          <div v-else class="modern-card__simple-actions">
            <button
              type="button"
              class="card-btn card-btn--primary card-btn--compact"
              :class="{ 'is-copied': isCopied }"
              @pointerdown.stop
              @click.stop="onClickPrimaryAction"
            >
              <font-awesome-icon :icon="primaryActionIcon" />
              <span>{{ primaryActionLabel }}</span>
            </button>
            <button
              type="button"
              class="card-tool-btn card-tool-btn--compact"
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
              :title="t('cardActions.delete')"
              :aria-label="t('cardActions.delete')"
              @pointerdown.stop
              @click.stop="onClickDelete"
            >
              <font-awesome-icon icon="fa-solid fa-trash-can" />
            </button>
          </div>
        </div>

        <div
          v-if="!appearanceSetting.isSimpleMode && hasTags"
          class="modern-card__tags"
        >
          <span v-for="i in tag" :key="i" class="modern-card__tag">
            {{ i }}
          </span>
        </div>

        <div class="modern-card__meta">
          <template v-if="!appearanceSetting.isSimpleMode">
            <p v-if="remarkText" class="modern-card__line">
              {{ remarkText }}
            </p>
            <p
              v-else
              class="modern-card__line modern-card__line--single modern-card__line--subtle"
            >
              {{ flow }}
            </p>
          </template>
          <template v-else>
            <p class="modern-card__line modern-card__line--single">
              {{ simpleDetailLine }}
            </p>
            <p
              v-if="
                remarkText &&
                appearanceSetting.isSimpleShowRemark &&
                !shouldInlineRemarkInSecondLine
              "
              class="modern-card__line modern-card__line--single modern-card__line--subtle"
            >
              {{ remarkText }}
            </p>
          </template>
        </div>
      </div>
    </div>

    <div v-if="!appearanceSetting.isSimpleMode" class="modern-card__footer">
      <div class="modern-card__pills">
        <button
          type="button"
          class="card-btn card-btn--primary"
          :class="{ 'is-copied': isCopied }"
          @pointerdown.stop
          @click.stop="onClickPrimaryAction"
        >
          <font-awesome-icon :icon="primaryActionIcon" />
          <span>{{ primaryActionLabel }}</span>
        </button>

        <button
          type="button"
          class="card-btn card-btn--secondary"
          @pointerdown.stop
          @click.stop="onClickEdit"
        >
          <font-awesome-icon icon="fa-solid fa-pen-nib" />
          <span>{{ t("cardActions.edit") }}</span>
        </button>
      </div>

      <div class="modern-card__tools">
        <button
          type="button"
          class="card-tool-btn"
          :title="t('cardActions.preview')"
          :aria-label="t('cardActions.preview')"
          @pointerdown.stop
          @click.stop="previewFile"
        >
          <font-awesome-icon icon="fa-solid fa-eye" />
        </button>

        <button
          type="button"
          class="card-tool-btn card-tool-btn--danger"
          :title="t('cardActions.delete')"
          :aria-label="t('cardActions.delete')"
          @pointerdown.stop
          @click.stop="onClickDelete"
        >
          <font-awesome-icon icon="fa-solid fa-trash-can" />
        </button>
      </div>
    </div>
  </div>

  <FilePreview
    v-if="filePreviewIsVisible"
    :name="name"
    :previewData="previewData"
    :show-refresh="true"
    @closePreview="closePreview"
    @refresh="refreshPreview"
  />
</template>

<script lang="ts" setup>
import { Toast } from "@nutui/nutui";
import { storeToRefs } from "pinia";
import { computed, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";

import { useFilesApi } from "@/api/files";
import { useSubsApi } from "@/api/subs";
import clashmetaIcon from "@/assets/icons/clashmeta_color.png";
import logoIcon from "@/assets/icons/logo.png";
import logoRedIcon from "@/assets/icons/logo-red.png";
import { useBackend } from "@/hooks/useBackend";
import { useHostAPI } from "@/hooks/useHostAPI";
import { usePopupRoute } from "@/hooks/usePopupRoute";
import { useAppNotifyStore } from "@/store/appNotify";
import { useGlobalStore } from "@/store/global";
import { useSettingsStore } from "@/store/settings";
import { useSubsStore } from "@/store/subs";
import { copyText } from "@/utils/clipboard";
import { openDeleteDialog } from "@/utils/deleteDialog";
import { isMihomoConfigFileType } from "@/utils/fileType";
import { createGithubProxyUrlRewriter } from "@/utils/githubProxy";
import { resolveImageFit } from "@/utils/iconFit";
import { formatPreviewError } from "@/utils/previewError";
import {
  findActiveShareBySource,
  getSharePublicUrl,
} from "@/utils/share";
import FilePreview from "@/views/FilePreview.vue";

const { t } = useI18n();
const { env } = useBackend();

const props = defineProps<{
  type: "sub" | "collection" | "file";
  file?: any;
  sub?: Sub;
  collection?: Collection;
  disabled?: boolean;
  isDualColumn?: boolean;
}>();

const emit = defineEmits(["share"]);

let scrollTop = 0;
const filePreviewIsVisible = ref(false);
usePopupRoute(filePreviewIsVisible);
const previewData = ref();

const router = useRouter();
const route = useRoute();
const globalStore = useGlobalStore();
const settingsStore = useSettingsStore();
const subsStore = useSubsStore();
const subsApi = useSubsApi();
const filesApi = useFilesApi();
const { appearanceSetting, githubProxy, githubProxyRegex } =
  storeToRefs(settingsStore);
const { showNotify } = useAppNotifyStore();
const { currentUrl: host, currentShareBaseUrl } = useHostAPI();

const isCopied = ref(false);
let copyResetTimer: ReturnType<typeof setTimeout> | null = null;
onBeforeUnmount(() => {
  if (copyResetTimer) clearTimeout(copyResetTimer);
});

const displayName =
  props[props.type].displayName ||
  props[props.type]["display-name"] ||
  props[props.type].name;

const name = props[props.type].name;
const tag = props[props.type].tag;
const hasTags = computed(() => Array.isArray(tag) && tag.length > 0);
const remark = props[props.type].remark;
const remarkText = computed(() => remark || "");

const shouldInlineRemarkInSecondLine = computed(() => {
  return Boolean(
    props.isDualColumn &&
      appearanceSetting.value.isSimpleMode &&
      remarkText.value &&
      appearanceSetting.value.isSimpleShowRemark,
  );
});

const isMihomoFile = computed(() => isMihomoConfigFileType(props.file?.type));
const icon = computed(() => {
  if (isMihomoFile.value) return clashmetaIcon;
  return appearanceSetting.value.isDefaultIcon ? logoIcon : logoRedIcon;
});
const avatarSize = computed(() => {
  if (appearanceSetting.value.isSimpleMode) return "36";
  return props.isDualColumn ? "40" : "44";
});
const itemPadding = computed(() => {
  if (appearanceSetting.value.isSimpleMode) return "10px 12px";
  return props.isDualColumn ? "13px 14px" : "15px 16px";
});
const githubUrlRewriter = computed(() => {
  return createGithubProxyUrlRewriter(githubProxy.value, githubProxyRegex.value);
});
const rewriteGithubUrl = (url?: string | null) => {
  return githubUrlRewriter.value(url);
};
const isIconColor = computed(() => {
  return props.file?.isIconColor !== false;
});
const iconFit = computed(() => {
  return resolveImageFit(props.file?.iconFit, appearanceSetting.value.iconFit);
});

const flow = computed(() => {
  if (isMihomoFile.value) return t("filePage.type.mihomoConfig");
  if (props.file?.source === "remote") return t("filePage.source.remote");
  return t("filePage.source.local");
});

const simpleDetailLine = computed(() => {
  if (!shouldInlineRemarkInSecondLine.value) {
    return flow.value;
  }
  return [flow.value, remarkText.value].filter(Boolean).join(" · ");
});

const shareBtnVisible = computed(() => {
  return Boolean(env.value?.feature?.share);
});
const secretPath = computed(() => {
  return env.value?.meta?.node?.env?.SUB_STORE_FRONTEND_BACKEND_PATH || "";
});
const activeShare = computed(() => {
  if (!shareBtnVisible.value) return null;
  return findActiveShareBySource(subsStore.shares, "file", name);
});
const activeShareUrl = computed(() => {
  if (!activeShare.value?.token) return "";
  try {
    return getSharePublicUrl({
      host: host.value,
      shareBaseUrl: currentShareBaseUrl.value,
      secretPath: secretPath.value,
      type: "file",
      name,
      token: activeShare.value.token,
    });
  } catch {
    return "";
  }
});
const hasActiveShare = computed(() => Boolean(activeShareUrl.value));
const primaryActionMode = computed<"copyShare" | "createShare" | "copy">(() => {
  if (!shareBtnVisible.value) return "copy";
  return hasActiveShare.value ? "copyShare" : "createShare";
});
const primaryActionLabel = computed(() => {
  if (isCopied.value) return t("cardActions.copied");
  if (primaryActionMode.value === "copyShare") return t("cardActions.copyShare");
  if (primaryActionMode.value === "createShare") {
    return t("cardActions.createShare");
  }
  return t("cardActions.copy");
});
const primaryActionIcon = computed(() => {
  if (isCopied.value) return "fa-solid fa-check";
  if (primaryActionMode.value === "createShare") return "fa-solid fa-share-nodes";
  return "fa-solid fa-clone";
});

const closePreview = () => {
  document.querySelector("html").style["overflow-y"] = "";
  document.querySelector("html").style.height = "";
  document.body.style.height = "";
  document.body.style["overflow-y"] = "";
  (document.querySelector("#app") as HTMLElement).style["overflow-y"] = "";
  (document.querySelector("#app") as HTMLElement).style.height = "";

  filePreviewIsVisible.value = false;

  window.scrollTo({
    top: scrollTop,
    behavior: "instant" as any,
  });

  router.back();
};

const doPreview = async (fileData: any) => {
  Toast.loading("生成中...", { id: "compare", cover: true, duration: 1500 });
  try {
    const res = await subsApi.compareSub("file", fileData);
    if (res?.data?.status === "success") {
      previewData.value = res.data.data;
    } else {
      previewData.value = { processed: formatPreviewError(res) };
    }
  } catch (e) {
    console.error(e);
    previewData.value = { processed: formatPreviewError(e) };
  }
  Toast.hide("compare");
};

const openPreviewPanel = () => {
  scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
  globalStore.setSavedPositions(route.path, { left: 0, top: scrollTop });

  document.querySelector("html").style["overflow-y"] = "hidden";
  document.querySelector("html").style.height = "100%";
  document.body.style.height = "100%";
  document.body.style["overflow-y"] = "hidden";
  (document.querySelector("#app") as HTMLElement).style["overflow-y"] = "hidden";
  (document.querySelector("#app") as HTMLElement).style.height = "100%";

  filePreviewIsVisible.value = true;
};

const previewFile = async () => {
  await doPreview(props.file);
  openPreviewPanel();
};

const refreshPreview = async () => {
  try {
    const fileRes = await filesApi.getWholeFile(name);
    const latestFile =
      (fileRes?.data?.status === "success" ? fileRes.data.data : null) ??
      props.file;
    await doPreview(latestFile);
    subsStore.setOneData("files", name, latestFile);
  } catch (e) {
    console.error(e);
    previewData.value = { processed: formatPreviewError(e) };
    Toast.hide("compare");
  }
};

const handleContentClick = (event: MouseEvent) => {
  if (props.disabled) return;
  event.stopPropagation();
  previewFile();
};

const onDeleteConfirm = async () => {
  await subsStore.deleteFile(name);
};

const onClickEdit = () => {
  router.push(`/edit/${props.type}s/${encodeURIComponent(name)}`);
};

const onClickDelete = () => {
  openDeleteDialog({
    title: t("subPage.deleteSub.title"),
    content: t("subPage.deleteSub.desc", { displayName }),
    cancelText: t("subPage.deleteSub.btn.cancel"),
    confirmText: t("subPage.deleteSub.btn.confirm"),
    onConfirm: () => onDeleteConfirm(),
  });
};

const onClickShareLink = async () => {
  emit("share", props.file, props.type);
};

const markCopied = () => {
  isCopied.value = true;
  if (copyResetTimer) clearTimeout(copyResetTimer);
  copyResetTimer = setTimeout(() => {
    isCopied.value = false;
  }, 1500);
};

const onClickPrimaryAction = async () => {
  if (primaryActionMode.value === "createShare") {
    await onClickShareLink();
    return;
  }
  if (primaryActionMode.value === "copyShare") {
    try {
      await copyText(activeShareUrl.value);
      markCopied();
      showNotify({ title: t("sharePage.copyShare.succeedNotify") });
    } catch (error) {
      Toast.fail(
        t("filePage.copyNotify.failed", { e: error?.message ?? String(error) }),
      );
    }
    return;
  }

  const path = `/api/file/${encodeURIComponent(name)}`;
  const url = `${host.value}${path}`;

  try {
    await copyText(url);
    markCopied();
    showNotify({ title: t("filePage.copyNotify.succeed", { path }) });
  } catch (error) {
    Toast.fail(
      t("filePage.copyNotify.failed", { e: error?.message ?? String(error) }),
    );
  }
};
</script>

<style lang="scss" scoped>
@import "@/assets/styles/modern-card.scss";
</style>
