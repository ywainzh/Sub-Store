<template>
  <AmbientBackground />
  <div class="relative z-10 min-h-full">
    <RouterView />
  </div>
  <ToastContainer />
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import AmbientBackground from '@/components/AmbientBackground.vue';
import ToastContainer from '@/components/ToastContainer.vue';
</script>
