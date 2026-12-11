<script setup lang="ts">
import { slices } from '@/slices'
</script>

<template>
  <main class="mx-auto max-w-xl p-6">
    <h1 class="mb-4 text-xl font-semibold">Prototype</h1>
    <p v-if="!slices.length" class="text-muted">No slice yet. Create one in src/slices/.</p>
    <ul class="flex flex-col gap-2">
      <li v-for="s in slices" :key="s.slug">
        <RouterLink :to="`/${s.slug}`" class="underline">{{ s.title }}</RouterLink>
      </li>
    </ul>
  </main>
</template>
