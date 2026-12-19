<template>
  <div class="space-y-5" @click="openMenuKey = null">
    <!-- Topbar Actions -->
    <Teleport defer to="#topbar-actions">
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        title="刷新页面状态"
        aria-label="刷新页面状态"
        :disabled="refreshing || app.loading"
        @click="refreshPage"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': refreshing || app.loading }" />
        <span class="hidden sm:inline">{{ refreshing ? '刷新中…' : '刷新' }}</span>
      </button>
      <button
        type="button"
        class="btn btn-secondary btn-sm"
        title="检测远程订阅状态"
        :disabled="checkingAll || refreshing || remoteSubsCount === 0"
        @click="checkAllStatuses"
      >
        <Loader2 v-if="checkingAll" class="w-3.5 h-3.5 animate-spin" />
        <Activity v-else class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">{{ checkingAll ? '检测中…' : '检测状态' }}</span>
      </button>
      <RouterLink to="/subs/new" class="btn btn-primary btn-sm">
        <Plus class="w-4 h-4" />
        <span>新建订阅</span>
      </RouterLink>
    </Teleport>

    <!-- Unified Filter Bar -->
    <ResourceFilterBar
      :tabs="filterTabs"
      :active-tab="activeFilter"
      :search="keyword"
      search-placeholder="搜索订阅…"
      :view-mode="viewMode"
      facet-label="状态"
      :facet-value="statusFilter"
      :facet-options="statusFacetOptions"
      @update:active-tab="activeFilter = $event as 'all' | 'col' | 'sub'"
      @update:search="keyword = $event"
      @update:view-mode="viewMode = $event"
      @update:facet-value="statusFilter = $event as 'all' | 'enabled' | 'disabled'"
    />

    <!-- Loading -->
    <div
      v-if="app.loading && !app.initialized"
      class="panel h-52 flex items-center justify-center gap-2 text-sm text-slate-400"
    >
      <Loader2 class="w-4 h-4 animate-spin text-amber-400" />
      <span>加载中…</span>
    </div>

    <!-- Load Error -->
    <div
      v-else-if="!app.initialized && app.loadError"
      class="panel py-16 px-6 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div class="w-11 h-11 rounded-xl bg-rose-500/12 flex items-center justify-center text-rose-400">
        <AlertCircle class="w-5 h-5" />
      </div>
      <div class="text-sm text-slate-300">{{ app.loadError }}</div>
      <button type="button" class="btn btn-secondary btn-sm" :disabled="refreshing" @click="refreshPage">
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': refreshing }" />
        <span>重新加载</span>
      </button>
    </div>

    <!-- Empty -->
    <div
      v-else-if="filteredCollections.length === 0 && filteredSubs.length === 0"
      class="panel py-16 px-6 flex flex-col items-center justify-center gap-4 text-center"
    >
      <div class="w-11 h-11 rounded-xl bg-slate-400/10 flex items-center justify-center text-slate-500">
        <Rss class="w-5 h-5" />
      </div>
      <div class="text-sm text-slate-400">
        {{ keyword ? '没有匹配的订阅' : '暂无订阅' }}
      </div>
      <RouterLink v-if="!keyword" to="/subs/new" class="btn btn-primary btn-sm">
        <Plus class="w-4 h-4" />
        <span>新建订阅</span>
      </RouterLink>
    </div>

    <!-- CARD VIEW (Default) -->
    <div
      v-else-if="viewMode === 'card'"
      class="space-y-5 transition-opacity duration-150"
      :class="{ 'opacity-65 pointer-events-none': refreshing }"
    >
      <!-- Collections Section -->
      <section v-if="showCollections && filteredCollections.length > 0" class="space-y-3">
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-semibold text-slate-400">组合订阅</h2>
          <span class="font-mono-num text-xs text-slate-500">{{ filteredCollections.length }}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <article
            v-for="col in filteredCollections"
            :key="col.name"
            class="resource-card p-4 flex flex-col justify-between gap-3.5"
            :class="{ 'opacity-60': col.enabled === false }"
          >
            <div class="space-y-3">
              <!-- Card Header -->
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                  <div class="card-emblem emblem-emerald">
                    <Layers class="w-4 h-4" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <h3 class="text-[14.5px] font-semibold text-slate-100 truncate" :title="displayNameOf(col)">
                      {{ displayNameOf(col) }}
                    </h3>
                    <div class="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                      <span>组合订阅</span>
                      <span class="inline-flex items-center gap-1 font-mono-num" :title="collectionStatusTooltip(col)">
                        <span class="w-1.5 h-1.5 rounded-full" :class="collectionDotClass(col)" />
                        <span>{{ collectionMetaText(col) }}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Enable Switch -->
                <button
                  type="button"
                  role="switch"
                  :aria-checked="col.enabled !== false"
                  :disabled="togglingKey === `col:${col.name}`"
                  class="relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors cursor-pointer disabled:opacity-50 mt-0.5"
                  :class="
                    col.enabled !== false
                      ? 'bg-emerald-500/25 border-emerald-500/45'
                      : 'bg-slate-800 border-slate-600/40'
                  "
                  :title="col.enabled !== false ? '已启用' : '已停用'"
                  @click="toggleCollectionEnabled(col)"
                >
                  <span
                    class="pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-transform mt-[2px]"
                    :class="
                      col.enabled !== false
                        ? 'translate-x-[18px] bg-emerald-400'
                        : 'translate-x-[2px] bg-slate-500'
                    "
                  />
                </button>
              </div>

              <p v-if="col.remark" class="text-xs text-slate-400 truncate">{{ col.remark }}</p>

              <!-- Fixed-height Availability Progress Well -->
              <div class="card-well px-3 py-2.5 space-y-2">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-mono-num text-slate-300 truncate">
                    {{ collectionProgress(col).label }}
                  </span>
                  <span class="font-mono-num text-slate-400 shrink-0">
                    {{ collectionProgress(col).right }}
                  </span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="collectionProgress(col).barClass"
                    :style="{ width: `${collectionProgress(col).percent}%` }"
                  />
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div class="pt-3 border-t border-slate-400/10 flex items-center justify-between gap-2">
              <span class="font-mono-num text-[11px] text-slate-500 truncate">
                {{ (col.subscriptions || []).length }} 条订阅
              </span>

              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  @click="openColPreview(col)"
                >
                  <Eye class="w-3.5 h-3.5" />
                  <span>预览</span>
                </button>
                <RouterLink
                  :to="`/subs/edit/col/${encodeURIComponent(col.name)}`"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                >
                  <Pencil class="w-3.5 h-3.5" />
                  <span>编辑</span>
                </RouterLink>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  :class="shareCountOf('col', col.name) > 0 ? 'text-amber-300 hover:text-amber-200' : ''"
                  @click="handleShareAction('col', col.name)"
                >
                  <Share2 class="w-3.5 h-3.5" />
                  <span>分享</span>
                  <span
                    v-if="shareCountOf('col', col.name) > 0"
                    class="font-mono-num text-[11px] px-1 rounded bg-amber-500/15 text-amber-300"
                  >
                    {{ shareCountOf('col', col.name) }}
                  </span>
                </button>

                <div class="relative" @click.stop>
                  <button
                    type="button"
                    class="btn btn-ghost btn-icon"
                    aria-label="更多"
                    @click="toggleMenu(`col:${col.name}`)"
                  >
                    <MoreHorizontal class="w-4 h-4" />
                  </button>
                  <div
                    v-if="openMenuKey === `col:${col.name}`"
                    class="absolute right-0 bottom-full mb-1.5 z-40 w-36 rounded-lg bg-[#162036] border border-slate-400/20 shadow-xl py-1 text-xs"
                  >
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                      @click="openCreateShare('col', col.name)"
                    >
                      <Plus class="w-3.5 h-3.5 text-amber-400" />
                      <span>新建分享</span>
                    </button>
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                      @click="copyInternalUrl('col', col.name)"
                    >
                      <Copy class="w-3.5 h-3.5 text-slate-400" />
                      <span>复制内部链接</span>
                    </button>
                    <div class="my-1 border-t border-slate-400/10" />
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                      @click="requestDelete('col', col.name, displayNameOf(col))"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                      <span>删除</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Single Subscriptions Section -->
      <section v-if="showSubs && filteredSubs.length > 0" class="space-y-3">
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-semibold text-slate-400">单条订阅</h2>
          <span class="font-mono-num text-xs text-slate-500">{{ filteredSubs.length }}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <article
            v-for="sub in filteredSubs"
            :key="sub.name"
            class="resource-card p-4 flex flex-col justify-between gap-3.5"
            :class="{ 'opacity-60': sub.enabled === false }"
          >
            <div class="space-y-3.5">
              <!-- Card Header -->
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                  <div class="card-emblem" :class="sub.source === 'local' ? 'emblem-amber' : 'emblem-sky'">
                    <Server v-if="sub.source === 'local'" class="w-4 h-4" />
                    <Globe v-else class="w-4 h-4" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <h3 class="text-[14.5px] font-semibold text-slate-100 truncate" :title="displayNameOf(sub)">
                      {{ displayNameOf(sub) }}
                    </h3>
                    <div class="mt-0.5 flex items-center gap-2 text-xs">
                      <span class="text-slate-400">{{ sub.source === 'local' ? '本地节点' : '远程订阅' }}</span>
                      <button
                        type="button"
                        class="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.2 rounded transition-colors cursor-pointer"
                        :class="subStatusPillClass(sub)"
                        :title="subStatusTooltip(sub)"
                        :disabled="checkingMap[sub.name]"
                        @click="checkSingleSub(sub)"
                      >
                        <Loader2 v-if="checkingMap[sub.name]" class="w-3 h-3 animate-spin" />
                        <span v-else class="w-1.5 h-1.5 rounded-full" :class="subDotClass(sub)" />
                        <span>{{ subStatusText(sub) }}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Enable Switch -->
                <button
                  type="button"
                  role="switch"
                  :aria-checked="sub.enabled !== false"
                  :disabled="togglingKey === `sub:${sub.name}`"
                  class="relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors cursor-pointer disabled:opacity-50 mt-0.5"
                  :class="
                    sub.enabled !== false
                      ? 'bg-amber-500/25 border-amber-500/45'
                      : 'bg-slate-800 border-slate-600/40'
                  "
                  :title="sub.enabled !== false ? '已启用' : '已停用'"
                  @click="toggleSubEnabled(sub)"
                >
                  <span
                    class="pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-transform mt-[2px]"
                    :class="
                      sub.enabled !== false
                        ? 'translate-x-[18px] bg-amber-400'
                        : 'translate-x-[2px] bg-slate-500'
                    "
                  />
                </button>
              </div>

              <p v-if="sub.remark" class="text-xs text-slate-400 truncate">{{ sub.remark }}</p>

              <!-- Fixed-height Flow Progress Well (uniform across flow & non-flow cards) -->
              <div v-if="flowSummary(sub)" class="card-well px-3 py-2.5 space-y-2">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-mono-num text-slate-200 truncate">
                    {{ flowSummary(sub)!.usageText }}
                  </span>
                  <span class="font-mono-num text-slate-400 shrink-0">
                    {{ flowSummary(sub)!.rightText }}
                  </span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="flowBarClass(flowSummary(sub)!.percent ?? 0)"
                    :style="{
                      width:
                        flowSummary(sub)!.percent !== null
                          ? `${Math.min(100, Math.max(2, flowSummary(sub)!.percent!))}%`
                          : '100%',
                    }"
                  />
                </div>
              </div>

              <div v-else class="card-well px-3 py-2.5 space-y-2">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="text-slate-500">无流量信息</span>
                  <span class="font-mono-num text-slate-600">—</span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-700/40 overflow-hidden" />
              </div>
            </div>

            <!-- Footer -->
            <div class="pt-3 border-t border-slate-400/10 flex items-center justify-between gap-2">
              <span class="font-mono-num text-[11px] text-slate-500 truncate">
                {{
                  app.subStatuses[sub.name]?.checkedAt
                    ? formatShortTime(app.subStatuses[sub.name].checkedAt)
                    : sub.source === 'local'
                      ? '本地'
                      : '远程'
                }}
              </span>

              <div class="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  @click="openSubPreview(sub)"
                >
                  <Eye class="w-3.5 h-3.5" />
                  <span>预览</span>
                </button>
                <RouterLink
                  :to="`/subs/edit/sub/${encodeURIComponent(sub.name)}`"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                >
                  <Pencil class="w-3.5 h-3.5" />
                  <span>编辑</span>
                </RouterLink>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                  :class="shareCountOf('sub', sub.name) > 0 ? 'text-amber-300 hover:text-amber-200' : ''"
                  @click="handleShareAction('sub', sub.name)"
                >
                  <Share2 class="w-3.5 h-3.5" />
                  <span>分享</span>
                  <span
                    v-if="shareCountOf('sub', sub.name) > 0"
                    class="font-mono-num text-[11px] px-1 rounded bg-amber-500/15 text-amber-300"
                  >
                    {{ shareCountOf('sub', sub.name) }}
                  </span>
                </button>

                <div class="relative" @click.stop>
                  <button
                    type="button"
                    class="btn btn-ghost btn-icon"
                    aria-label="更多"
                    @click="toggleMenu(`sub:${sub.name}`)"
                  >
                    <MoreHorizontal class="w-4 h-4" />
                  </button>
                  <div
                    v-if="openMenuKey === `sub:${sub.name}`"
                    class="absolute right-0 bottom-full mb-1.5 z-40 w-36 rounded-lg bg-[#162036] border border-slate-400/20 shadow-xl py-1 text-xs"
                  >
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                      @click="checkSingleSub(sub)"
                    >
                      <RefreshCw class="w-3.5 h-3.5 text-emerald-400" />
                      <span>检测状态</span>
                    </button>
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                      @click="openCreateShare('sub', sub.name)"
                    >
                      <Plus class="w-3.5 h-3.5 text-amber-400" />
                      <span>新建分享</span>
                    </button>
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-slate-200 hover:bg-slate-400/10 flex items-center gap-2 cursor-pointer"
                      @click="copyInternalUrl('sub', sub.name)"
                    >
                      <Copy class="w-3.5 h-3.5 text-slate-400" />
                      <span>复制内部链接</span>
                    </button>
                    <div class="my-1 border-t border-slate-400/10" />
                    <button
                      type="button"
                      class="w-full px-3 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                      @click="requestDelete('sub', sub.name, displayNameOf(sub))"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                      <span>删除</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>

    <!-- TABLE VIEW -->
    <div
      v-else
      class="panel overflow-x-auto transition-opacity duration-150"
      :class="{ 'opacity-65 pointer-events-none': refreshing }"
    >
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-400/12 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-4 pr-2.5">名称</th>
            <th class="py-3 px-2.5 whitespace-nowrap">类型 / 状态</th>
            <th class="py-3 px-2.5">流量 / 概要</th>
            <th class="py-3 px-2.5 whitespace-nowrap">启用</th>
            <th class="py-3 pl-2.5 pr-4 text-right whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-400/10 text-sm">
          <!-- Collection rows -->
          <tr
            v-for="col in showCollections ? filteredCollections : []"
            :key="`t-col:${col.name}`"
            class="hover:bg-[#162038]/60 transition-colors"
            :class="{ 'opacity-60': col.enabled === false }"
          >
            <td class="py-3 pl-4 pr-2.5 max-w-[190px]">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="table-emblem emblem-emerald">
                  <Layers class="w-3.5 h-3.5" />
                </div>
                <span class="font-medium text-slate-100 truncate" :title="displayNameOf(col)">
                  {{ displayNameOf(col) }}
                </span>
              </div>
            </td>
            <td class="py-3 px-2.5 whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5 text-xs">
                <span class="px-1.5 py-0.5 rounded bg-emerald-500/14 text-emerald-300 text-[11px] font-medium">
                  组合
                </span>
                <span class="w-1.5 h-1.5 rounded-full" :class="collectionDotClass(col)" />
                <span class="font-mono-num text-slate-300">{{ collectionMetaText(col) }}</span>
              </div>
            </td>
            <td class="py-3 px-2.5 max-w-[180px] font-mono-num text-xs text-slate-400 truncate">
              {{ (col.subscriptions || []).length }} 条订阅
            </td>
            <td class="py-3 px-2.5 whitespace-nowrap">
              <button
                type="button"
                role="switch"
                :aria-checked="col.enabled !== false"
                :disabled="togglingKey === `col:${col.name}`"
                class="relative inline-flex h-5 w-9 rounded-full border transition-colors cursor-pointer disabled:opacity-50"
                :class="
                  col.enabled !== false
                    ? 'bg-emerald-500/25 border-emerald-500/45'
                    : 'bg-slate-800 border-slate-600/40'
                "
                @click="toggleCollectionEnabled(col)"
              >
                <span
                  class="pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-transform mt-[2px]"
                  :class="
                    col.enabled !== false
                      ? 'translate-x-[18px] bg-emerald-400'
                      : 'translate-x-[2px] bg-slate-500'
                  "
                />
              </button>
            </td>
            <td class="py-3 pl-2.5 pr-4 whitespace-nowrap">
              <div class="flex items-center justify-end gap-0.5">
                <button type="button" class="btn btn-ghost btn-sm px-2 py-1 text-xs" @click="openColPreview(col)">
                  <Eye class="w-3.5 h-3.5" />
                  <span>预览</span>
                </button>
                <RouterLink
                  :to="`/subs/edit/col/${encodeURIComponent(col.name)}`"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                >
                  <Pencil class="w-3.5 h-3.5" />
                  <span>编辑</span>
                </RouterLink>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon"
                  :class="shareCountOf('col', col.name) > 0 ? 'text-amber-300' : ''"
                  title="分享"
                  aria-label="分享"
                  @click="handleShareAction('col', col.name)"
                >
                  <Share2 class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon text-slate-400 hover:text-rose-400"
                  title="删除"
                  aria-label="删除"
                  @click="requestDelete('col', col.name, displayNameOf(col))"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>

          <!-- Single sub rows -->
          <tr
            v-for="sub in showSubs ? filteredSubs : []"
            :key="`t-sub:${sub.name}`"
            class="hover:bg-[#162038]/60 transition-colors"
            :class="{ 'opacity-60': sub.enabled === false }"
          >
            <td class="py-3 pl-4 pr-2.5 max-w-[190px]">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="table-emblem" :class="sub.source === 'local' ? 'emblem-amber' : 'emblem-sky'">
                  <Server v-if="sub.source === 'local'" class="w-3.5 h-3.5" />
                  <Globe v-else class="w-3.5 h-3.5" />
                </div>
                <span class="font-medium text-slate-100 truncate" :title="displayNameOf(sub)">
                  {{ displayNameOf(sub) }}
                </span>
              </div>
            </td>
            <td class="py-3 px-2.5 whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5 text-xs">
                <span class="px-1.5 py-0.5 rounded bg-amber-500/14 text-amber-300 text-[11px] font-medium">
                  {{ sub.source === 'local' ? '本地' : '远程' }}
                </span>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded cursor-pointer"
                  :class="subStatusPillClass(sub)"
                  :title="subStatusTooltip(sub)"
                  :disabled="checkingMap[sub.name]"
                  @click="checkSingleSub(sub)"
                >
                  <Loader2 v-if="checkingMap[sub.name]" class="w-3 h-3 animate-spin" />
                  <span v-else class="w-1.5 h-1.5 rounded-full" :class="subDotClass(sub)" />
                  <span>{{ subStatusText(sub) }}</span>
                </button>
              </div>
            </td>
            <td class="py-3 px-2.5 max-w-[190px]">
              <div v-if="flowSummary(sub)" class="space-y-1">
                <div class="font-mono-num text-xs text-slate-200 truncate">
                  {{ flowSummary(sub)!.usageText }}
                </div>
                <div v-if="flowSummary(sub)!.percent !== null" class="h-1 w-28 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    class="h-full rounded-full"
                    :class="flowBarClass(flowSummary(sub)!.percent!)"
                    :style="{ width: `${Math.min(100, Math.max(2, flowSummary(sub)!.percent!))}%` }"
                  />
                </div>
              </div>
              <span v-else class="font-mono-num text-xs text-slate-500">—</span>
            </td>
            <td class="py-3 px-2.5 whitespace-nowrap">
              <button
                type="button"
                role="switch"
                :aria-checked="sub.enabled !== false"
                :disabled="togglingKey === `sub:${sub.name}`"
                class="relative inline-flex h-5 w-9 rounded-full border transition-colors cursor-pointer disabled:opacity-50"
                :class="
                  sub.enabled !== false
                    ? 'bg-amber-500/25 border-amber-500/45'
                    : 'bg-slate-800 border-slate-600/40'
                "
                @click="toggleSubEnabled(sub)"
              >
                <span
                  class="pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-transform mt-[2px]"
                  :class="
                    sub.enabled !== false
                      ? 'translate-x-[18px] bg-amber-400'
                      : 'translate-x-[2px] bg-slate-500'
                  "
                />
              </button>
            </td>
            <td class="py-3 pl-2.5 pr-4 whitespace-nowrap">
              <div class="flex items-center justify-end gap-0.5">
                <button type="button" class="btn btn-ghost btn-sm px-2 py-1 text-xs" @click="openSubPreview(sub)">
                  <Eye class="w-3.5 h-3.5" />
                  <span>预览</span>
                </button>
                <RouterLink
                  :to="`/subs/edit/sub/${encodeURIComponent(sub.name)}`"
                  class="btn btn-ghost btn-sm px-2 py-1 text-xs"
                >
                  <Pencil class="w-3.5 h-3.5" />
                  <span>编辑</span>
                </RouterLink>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon"
                  :class="shareCountOf('sub', sub.name) > 0 ? 'text-amber-300' : ''"
                  title="分享"
                  aria-label="分享"
                  @click="handleShareAction('sub', sub.name)"
                >
                  <Share2 class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-icon text-slate-400 hover:text-rose-400"
                  title="删除"
                  aria-label="删除"
                  @click="requestDelete('sub', sub.name, displayNameOf(sub))"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Node Preview Drawer -->
    <NodePreviewDrawer
      :open="previewState.open"
      :title="previewState.title"
      :loading="previewState.loading"
      :error="previewState.error"
      :nodes="previewState.nodes"
      @close="previewState.open = false"
    />

    <!-- Create Share Modal -->
    <CreateShareModal
      :open="createShareState.open"
      :preset-type="createShareState.type"
      :preset-name="createShareState.name"
      @close="createShareState.open = false"
      @created="onShareCreated"
    />

    <!-- Centered Share Detail Modal -->
    <ShareDetailDrawer
      :share="activeShare"
      @close="activeShare = null"
      @delete="requestDeleteShare"
    />

    <!-- Delete Confirmation -->
    <ConfirmDialog
      :open="deleteState.open"
      :title="deleteState.title"
      :message="deleteState.message"
      confirm-text="删除"
      danger
      :loading="deleteState.loading"
      @cancel="deleteState.open = false"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import {
  Activity,
  AlertCircle,
  Copy,
  Eye,
  Globe,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Rss,
  Server,
  Share2,
  Trash2,
} from 'lucide-vue-next';
import { api } from '@/api';
import type { Collection, ProxyNode, ShareResourceType, ShareTokenItem, Subscription } from '@/types';
import { useAppStore } from '@/stores/app';
import { useToastStore } from '@/stores/toast';
import {
  copyToClipboard,
  displayNameOf,
  formatBytes,
  formatDateTime,
  statusReasonLabel,
} from '@/utils/format';
import { isShareActive } from '@/utils/share';
import ResourceFilterBar from '@/components/ResourceFilterBar.vue';
import NodePreviewDrawer from '@/components/NodePreviewDrawer.vue';
import CreateShareModal from '@/components/CreateShareModal.vue';
import ShareDetailDrawer from '@/components/ShareDetailDrawer.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const VIEW_MODE_KEY = 'sub-store-panel-subs-view';

const router = useRouter();
const app = useAppStore();
const toast = useToastStore();

const activeFilter = ref<'all' | 'col' | 'sub'>('all');
const statusFilter = ref<'all' | 'enabled' | 'disabled'>('all');
const keyword = ref('');
const viewMode = ref<'card' | 'table'>(
  localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'card',
);
const openMenuKey = ref<string | null>(null);
const togglingKey = ref<string | null>(null);
const refreshing = ref(false);
const checkingAll = ref(false);
const checkingMap = reactive<Record<string, boolean>>({});

watch(viewMode, (mode) => {
  localStorage.setItem(VIEW_MODE_KEY, mode);
});

const previewState = reactive({
  open: false,
  title: '',
  loading: false,
  error: '',
  nodes: [] as ProxyNode[],
});

const createShareState = reactive({
  open: false,
  type: 'sub' as ShareResourceType,
  name: '',
});

const activeShare = ref<ShareTokenItem | null>(null);

const deleteState = reactive({
  open: false,
  kind: 'sub' as 'sub' | 'col' | 'share',
  name: '',
  title: '',
  message: '',
  shareItem: null as ShareTokenItem | null,
  loading: false,
});

const filterTabs = computed(() => [
  { value: 'all' as const, label: '全部', count: app.collections.length + app.subs.length },
  { value: 'col' as const, label: '组合订阅', count: app.collections.length },
  { value: 'sub' as const, label: '单条订阅', count: app.subs.length },
]);

const statusFacetOptions = [
  { value: 'all', label: '全部', dotClass: 'bg-slate-400' },
  { value: 'enabled', label: '已启用', dotClass: 'bg-emerald-400' },
  { value: 'disabled', label: '已停用', dotClass: 'bg-slate-500' },
];

const showCollections = computed(() => activeFilter.value === 'all' || activeFilter.value === 'col');
const showSubs = computed(() => activeFilter.value === 'all' || activeFilter.value === 'sub');

const filteredCollections = computed(() => {
  const q = keyword.value.toLowerCase();
  return app.collections.filter((c) => {
    const enabled = c.enabled !== false;
    if (statusFilter.value === 'enabled' && !enabled) return false;
    if (statusFilter.value === 'disabled' && enabled) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      displayNameOf(c).toLowerCase().includes(q) ||
      (c.remark || '').toLowerCase().includes(q) ||
      (c.subscriptions || []).some((s) => s.toLowerCase().includes(q))
    );
  });
});

const filteredSubs = computed(() => {
  const q = keyword.value.toLowerCase();
  return app.subs.filter((s) => {
    const enabled = s.enabled !== false;
    if (statusFilter.value === 'enabled' && !enabled) return false;
    if (statusFilter.value === 'disabled' && enabled) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      displayNameOf(s).toLowerCase().includes(q) ||
      (s.remark || '').toLowerCase().includes(q) ||
      (s.tag || []).some((t) => t.toLowerCase().includes(q))
    );
  });
});

const remoteSubsCount = computed(() => app.subs.filter((s) => s.source !== 'local').length);

function shareCountOf(type: ShareResourceType, name: string): number {
  return app.shares.filter((s) => s.type === type && s.name === name && isShareActive(s)).length;
}

function formatShortTime(ts?: number | null): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function collectionDotClass(col: Collection): string {
  if (col.enabled === false) return 'bg-slate-500';
  const st = app.colStatuses[col.name];
  if (!st) return 'bg-emerald-400';
  if (!st.active) return 'bg-rose-400';
  if (st.partial) return 'bg-amber-400';
  return 'bg-emerald-400';
}

function collectionStatusTooltip(col: Collection): string {
  if (col.enabled === false) return '已停用';
  const st = app.colStatuses[col.name];
  if (!st) return '正常';
  if (!st.active) return statusReasonLabel(st.reason);
  if (st.partial) return `部分可用 (${st.availableSources}/${st.sourceCount})`;
  return `可用 (${st.availableSources}/${st.sourceCount})`;
}

function collectionMetaText(col: Collection): string {
  const st = app.colStatuses[col.name];
  if (st && st.sourceCount > 0) {
    return `${st.availableSources}/${st.sourceCount} 可用`;
  }
  return `${(col.subscriptions || []).length} 条`;
}

function collectionProgress(col: Collection): {
  label: string;
  right: string;
  percent: number;
  barClass: string;
} {
  const total = app.colStatuses[col.name]?.sourceCount ?? (col.subscriptions || []).length;
  const avail =
    col.enabled === false
      ? 0
      : (app.colStatuses[col.name]?.availableSources ?? total);
  if (total <= 0) {
    return { label: '无子订阅', right: '—', percent: 0, barClass: 'bg-slate-600' };
  }
  const pct = Math.round((avail / total) * 100);
  if (col.enabled === false) {
    return { label: `已停用 · ${total} 源`, right: '—', percent: 0, barClass: 'bg-slate-600' };
  }
  return {
    label: `可用源 ${avail} / ${total}`,
    right: `${pct}%`,
    percent: Math.max(avail > 0 ? 4 : 0, pct),
    barClass: avail === 0 ? 'bg-rose-500' : avail < total ? 'bg-amber-500' : 'bg-emerald-500',
  };
}

function subDotClass(sub: Subscription): string {
  if (sub.enabled === false) return 'bg-slate-500';
  const st = app.subStatuses[sub.name];
  if (!st) return 'bg-emerald-400';
  if (!st.active) return 'bg-rose-400';
  if (st.partial) return 'bg-amber-400';
  return 'bg-emerald-400';
}

function subStatusPillClass(sub: Subscription): string {
  if (sub.enabled === false) return 'bg-slate-400/10 text-slate-400';
  const st = app.subStatuses[sub.name];
  if (!st || (st.active && !st.partial)) return 'bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20';
  if (st.partial) return 'bg-amber-500/12 text-amber-300 hover:bg-amber-500/20';
  return 'bg-rose-500/12 text-rose-300 hover:bg-rose-500/20';
}

function subStatusText(sub: Subscription): string {
  if (sub.enabled === false) return '已停用';
  const st = app.subStatuses[sub.name];
  if (!st) return '正常';
  if (!st.active) return statusReasonLabel(st.reason);
  if (st.partial) return `${st.availableSources}/${st.sourceCount}`;
  return '可用';
}

function subStatusTooltip(sub: Subscription): string {
  const st = app.subStatuses[sub.name];
  const checked = st?.checkedAt ? ` · ${formatDateTime(st.checkedAt)}` : '';
  return `点击检测${checked}`;
}

function flowSummary(sub: Subscription): { usageText: string; rightText: string; percent: number | null } | null {
  const flow = app.flows[sub.name];
  const statusFlow = app.subStatuses[sub.name]?.sources?.find((s) => s.flow)?.flow;
  const f = flow || statusFlow;
  if (!f) return null;

  const upload = Number(f.usage?.upload || 0);
  const download = Number(f.usage?.download || 0);
  const used = upload + download;
  const total = Number(f.total || 0);

  if (!total && !used && !f.expires) return null;

  const usageText = total > 0 ? `${formatBytes(used)} / ${formatBytes(total)}` : formatBytes(used);
  const percent = total > 0 ? Math.min(100, (used / total) * 100) : null;

  let rightText = '';
  if (flow?.remainingDays != null) {
    rightText = `剩 ${flow.remainingDays} 天`;
  } else if (f.expires) {
    const expMs = f.expires < 1e12 ? f.expires * 1000 : f.expires;
    const days = Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000));
    rightText = days > 0 ? `剩 ${days} 天` : '已到期';
  } else if (percent !== null) {
    rightText = `${Math.round(percent)}%`;
  } else {
    rightText = '—';
  }

  return { usageText, rightText, percent };
}

function flowBarClass(percent: number): string {
  if (percent >= 90) return 'bg-rose-500';
  if (percent >= 75) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function toggleMenu(key: string) {
  openMenuKey.value = openMenuKey.value === key ? null : key;
}

async function toggleSubEnabled(sub: Subscription) {
  const key = `sub:${sub.name}`;
  togglingKey.value = key;
  try {
    await api.updateSub(sub.name, { enabled: sub.enabled === false });
    await app.fetchSubsAndCollections();
  } catch (e: any) {
    toast.error(e?.message || '操作失败');
  } finally {
    togglingKey.value = null;
  }
}

async function toggleCollectionEnabled(col: Collection) {
  const key = `col:${col.name}`;
  togglingKey.value = key;
  try {
    await api.updateCollection(col.name, { enabled: col.enabled === false });
    await app.fetchSubsAndCollections();
  } catch (e: any) {
    toast.error(e?.message || '操作失败');
  } finally {
    togglingKey.value = null;
  }
}

async function checkSingleSub(sub: Subscription) {
  openMenuKey.value = null;
  if (checkingMap[sub.name]) return;
  checkingMap[sub.name] = true;
  try {
    await api.checkSub(sub.name);
    await app.fetchStatuses();
    if (!sub.noFlow && sub.source !== 'local') {
      try {
        const flow = await api.getSubFlow(sub.name);
        app.flows = { ...app.flows, [sub.name]: flow };
      } catch {
        // ignore missing flow header
      }
    }
    toast.success(`已检测 ${displayNameOf(sub)}`);
  } catch (e: any) {
    toast.error(e?.message || '检测失败');
  } finally {
    checkingMap[sub.name] = false;
  }
}

async function refreshPage() {
  if (refreshing.value || app.loading) return;
  refreshing.value = true;
  try {
    await app.refreshAll({ includeFlows: true });
    toast.success('已刷新');
  } catch (e: any) {
    toast.error(e?.message || '刷新失败');
  } finally {
    refreshing.value = false;
  }
}

async function checkAllStatuses() {
  if (checkingAll.value) return;
  checkingAll.value = true;
  try {
    await app.fetchSubsAndCollections();
    const targets = app.subs.filter((s) => s.source !== 'local');
    const queue = [...targets];
    const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
      while (queue.length) {
        const item = queue.shift();
        if (!item) break;
        checkingMap[item.name] = true;
        try {
          await api.checkSub(item.name);
        } catch {
          // continue checking remaining subs
        } finally {
          checkingMap[item.name] = false;
        }
      }
    });
    await Promise.allSettled(workers);
    await app.fetchStatuses();
    void app.fetchFlows(true);
    toast.success('状态检测完成');
  } catch (e: any) {
    toast.error(e?.message || '检测失败');
  } finally {
    checkingAll.value = false;
  }
}

async function openSubPreview(sub: Subscription) {
  previewState.open = true;
  previewState.title = displayNameOf(sub);
  previewState.loading = true;
  previewState.error = '';
  previewState.nodes = [];
  try {
    const res = await api.previewSub(sub);
    previewState.nodes = Array.isArray(res?.processed) ? res.processed : [];
  } catch (e: any) {
    previewState.error = e?.message || '解析失败';
  } finally {
    previewState.loading = false;
  }
}

async function openColPreview(col: Collection) {
  previewState.open = true;
  previewState.title = displayNameOf(col);
  previewState.loading = true;
  previewState.error = '';
  previewState.nodes = [];
  try {
    const res = await api.previewCollection(col);
    previewState.nodes = Array.isArray(res?.processed) ? res.processed : [];
  } catch (e: any) {
    previewState.error = e?.message || '解析失败';
  } finally {
    previewState.loading = false;
  }
}

function handleShareAction(type: ShareResourceType, name: string) {
  const existing = app.shares.filter((s) => s.type === type && s.name === name);
  if (existing.length > 0) {
    router.push({ path: '/shares', query: { type, q: name } });
  } else {
    openCreateShare(type, name);
  }
}

function openCreateShare(type: ShareResourceType, name: string) {
  openMenuKey.value = null;
  createShareState.type = type;
  createShareState.name = name;
  createShareState.open = true;
}

function onShareCreated(share: ShareTokenItem) {
  activeShare.value = share;
}

async function copyInternalUrl(type: 'sub' | 'col', name: string) {
  openMenuKey.value = null;
  const origin = window.location.origin;
  const url =
    type === 'col'
      ? `${origin}/download/collection/${encodeURIComponent(name)}`
      : `${origin}/download/${encodeURIComponent(name)}`;
  const ok = await copyToClipboard(url);
  if (ok) toast.success('已复制内部链接');
  else toast.error('复制失败');
}

function requestDelete(kind: 'sub' | 'col', name: string, label: string) {
  openMenuKey.value = null;
  deleteState.kind = kind;
  deleteState.name = name;
  deleteState.shareItem = null;
  deleteState.title = kind === 'col' ? '删除组合订阅' : '删除订阅';
  deleteState.message = `确定删除「${label}」？此操作不可撤销。`;
  deleteState.open = true;
}

function requestDeleteShare(share: ShareTokenItem) {
  deleteState.kind = 'share';
  deleteState.name = share.name;
  deleteState.shareItem = share;
  deleteState.title = '删除分享';
  deleteState.message = `确定删除分享「${share.displayName || share.remark || share.name}」？旧链接将立即失效。`;
  deleteState.open = true;
}

async function confirmDelete() {
  deleteState.loading = true;
  try {
    if (deleteState.kind === 'sub') {
      await api.deleteSub(deleteState.name);
      await app.fetchSubsAndCollections();
      toast.success('已删除订阅');
    } else if (deleteState.kind === 'col') {
      await api.deleteCollection(deleteState.name);
      await app.fetchSubsAndCollections();
      toast.success('已删除组合订阅');
    } else if (deleteState.kind === 'share' && deleteState.shareItem) {
      const s = deleteState.shareItem;
      await api.deleteShare(s.token, s.type, s.name);
      await app.fetchShares();
      if (activeShare.value?.token === s.token) activeShare.value = null;
      toast.success('已删除分享');
    }
    deleteState.open = false;
  } catch (e: any) {
    toast.error(e?.message || '删除失败');
  } finally {
    deleteState.loading = false;
  }
}

onMounted(async () => {
  if (!app.initialized) {
    await app.fetchAll();
  }
  void app.fetchFlows();
});

onBeforeUnmount(() => {
  app.cancelFlows();
});
</script>
