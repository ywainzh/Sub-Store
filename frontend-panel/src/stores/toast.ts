import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

let seq = 0;

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastMessage[]>([]);

  function show(text: string, type: ToastMessage['type'] = 'info', duration = 2600) {
    const id = ++seq;
    items.value.push({ id, type, text });
    window.setTimeout(() => {
      dismiss(id);
    }, duration);
  }

  function dismiss(id: number) {
    items.value = items.value.filter((item) => item.id !== id);
  }

  return {
    items,
    show,
    success: (text: string) => show(text, 'success', 2200),
    error: (text: string) => show(text, 'error', 3600),
    info: (text: string) => show(text, 'info', 2400),
    dismiss,
  };
});
