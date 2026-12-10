<template>
  <div role="status" class="flex items-center gap-2 text-sm text-muted">
    <span class="size-4 animate-spin rounded-full border-2 border-line border-t-accent" />
    <slot>Loading…</slot>
  </div>
</template>
