<script setup lang="ts">
defineProps<{ open: boolean; title: string }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-40 flex items-end justify-center bg-black/30 sm:items-center" @click.self="$emit('close')">
    <div role="dialog" aria-modal="true" :aria-label="title" class="w-full max-w-md rounded-t-md bg-surface p-4 sm:rounded-md">
      <h2 class="mb-3 text-lg font-semibold">{{ title }}</h2>
      <slot />
    </div>
  </div>
</template>
