<script setup lang="ts">
// Entry of the test: the reminder message, as it arrives on the owner's phone, 48 hours before.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { seed } from './seed'
import { shortDateTime } from './format'

const route = useRoute()
const data = computed(() => seed((route.query.scenario as string) || 'default'))
const link = computed(() => ({ path: `/owner-confirmation/a/${data.value.appointment.token}`, query: route.query }))
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-sm flex-col bg-subtle p-4">
    <p class="mb-4 text-center text-xs text-muted">Messages · {{ data.clinic.name }}</p>
    <div class="max-w-[85%] rounded-md bg-surface p-3 text-sm shadow-sm">
      <p>
        Hi {{ data.appointment.ownerFirstName }}, this is {{ data.clinic.name }}. {{ data.appointment.pet.name }} has an
        {{ data.appointment.service.toLowerCase() }} with {{ data.appointment.vet }} on
        {{ shortDateTime(data.appointment.start) }}.
      </p>
      <p class="mt-2">Please confirm or cancel here:</p>
      <RouterLink :to="link" class="mt-1 block break-all text-accent underline">riverside.vet/a/{{ data.appointment.token }}</RouterLink>
    </div>
  </main>
</template>
