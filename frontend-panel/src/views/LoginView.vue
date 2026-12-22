<template>
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="glass-modal w-full max-w-[376px] p-7 space-y-6">
      <div class="flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 flex items-center justify-center shrink-0 shadow-[0_0_24px_-4px_rgba(245,158,11,0.6)]"
        >
          <Layers class="w-5 h-5 text-[#090E1A] stroke-[2.3]" />
        </div>
        <div>
          <div class="text-lg font-semibold tracking-tight text-slate-100 leading-tight">Sub-Store</div>
          <div class="text-xs text-slate-400 mt-0.5">订阅管理控制台</div>
        </div>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-1.5">
          <label class="text-xs font-medium text-slate-400">管理员密码</label>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="输入密码"
            class="field-input"
            autofocus
            required
          />
        </div>

        <p v-if="error" class="text-xs text-rose-400">{{ error }}</p>

        <button type="submit" class="btn btn-primary w-full" :disabled="submitting || !password">
          {{ submitting ? '登录中…' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Layers } from 'lucide-vue-next';
import { ensureAuth, loginAdmin } from '@/utils/auth';

const router = useRouter();
const route = useRoute();

const password = ref('');
const error = ref('');
const submitting = ref(false);

onMounted(async () => {
  if (await ensureAuth()) {
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/subs';
    router.replace(redirect);
  }
});

async function submit() {
  if (!password.value || submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await loginAdmin(password.value);
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/subs';
    router.replace(redirect);
  } catch (e: any) {
    error.value = e?.message || '登录失败';
  } finally {
    submitting.value = false;
  }
}
</script>
