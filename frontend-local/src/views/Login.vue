<template>
  <div class="login-page">
    <div class="login-content">
      <div class="login-brand">
        <span class="login-mark" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="11" fill="url(#loginBrandGrad)" />
            <path d="M11.5 13.75C11.5 11.95 12.95 10.5 14.75 10.5H23.25M24.5 22.25C24.5 24.05 23.05 25.5 21.25 25.5H12.75M12.75 18H23.25" stroke="#fff" stroke-width="2.4" stroke-linecap="round" />
            <defs>
              <linearGradient id="loginBrandGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                <stop stop-color="var(--primary-color)" />
                <stop offset="1" stop-color="var(--primary-color-end)" />
              </linearGradient>
            </defs>
          </svg>
        </span>
        <div>
          <h1>Sub-Store</h1>
          <p class="intro">登录管理你的订阅</p>
        </div>
      </div>

      <form class="login-card" @submit.prevent="submit">
        <div class="field-group">
          <label for="admin-username">账号</label>
          <input id="admin-username" value="admin" autocomplete="username" readonly />
        </div>
        <div class="field-group">
          <label for="admin-password">密码</label>
          <input
            id="admin-password"
            v-model="password"
            type="password"
            placeholder="请输入管理密码"
            autocomplete="current-password"
            required
            :disabled="busy"
            autofocus
          />
        </div>
        <p class="session-hint">登录状态保留 30 天</p>
        <p v-if="error || authState.error" class="login-error" role="alert">{{ error || authState.error }}</p>
        <ActionButton block type="primary" native-type="submit" :loading="busy" :disabled="busy || !password">登录</ActionButton>
      </form>

      <div class="login-footer">
        <button v-if="authState.error" class="retry-button" type="button" :disabled="busy" @click="retry">重新连接服务器</button>
        <a href="https://github.com/ywainzh/Sub-Store" target="_blank" rel="noopener noreferrer">项目与使用文档</a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import ActionButton from '@/components/ActionButton.vue';
import { authState, ensureAuthentication, login } from '@/utils/managementAuth';

const route = useRoute();
const password = ref('');
const busy = ref(false);
const error = ref('');
const redirect = () => {
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : '/subs';
  window.location.replace(target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/login') && !target.includes('\\') ? target : '/subs');
};
async function retry() {
  busy.value = true;
  try { if (await ensureAuthentication(true)) redirect(); }
  finally { busy.value = false; }
}
async function submit() {
  if (busy.value || !password.value) return;
  busy.value = true;
  error.value = '';
  try { await login(password.value); password.value = ''; redirect(); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : '登录失败，请重试'; }
  finally { busy.value = false; }
}
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100dvh;
  width: 100%;
  display: grid;
  place-items: center;
  padding: 28px var(--safe-area-side, 20px);
  background:
    radial-gradient(circle at 18% 18%, var(--primary-soft-bg) 0%, transparent 46%),
    radial-gradient(circle at 84% 80%, rgba(124, 108, 246, 0.08) 0%, transparent 48%),
    var(--background-color);
}

.login-content {
  width: min(100%, 400px);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
  padding-left: 4px;
}

.login-mark {
  display: inline-flex;
  width: 44px;
  height: 44px;
  border-radius: 13px;
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.24);
  flex-shrink: 0;

  svg {
    width: 44px;
    height: 44px;
    display: block;
  }
}

h1 {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--primary-text-color);
  margin: 0 0 3px;
  line-height: 1.2;
}

.intro {
  color: var(--comment-text-color);
  font-size: 13.5px;
  margin: 0;
}

.login-card {
  background: var(--card-color);
  border: 1px solid var(--card-border-color);
  border-radius: 20px;
  padding: 28px 26px;
  box-shadow: var(--card-shadow-hover);
}

.field-group {
  margin-bottom: 18px;
}

label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--second-text-color);
  margin-bottom: 7px;
}

input {
  width: 100%;
  min-height: 44px;
  padding: 10px 14px;
  box-sizing: border-box;
  border: 1px solid var(--card-border-color);
  border-radius: 11px;
  background: var(--surface-subtle);
  color: var(--primary-text-color);
  font: inherit;
  font-size: 14px;
  transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
}

input:focus-visible {
  outline: none;
  background: var(--card-color);
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-soft-bg);
}

input[readonly] {
  color: var(--comment-text-color);
  cursor: default;
}

.session-hint {
  color: var(--comment-text-color);
  font-size: 12.5px;
  margin: -4px 0 20px;
}

.login-error {
  color: var(--danger-color);
  background: var(--danger-soft-bg);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  margin-bottom: 16px;
  overflow-wrap: anywhere;
}

.login-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 20px;
}

a, .retry-button {
  color: var(--comment-text-color);
  font-size: 13px;
  transition: color 0.16s ease;

  &:hover {
    color: var(--primary-color);
  }
}

.retry-button {
  background: none;
  border: 0;
  min-height: 36px;
  cursor: pointer;
  color: var(--primary-color);
  font-weight: 500;
}
</style>
