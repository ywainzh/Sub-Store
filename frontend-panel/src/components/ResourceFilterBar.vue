<template>
  <div class="space-y-3.5">
    <!-- Row 1: Full-width Underline Category Tabs + View Switcher -->
    <div class="border-b border-slate-400/12 flex items-end justify-between gap-4">
      <div
        class="flex items-center gap-5 overflow-x-auto no-scrollbar"
        role="tablist"
      >
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.value"
          class="relative pb-3 text-[13.5px] font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer shrink-0"
          :class="
            activeTab === tab.value
              ? 'text-slate-100'
              : 'text-slate-400 hover:text-slate-200'
          "
          @click="$emit('update:activeTab', tab.value)"
        >
          <span>{{ tab.label }}</span>
          <span
            class="font-mono-num text-[11px] px-1.5 py-0.2 rounded-md leading-5 transition-colors"
            :class="
              activeTab === tab.value
                ? 'bg-amber-500/16 text-amber-300'
                : 'bg-slate-400/10 text-slate-400'
            "
          >
            {{ tab.count }}
          </span>
          <span
            v-if="activeTab === tab.value"
            class="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-amber-400"
          />
        </button>
      </div>

      <div class="pb-2 shrink-0">
        <ViewModeToggle
          :model-value="viewMode"
          @update:model-value="$emit('update:viewMode', $event)"
        />
      </div>
    </div>

    <!-- Row 2: Search Input + Optional Facet Filter Pill + Reset -->
    <div class="flex flex-wrap items-center gap-2.5">
      <!-- Search -->
      <div class="relative flex-1 min-w-[200px] sm:max-w-[320px]">
        <Search class="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          :value="search"
          type="text"
          :placeholder="searchPlaceholder"
          class="field-input pl-9 pr-8 py-1.5 text-xs h-[34px]"
          @input="$emit('update:search', ($event.target as HTMLInputElement).value.trim())"
        />
        <button
          v-if="search"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-slate-200 cursor-pointer"
          aria-label="清除搜索"
          @click="$emit('update:search', '')"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Optional Secondary Facet Dropdown -->
      <div v-if="facetOptions && facetOptions.length > 0" ref="facetRef" class="relative">
        <button
          type="button"
          class="h-[34px] px-3 rounded-[9px] border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          :class="
            isFacetFiltered
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-200 hover:bg-amber-500/15'
              : 'bg-[#0A101D] border-slate-400/14 text-slate-300 hover:border-slate-400/28 hover:text-slate-100'
          "
          :aria-expanded="facetOpen"
          @click.stop="facetOpen = !facetOpen"
        >
          <span
            v-if="activeFacetOption?.dotClass"
            class="w-1.5 h-1.5 rounded-full shrink-0"
            :class="activeFacetOption.dotClass"
          />
          <ListFilter v-else class="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span class="text-slate-400">{{ facetLabel }}</span>
          <span class="text-slate-100">{{ activeFacetOption?.label || '全部' }}</span>
          <ChevronDown
            class="w-3.5 h-3.5 text-slate-500 transition-transform"
            :class="{ 'rotate-180': facetOpen }"
          />
        </button>

        <div
          v-if="facetOpen"
          class="absolute left-0 top-full mt-1.5 z-40 min-w-[152px] rounded-xl bg-[#141E33] border border-slate-400/20 shadow-2xl py-1.5"
        >
          <button
            v-for="opt in facetOptions"
            :key="opt.value"
            type="button"
            class="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-3 transition-colors cursor-pointer"
            :class="
              facetValue === opt.value
                ? 'bg-amber-500/12 text-amber-200'
                : 'text-slate-300 hover:bg-slate-400/10 hover:text-slate-100'
            "
            @click="selectFacet(opt.value)"
          >
            <span class="inline-flex items-center gap-2">
              <span
                class="w-1.5 h-1.5 rounded-full shrink-0"
                :class="opt.dotClass || 'bg-slate-500'"
              />
              <span>{{ opt.label }}</span>
            </span>
            <Check v-if="facetValue === opt.value" class="w-3.5 h-3.5 text-amber-400 shrink-0" />
          </button>
        </div>
      </div>

      <!-- Clear / Reset Filters -->
      <button
        v-if="hasActiveFilters"
        type="button"
        class="h-[34px] px-2.5 rounded-[9px] text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-400/10 inline-flex items-center gap-1 transition-colors cursor-pointer"
        @click="resetAll"
      >
        <RotateCcw class="w-3 h-3" />
        <span>重置</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { Check, ChevronDown, ListFilter, RotateCcw, Search, X } from 'lucide-vue-next';
import ViewModeToggle from '@/components/ViewModeToggle.vue';

export interface FilterTabOption {
  value: string;
  label: string;
  count: number;
}

export interface FacetOption {
  value: string;
  label: string;
  dotClass?: string;
}

const props = withDefaults(
  defineProps<{
    tabs: FilterTabOption[];
    activeTab: string;
    defaultTab?: string;
    search: string;
    searchPlaceholder?: string;
    viewMode: 'card' | 'table';
    facetLabel?: string;
    facetValue?: string;
    defaultFacetValue?: string;
    facetOptions?: FacetOption[];
  }>(),
  {
    defaultTab: 'all',
    searchPlaceholder: '搜索…',
    facetLabel: '状态',
    facetValue: 'all',
    defaultFacetValue: 'all',
  },
);

const emit = defineEmits<{
  (e: 'update:activeTab', value: string): void;
  (e: 'update:search', value: string): void;
  (e: 'update:viewMode', value: 'card' | 'table'): void;
  (e: 'update:facetValue', value: string): void;
}>();

const facetOpen = ref(false);
const facetRef = ref<HTMLElement | null>(null);

const activeFacetOption = computed(() =>
  props.facetOptions?.find((o) => o.value === props.facetValue),
);

const isFacetFiltered = computed(
  () => Boolean(props.facetOptions?.length) && props.facetValue !== props.defaultFacetValue,
);

const hasActiveFilters = computed(
  () =>
    Boolean(props.search) ||
    props.activeTab !== props.defaultTab ||
    isFacetFiltered.value,
);

function selectFacet(value: string) {
  emit('update:facetValue', value);
  facetOpen.value = false;
}

function resetAll() {
  emit('update:activeTab', props.defaultTab);
  emit('update:search', '');
  if (props.facetOptions?.length) {
    emit('update:facetValue', props.defaultFacetValue);
  }
}

function onDocClick(e: MouseEvent) {
  if (facetOpen.value && facetRef.value && !facetRef.value.contains(e.target as Node)) {
    facetOpen.value = false;
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && facetOpen.value) {
    facetOpen.value = false;
  }
}

onMounted(() => {
  window.addEventListener('click', onDocClick);
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', onDocClick);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
