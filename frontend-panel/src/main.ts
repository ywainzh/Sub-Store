import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { initAppearance } from './stores/appearance';
import './styles/main.css';

// 首屏挂载前同步应用背景外观主题，避免闪烁
initAppearance();

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');
