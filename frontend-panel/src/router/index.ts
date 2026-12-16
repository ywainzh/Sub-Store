import { createRouter, createWebHistory } from 'vue-router';
import { authState, ensureAuth } from '@/utils/auth';
import AppLayout from '@/layout/AppLayout.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true, title: '登录' },
    },
    {
      path: '/',
      component: AppLayout,
      redirect: '/subs',
      children: [
        {
          path: 'subs',
          name: 'subs',
          component: () => import('@/views/SubsView.vue'),
          meta: { title: '订阅' },
        },
        {
          path: 'subs/new',
          name: 'sub-new',
          component: () => import('@/views/SubEditorView.vue'),
          meta: { title: '新建订阅', parentTitle: '订阅', parentTo: '/subs' },
        },
        {
          path: 'subs/edit/:type(sub|col)/:name',
          name: 'sub-edit',
          component: () => import('@/views/SubEditorView.vue'),
          meta: { title: '编辑订阅', parentTitle: '订阅', parentTo: '/subs' },
        },
        {
          path: 'files',
          name: 'files',
          component: () => import('@/views/FilesView.vue'),
          meta: { title: '文件' },
        },
        {
          path: 'files/new',
          name: 'file-new',
          component: () => import('@/views/FileEditorView.vue'),
          meta: { title: '新建文件', parentTitle: '文件', parentTo: '/files' },
        },
        {
          path: 'files/edit/:name',
          name: 'file-edit',
          component: () => import('@/views/FileEditorView.vue'),
          meta: { title: '编辑文件', parentTitle: '文件', parentTo: '/files' },
        },
        {
          path: 'shares',
          name: 'shares',
          component: () => import('@/views/SharesView.vue'),
          meta: { title: '分享' },
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/views/SettingsView.vue'),
          meta: { title: '系统' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/subs',
    },
  ],
});

router.beforeEach(async (to) => {
  const title = to.meta?.title ? `${String(to.meta.title)} · Sub-Store` : 'Sub-Store';
  document.title = title;

  if (to.meta?.public) {
    return true;
  }

  const ok = await ensureAuth();
  if (!ok && authState.checked) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    };
  }
  return true;
});

export default router;
