<template>
  <div class="min-h-screen flex bg-[#080D18] text-slate-100">
    <!-- Mobile backdrop -->
    <div
      v-if="mobileNavOpen"
      class="fixed inset-0 z-40 bg-black/60 md:hidden"
      @click="mobileNavOpen = false"
    />

    <!-- Sidebar -->
    <aside
      class="fixed md:sticky top-0 left-0 z-50 h-screen w-[220px] shrink-0 bg-[#0C1220] border-r border-slate-400/12 flex flex-col transition-transform duration-200 md:translate-x-0"
      :class="mobileNavOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Brand -->
      <div class="h-14 px-4 flex items-center justify-between border-b border-slate-400/10">
        <RouterLink to="/subs" class="flex items-center gap-2.5 group" @click="mobileNavOpen = false">
          <div class="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
            <Layers class="w-4 h-4 text-[#090E1A] stroke-[2.3]" />
          </div>
          <span class="text-[15px] font-semibold tracking-tight text-slate-100">Sub-Store</span>
        </RouterLink>
        <button
          type="button"
          class="btn btn-ghost btn-icon md:hidden"
          aria-label="关闭导航"
          @click="mobileNavOpen = false"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Nav -->
      <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
          :class="
            isNavActive(item.match)
              ? 'bg-amber-500/12 text-amber-400 border border-amber-500/20'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-400/8 border border-transparent'
          "
          @click="mobileNavOpen = false"
        >
          <span class="flex items-center gap-2.5">
            <component :is="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </span>
          <span
            v-if="item.count !== null"
            class="font-mono-num text-xs px-1.5 py-0.5 rounded-md min-w-[22px] text-center"
            :class="
              isNavActive(item.match)
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-slate-400/10 text-slate-400'
            "
          >
            {{ item.count }}
          </span>
        </RouterLink>
      </nav>
    </aside>

    <!-- Main shell -->
    <div class="flex-1 min-w-0 flex flex-col">
      <!-- Topbar -->
      <header class="sticky top-0 z-30 h-14 px-4 md:px-6 bg-[#0C1220]/90 backdrop-blur-md border-b border-slate-400/12 flex items-center justify-between gap-4">
        <div
          v-if="app.loading"
          class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-amber-500/15"
          aria-hidden="true"
        >
          <div class="h-full w-1/3 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-topbar-progress" />
        </div>
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            class="btn btn-ghost btn-icon md:hidden"
            aria-label="打开导航"
            @click="mobileNavOpen = true"
          >
            <Menu class="w-5 h-5" />
          </button>
          <div class="flex items-center gap-2 text-sm min-w-0">
            <template v-if="route.meta.parentTitle && route.meta.parentTo">
              <RouterLink
                :to="String(route.meta.parentTo)"
                class="text-slate-400 hover:text-slate-200 transition-colors shrink-0"
              >
                {{ route.meta.parentTitle }}
              </RouterLink>
              <ChevronRight class="w-3.5 h-3.5 text-slate-600 shrink-0" />
            </template>
            <h1 class="font-semibold text-slate-100 truncate">{{ route.meta.title || 'Sub-Store' }}</h1>
          </div>
        </div>

        <div id="topbar-actions" class="flex items-center gap-2 shrink-0"></div>
      </header>

      <!-- Page body -->
      <main class="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 py-6">
        <RouterView v-if="layoutMounted" />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink, RouterView, useRoute } from 'vue-router';
import { ChevronRight, FileCode2, Layers, Menu, Rss, Settings, Share2, X } from 'lucide-vue-next';
import { useAppStore } from '@/stores/app';

const route = useRoute();
const app = useAppStore();
const mobileNavOpen = ref(false);
const layoutMounted = ref(false);

const navItems = computed(() => [
  {
    to: '/subs',
    match: '/subs',
    label: '订阅',
    icon: Rss,
    count: app.subs.length + app.collections.length,
  },
  {
    to: '/files',
    match: '/files',
    label: '文件',
    icon: FileCode2,
    count: app.files.length,
  },
  {
    to: '/shares',
    match: '/shares',
    label: '分享',
    icon: Share2,
    count: app.shares.length,
  },
  {
    to: '/settings',
    match: '/settings',
    label: '系统',
    icon: Settings,
    count: null,
  },
]);

function isNavActive(match: string): boolean {
  return route.path === match || route.path.startsWith(`${match}/`);
}

onMounted(() => {
  layoutMounted.value = true;
  if (!app.initialized) {
    app.fetchAll();
  }
});
</script>
