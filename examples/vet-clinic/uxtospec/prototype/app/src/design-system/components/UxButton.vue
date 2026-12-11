<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; block?: boolean; disabled?: boolean }>(), {
  variant: 'primary',
})
</script>

<template>
  <button
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium disabled:opacity-50"
    :class="[
      block && 'w-full',
      variant === 'primary' && 'bg-accent text-accent-ink',
      variant === 'secondary' && 'border border-line bg-surface text-ink',
      variant === 'danger' && 'border border-danger bg-surface text-danger',
      variant === 'ghost' && 'text-ink underline',
    ]"
  >
    <slot />
  </button>
</template>
