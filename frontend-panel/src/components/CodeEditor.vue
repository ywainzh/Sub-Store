<template>
  <div ref="containerRef" class="cm-host slot overflow-hidden" :style="{ minHeight, '--cm-max-height': maxHeight }"></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { EditorView, basicSetup } from 'codemirror';
import { Compartment, EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { yaml } from '@codemirror/lang-yaml';
import { json } from '@codemirror/lang-json';
import { javascript } from '@codemirror/lang-javascript';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    lang?: 'yaml' | 'json' | 'js' | 'text';
    readonly?: boolean;
    minHeight?: string;
    maxHeight?: string;
  }>(),
  {
    lang: 'text',
    readonly: false,
    minHeight: '360px',
    maxHeight: '68vh',
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const containerRef = ref<HTMLElement | null>(null);
let view: EditorView | null = null;
const langCompartment = new Compartment();
const readonlyCompartment = new Compartment();

function getLangExtension(lang: string) {
  if (lang === 'yaml') return yaml();
  if (lang === 'json') return json();
  if (lang === 'js') return javascript();
  return [];
}

const panelTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#0B1120',
      color: '#E2E8F0',
      fontSize: '13px',
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      height: '100%',
    },
    '.cm-scroller': {
      overflow: 'auto',
      minHeight: 'inherit',
      maxHeight: 'var(--cm-max-height, 68vh)',
    },
    '.cm-gutters': {
      backgroundColor: '#0B1120',
      color: '#475569',
      borderRight: '1px solid rgba(148, 163, 184, 0.1)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(148, 163, 184, 0.08)',
      color: '#94A3B8',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(148, 163, 184, 0.05)',
    },
    '&.cm-focused': {
      outline: 'none',
    },
  },
  { dark: true },
);

onMounted(() => {
  if (!containerRef.value) return;
  view = new EditorView({
    state: EditorState.create({
      doc: props.modelValue || '',
      extensions: [
        basicSetup,
        oneDark,
        panelTheme,
        langCompartment.of(getLangExtension(props.lang)),
        readonlyCompartment.of(EditorState.readOnly.of(props.readonly)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            emit('update:modelValue', update.state.doc.toString());
          }
        }),
      ],
    }),
    parent: containerRef.value,
  });
});

watch(
  () => props.modelValue,
  (next) => {
    if (!view) return;
    const current = view.state.doc.toString();
    if (next !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: next || '' },
      });
    }
  },
);

watch(
  () => props.lang,
  (next) => {
    view?.dispatch({
      effects: langCompartment.reconfigure(getLangExtension(next)),
    });
  },
);

watch(
  () => props.readonly,
  (next) => {
    view?.dispatch({
      effects: readonlyCompartment.reconfigure(EditorState.readOnly.of(next)),
    });
  },
);

onBeforeUnmount(() => {
  view?.destroy();
  view = null;
});
</script>
