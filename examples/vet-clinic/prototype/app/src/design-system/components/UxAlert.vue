<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'info' | 'success' | 'warning' | 'danger'; title?: string }>(), { tone: 'info' })
</script>

<template>
  <div
    role="status"
    class="rounded-md p-3 text-sm"
    :class="{
      'bg-info-soft': tone === 'info',
      'bg-success-soft text-success': tone === 'success',
      'bg-warning-soft text-warning': tone === 'warning',
      'bg-danger-soft text-danger': tone === 'danger',
    }"
  >
    <p v-if="title" class="font-semibold">{{ title }}</p>
    <slot />
  </div>
</template>
