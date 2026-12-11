<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }>(), { tone: 'neutral' })
</script>

<template>
  <span
    class="inline-block rounded px-2 py-0.5 text-xs font-medium"
    :class="{
      'bg-subtle text-ink': tone === 'neutral',
      'bg-success-soft text-success': tone === 'success',
      'bg-warning-soft text-warning': tone === 'warning',
      'bg-danger-soft text-danger': tone === 'danger',
      'bg-info-soft text-accent': tone === 'info',
    }"
  >
    <slot />
  </span>
</template>
