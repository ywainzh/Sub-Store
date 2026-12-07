<template>
  <div
    class="modern-card sub-item-wrapper"
    :class="{
      'is-dual-column': props.isDualColumn,
      'is-simple': appearanceSetting.isSimpleMode,
      'is-paused': hasAvailability && availability && !availability.active,
      disabled: props.disabled,
    }"
    :style="{ padding: itemPadding, '--icon-fit': iconFit }"
    @click="handleContentClick"
  >
    <div class="modern-card__body">
      <div
        v-if="appearanceSetting.isShowIcon"
        class="modern-card__avatar"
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

          <template v-if="!appearanceSetting.isSimpleMode">
            <div v-if="hasAvailability" class="modern-card__status">
              <span
                class="modern-card__badge modern-card__badge--dot"
                :class="
                  availability?.active
                    ? 'modern-card__badge--success'
                    : 'modern-card__badge--muted'
                "
                :title="availabilityCheckedAt"
                aria-live="polite"
              >
                {{ availabilityLabel }}
                <span
                  v-if="availability?.partial"
                  class="modern-card__badge-sub"
                >
                  · {{ availability.availableSources }}/{{ availability.sourceCount }}
                </span>
              </span>
              <StateSwitch
                :model-value="
                  availability?.active ?? props[props.type].enabled !== false
                "
                :label="t('availability.switchLabel', { name: displayName })"
                :loading="availabilityBusy"
                :disabled="!availability"
                @update:model-value="onToggleAvailability"
              />
            </div>
          </template>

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
              v-if="props.type === 'sub' && appearanceSetting.isSimpleReicon"
              type="button"
              class="card-tool-btn card-tool-btn--compact"
              :class="{ 'is-spinning': availabilityBusy }"
              :disabled="availabilityBusy"
              :title="t('cardActions.refresh')"
              :aria-label="t('cardActions.refresh')"
              @pointerdown.stop
              @click.stop="onClickRefresh"
            >
              <font-awesome-icon icon="fa-solid fa-arrow-rotate-right" />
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
            <StateSwitch
              v-if="hasAvailability"
              :model-value="
                availability?.active ?? props[props.type].enabled !== false
              "
              :label="t('availability.switchLabel', { name: displayName })"
              :loading="availabilityBusy"
              :disabled="!availability"
              @update:model-value="onToggleAvailability"
            />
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
            <template v-if="isDualNonSimpleMode">
              <p
                v-if="nonSimplePrimaryLine"
                class="modern-card__line modern-card__line--single"
                :title="nonSimpleLineTitle || nonSimplePrimaryLine"
              >
                {{ nonSimplePrimaryLine }}
              </p>
              <p
                v-if="nonSimpleSecondLine"
                class="modern-card__line modern-card__line--single modern-card__line--subtle"
                :title="nonSimpleLineTitle || nonSimpleSecondLine"
              >
                {{ nonSimpleSecondLine }}
              </p>
            </template>
            <template v-else>
              <template v-if="type === 'sub'">
                <p
                  v-if="typeof flow === 'string'"
                  class="modern-card__line"
                >
                  {{ flow }}
                </p>
                <template v-else-if="typeof flow === 'object'">
                  <p
                    v-if="flow.firstLine"
                    class="modern-card__line"
                    :title="flow.planName"
                  >
                    {{ flow.firstLine }}
                  </p>
                  <p
                    v-if="flow.secondLine"
                    class="modern-card__line modern-card__line--subtle"
                    :title="flow.planName"
                  >
                    {{ flow.secondLine }}
                  </p>
                </template>
              </template>
              <p
                v-else-if="type === 'collection'"
                class="modern-card__line"
              >
                {{ collectionDetail }}
              </p>
              <p
                v-if="remarkText"
                class="modern-card__line modern-card__line--subtle"
              >
                {{ remarkText }}
              </p>
            </template>
          </template>

          <template v-else>
            <p
              v-if="type === 'sub' && simpleSubDetailLine"
              class="modern-card__line modern-card__line--single"
              :title="typeof flow === 'object' ? flow.planName : undefined"
            >
              {{ simpleSubDetailLine }}
            </p>
            <p
              v-else-if="type === 'collection' && simpleCollectionDetailLine"
              class="modern-card__line modern-card__line--single"
            >
              {{ simpleCollectionDetailLine }}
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

          <p
            v-if="collectionFlowDetail"
            class="modern-card__line modern-card__line--single modern-card__line--subtle collection-flow-detail"
            :title="collectionFlowDetail"
          >
            {{ collectionFlowDetail }}
          </p>
        </div>

        <div
          v-if="showFlowProgressBar"
          class="modern-card__progress"
          :aria-label="`${flowProgressPercent}%`"
        >
          <div class="modern-card__progress-track">
            <div
              class="modern-card__progress-fill"
              :style="{ width: `${flowProgressPercent}%` }"
            />
          </div>
          <span class="modern-card__progress-pct">{{ flowProgressPercent }}%</span>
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
          v-if="props.type === 'sub'"
          type="button"
          class="card-tool-btn"
          :class="{ 'is-spinning': availabilityBusy }"
          :disabled="availabilityBusy"
          :title="hasAvailability ? t('availability.check') : t('cardActions.refresh')"
          :aria-label="hasAvailability ? t('availability.check') : t('cardActions.refresh')"
          @pointerdown.stop
          @click.stop="onClickRefresh"
        >
          <font-awesome-icon icon="fa-solid fa-arrow-rotate-right" />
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
</template>

<script lang="ts" setup>
import { Dialog, Toast } from "@nutui/nutui";
import dayjs from "dayjs";
import { storeToRefs } from "pinia";
import { computed, createVNode, onBeforeUnmount, ref, toRaw } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

import { useSubsApi } from "@/api/subs";
import logoIcon from "@/assets/icons/logo.png";
import logoRedIcon from "@/assets/icons/logo-red.png";
import PreviewPanel from "@/components/PreviewPanel.vue";
import StateSwitch from "@/components/StateSwitch.vue";
import { useBackend } from "@/hooks/useBackend";
import { useHostAPI } from "@/hooks/useHostAPI";
import { useAppNotifyStore } from "@/store/appNotify";
import { useGlobalStore } from "@/store/global";
import { useSettingsStore } from "@/store/settings";
import { useSubsStore } from "@/store/subs";
import { copyText } from "@/utils/clipboard";
import { openDeleteDialog } from "@/utils/deleteDialog";
import { getString } from "@/utils/flowTransfer";
import { createGithubProxyUrlRewriter } from "@/utils/githubProxy";
import { resolveImageFit } from "@/utils/iconFit";
import { isValidResourceName } from "@/utils/resourceName";
import {
  findActiveShareBySource,
  getSharePublicUrl,
} from "@/utils/share";

const props = defineProps<{
  type: "sub" | "collection";
  sub?: Sub;
  collection?: Collection;
  disabled?: boolean;
  isDualColumn?: boolean;
}>();
const emit = defineEmits(["update:visible", "share"]);

const { t } = useI18n();
const { env } = useBackend();
const router = useRouter();
const globalStore = useGlobalStore();
const subsStore = useSubsStore();
const subsApi = useSubsApi();
const settingsStore = useSettingsStore();
const { appearanceSetting, githubProxy, githubProxyRegex } =
  storeToRefs(settingsStore);
const { isFlowFetching } = storeToRefs(globalStore);
const { showNotify } = useAppNotifyStore();
const { currentUrl: host, currentShareBaseUrl } = useHostAPI();

const hasAvailability = computed(
  () => !!env.value.feature?.subscriptionAvailability,
);
const availabilityBusy = ref(false);
const availability = computed(() =>
  (props.type === "sub"
    ? subsStore.subscriptionStatuses
    : subsStore.collectionStatuses
  ).find((item) => item.name === props[props.type].name),
);
const availabilityLabel = computed(() =>
  t(
    `availability.${
      availability.value?.active
        ? "enabled"
        : availability.value?.reason || "unchecked"
    }`,
  ),
);
const availabilityCheckedAt = computed(() => {
  const status = availability.value;
  return status?.checkedAt
    ? t("availability.checked", {
        time: dayjs(status.checkedAt).format("MM-DD HH:mm"),
      })
    : t("availability.unchecked");
});

const onToggleAvailability = async (enabled: boolean) => {
  if (availabilityBusy.value) return;
  availabilityBusy.value = true;
  try {
    const result = await subsStore.setAvailability(
      props.type,
      props[props.type].name,
      enabled,
    );
    showNotify({
      title: t(
        `availability.${result?.active ? "enabled" : result?.reason || "empty"}`,
      ),
    });
  } catch {
    showNotify({ type: "danger", title: t("availability.changeFailed") });
  } finally {
    availabilityBusy.value = false;
  }
};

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
const isDualNonSimpleMode = computed(() => {
  return Boolean(props.isDualColumn && !appearanceSetting.value.isSimpleMode);
});
const { flows } = storeToRefs(subsStore);

const icon = computed(() => {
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
  return props[props.type].isIconColor !== false;
});
const iconFit = computed(() => {
  return resolveImageFit(
    props[props.type].iconFit,
    appearanceSetting.value.iconFit,
  );
});

const collectionDetail = computed(() => {
  const nameList = props?.collection?.subscriptions || [];
  const subTags = props?.collection?.subscriptionTags || [];
  if (nameList.length === 0 && subTags.length === 0) {
    return t("subPage.collectionItem.noSub");
  } else {
    const displayNameList = nameList.map((subName) => {
      const sub = subsStore.getOneSub(subName);
      return (
        sub?.displayName ||
        sub?.["display-name"] ||
        sub?.name ||
        `${subName}(🚫)`
      );
    });
    if (nameList.length === 0) {
      return `${t("subPage.collectionItem.containTag")}: ${subTags.join(", ")}`;
    }
    if (subTags.length === 0) {
      return `${t("subPage.collectionItem.contain")}: ${displayNameList.join(
        ", ",
      )}`;
    }
    return `${t("subPage.collectionItem.containTag")}: ${subTags.join(
      ", ",
    )} | ${t("subPage.collectionItem.contain")}: ${displayNameList.join(", ")}`;
  }
});

const appendRemarkToSimpleDetailLine = (value: string) => {
  if (!shouldInlineRemarkInSecondLine.value) {
    return value;
  }
  return [value, remarkText.value].filter(Boolean).join(" · ");
};
const simpleCollectionDetailLine = computed(() => {
  return appendRemarkToSimpleDetailLine(collectionDetail.value);
});

const flowSub = computed(() => {
  if (props.type === "sub") return props.sub;
  if (
    !hasAvailability.value ||
    props.collection?.noFlow ||
    props.collection?.firstSubFlow === false
  ) {
    return;
  }
  return subsStore.getOneSub(availability.value?.firstAvailable);
});

const flow = computed(() => {
  const sub = flowSub.value;
  if (sub) {
    if (sub.noFlow) {
      return {
        firstLine: t("subPage.subItem.noFlow"),
        secondLine: ``,
      };
    }
    const urlList = Object.keys(flows.value);
    const localOnly =
      sub.source === "local" &&
      !["localFirst", "remoteFirst"].includes(sub.mergeSources);
    if (localOnly && !sub.subUserinfo) return t("subPage.subItem.local");
    if (isFlowFetching.value && !urlList.includes(sub.url))
      return t("subPage.subItem.loading");

    const target = toRaw(flows.value[sub.url] || flows.value[sub.name]);
    const status = subsStore.subscriptionStatuses.find(
      (item) => item.name === sub.name,
    );
    const observed = (
      status?.sources.find((item) => item.active) || status?.sources[0]
    )?.flow;
    if (observed && !observed.usage && observed.expires) {
      return {
        firstLine: t("subPage.subItem.noFlowInfo"),
        secondLine: `${t("subPage.subItem.expires")}: ${dayjs
          .unix(observed.expires)
          .format("YYYY-MM-DD HH:mm")}`,
      };
    }
    if (!target) {
      return {
        firstLine: t("subPage.subItem.noRecord"),
        secondLine: ``,
      };
    }
    if (!target?.status) {
      return {
        firstLine: t("subPage.subItem.flowError"),
        secondLine: ``,
      };
    }

    if (target.status === "noFlow") {
      return {
        firstLine: t("subPage.subItem.noFlow"),
        secondLine: ``,
      };
    } else if (target.status === "success" && target.data?.usage) {
      let {
        planName,
        appUrl,
        remainingDays,
        expires,
        total,
        usage: { upload, download },
      } = target.data;
      if (target.hideExpire) expires = undefined;
      let progress = 0;
      try {
        progress = 1 - (upload + download) / total;
        progress = Number.parseFloat(progress.toFixed(2));
      } catch (e) {}
      if (!(progress > 0)) {
        progress = 0;
      }
      let secondLine: string;
      if (appearanceSetting.value.isSimpleMode) {
        secondLine = remainingDays
          ? `${remainingDays}${t("subPage.subItem.remainingDaysUnit")}`
          : "";
        const expiresInfo = !expires
          ? ""
          : `${dayjs.unix(expires).format("YYYY-MM-DD HH:mm")}`;
        if (expiresInfo) {
          secondLine = secondLine
            ? `${secondLine} | ${expiresInfo}`
            : expiresInfo;
        }
        return {
          planName,
          appUrl,
          firstLine: `${getString(
            target.showRemaining
              ? total - upload - download
              : upload + download,
            total,
            "B",
          )}`,
          secondLine,
          progress,
        };
      } else {
        secondLine = remainingDays
          ? `${t("subPage.subItem.remainingDays")}: ${remainingDays}${t(
              "subPage.subItem.remainingDaysUnit",
            )}`
          : "";
        let expiresInfo = !expires
          ? t("subPage.subItem.noExpiresInfo")
          : `${t("subPage.subItem.expires")}: ${dayjs
              .unix(expires)
              .format("YYYY-MM-DD HH:mm")}`;
        if (target.hideExpire) {
          expiresInfo = "";
        }
        if (expiresInfo) {
          secondLine = secondLine
            ? `${secondLine} | ${expiresInfo}`
            : expiresInfo;
        }
        return {
          planName,
          appUrl,
          firstLine: `${t(
            target.showRemaining
              ? "subPage.subItem.showRemainingFlow"
              : "subPage.subItem.flow",
          )}: ${getString(
            target.showRemaining
              ? total - upload - download
              : upload + download,
            total,
            "B",
          )}`,
          secondLine,
          progress,
        };
      }
    } else if (target?.status === "failed") {
      if (target.error.code === "NO_FLOW_INFO") {
        return {
          firstLine: t("subPage.subItem.noFlowInfo"),
          secondLine: ``,
        };
      } else {
        return {
          firstLine: `⚠️ ${target.error?.type}`,
          secondLine: `${target.error?.message}`,
        };
      }
    }
    return {
      firstLine: t("subPage.subItem.noFlowInfo"),
      secondLine: ``,
    };
  }
});

const showFlowProgressBar = computed(() => {
  return (
    !appearanceSetting.value.isSimpleMode &&
    appearanceSetting.value.subProgressStyle !== "hidden" &&
    typeof flow.value === "object" &&
    typeof flow.value.progress === "number"
  );
});
const flowProgressPercent = computed(() => {
  if (typeof flow.value !== "object" || typeof flow.value.progress !== "number") {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round(flow.value.progress * 100)));
});

const collectionFlowDetail = computed(() => {
  if (
    props.type !== "collection" ||
    !flowSub.value ||
    typeof flow.value !== "object" ||
    !("progress" in flow.value)
  ) {
    return "";
  }
  const source = flowSub.value.displayName || flowSub.value.name;
  return [
    t("availability.flowSource", { name: source }),
    flow.value.firstLine,
    flow.value.secondLine,
  ]
    .filter(Boolean)
    .join(" · ");
});

const simpleSubDetailLine = computed(() => {
  if (props.type !== "sub" || !flow.value) {
    return "";
  }
  if (typeof flow.value === "string") {
    return appendRemarkToSimpleDetailLine(flow.value);
  }
  const baseLine = flow.value.secondLine
    ? `${flow.value.firstLine} · ${flow.value.secondLine}`
    : flow.value.firstLine;
  return appendRemarkToSimpleDetailLine(baseLine);
});

const nonSimpleLineTitle = computed(() => {
  return props.type === "sub" && typeof flow.value === "object"
    ? flow.value.planName
    : undefined;
});
const nonSimplePrimaryLine = computed(() => {
  if (props.type === "collection") {
    return collectionDetail.value;
  }
  if (!flow.value) return "";
  if (typeof flow.value === "string") {
    return flow.value;
  }
  return flow.value.firstLine;
});
const nonSimpleSecondLine = computed(() => {
  if (props.type === "collection" || !flow.value || typeof flow.value === "string") {
    return remarkText.value;
  }
  return [flow.value.secondLine, remarkText.value].filter(Boolean).join(" · ");
});

const shareBtnVisible = computed(() => {
  return Boolean(env.value?.feature?.share);
});
const secretPath = computed(() => {
  return env.value?.meta?.node?.env?.SUB_STORE_FRONTEND_BACKEND_PATH || "";
});
const shareSourceType = computed<"sub" | "col">(() =>
  props.type === "collection" ? "col" : "sub",
);
const activeShare = computed(() => {
  if (!shareBtnVisible.value) return null;
  return findActiveShareBySource(subsStore.shares, shareSourceType.value, name);
});
const activeShareUrl = computed(() => {
  if (!activeShare.value?.token) return "";
  try {
    return getSharePublicUrl({
      host: host.value,
      shareBaseUrl: currentShareBaseUrl.value,
      secretPath: secretPath.value,
      type: shareSourceType.value,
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

const handleContentClick = (event: MouseEvent) => {
  if (props.disabled) return;
  event.stopPropagation();
  openPreviewPanel();
};

const openPreviewPanel = () => {
  const previewProps: Record<string, any> = {
    name,
    displayName,
    type: hasActiveShare.value ? "share" : props.type,
    general: t("subPage.panel.general"),
    notify: t(
      `subPage.copyNotify.${
        hasActiveShare.value || shareBtnVisible.value
          ? "succeedWithShare"
          : "succeed"
      }`,
    ),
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
  };
  if (hasActiveShare.value) {
    previewProps.url = activeShareUrl.value;
  }

  Dialog({
    title: t("subPage.previewTitle"),
    content: createVNode(PreviewPanel, previewProps),
    popClass: "auto-dialog",
    // @ts-ignore
    closeOnClickOverlay: true,
    noOkBtn: true,
    noCancelBtn: true,
    closeOnPopstate: true,
    lockScroll: false,
  });
};

const onDeleteConfirm = async () => {
  if (!isValidResourceName(name)) return;
  await subsStore.deleteSub(props.type, name);
};

const onClickShareLink = async () => {
  const type = props.type;
  const data = props.type === "sub" ? props.sub : props.collection;
  emit("share", data, type);
};

const onClickEdit = () => {
  router.push(`/edit/${props.type}s/${encodeURIComponent(name)}`);
};

const onClickDelete = () => {
  if (!isValidResourceName(name)) return;
  openDeleteDialog({
    title: t("subPage.deleteSub.title"),
    content: t("subPage.deleteSub.desc", { displayName }),
    cancelText: t("subPage.deleteSub.btn.cancel"),
    confirmText: t("subPage.deleteSub.btn.confirm"),
    onConfirm: () => onDeleteConfirm(),
  });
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
        t("subPage.copyNotify.failed", { e: error?.message ?? String(error) }),
      );
    }
    return;
  }

  const url = `${host.value}/download/${
    props.type === "collection" ? "collection/" : ""
  }${encodeURIComponent(name)}`;

  try {
    await copyText(url);
    markCopied();
    showNotify({
      title: t("subPage.copyNotify.succeed"),
    });
  } catch (error) {
    Toast.fail(
      t("subPage.copyNotify.failed", { e: error?.message ?? String(error) }),
    );
  }
};

const onClickRefresh = async () => {
  if (availabilityBusy.value) return;
  availabilityBusy.value = true;
  Toast.loading(t("globalNotify.refresh.loading"), {
    cover: true,
    id: "refresh",
  });
  try {
    const status = hasAvailability.value
      ? await subsStore.checkAvailability(name)
      : undefined;
    if (status?.active !== false) {
      const downloaded = await subsApi.downloadOne(name, { noCache: true });
      if (downloaded.status >= 400 || downloaded.data?.status === "failed") {
        throw new Error("Download failed");
      }
    }
    await refreshSubFlowsIfNeeded();
    if (hasAvailability.value) await subsStore.fetchStatuses();
    const unknown = status?.sources.some((source) =>
      ["error", "missing"].includes(source.checkState),
    );
    showNotify({
      title: unknown
        ? t("availability.unavailable")
        : status?.active === false
          ? t(`availability.${status.reason}`)
          : t("globalNotify.refresh.succeed"),
    });
  } catch {
    showNotify({ type: "danger", title: t("availability.checkFailed") });
  } finally {
    availabilityBusy.value = false;
    Toast.hide("refresh");
  }
};

const refreshSubFlowsIfNeeded = async () => {
  if (!props.sub) return;
  try {
    await subsStore.fetchFlows([props.sub]);
  } catch (e) {
    console.error(e);
  }
};
</script>

<style lang="scss" scoped>
@import "@/assets/styles/modern-card.scss";

.collection-flow-detail {
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
</style>
