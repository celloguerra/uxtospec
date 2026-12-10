<script setup lang="ts">
// Hidden from the participant. Opens with Ctrl+Shift+M (Cmd+Shift+M on a Mac).
// Switches the scenario and the session without typing in the URL, and resets the data.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { slices } from '@/slices'

const open = ref(false)
const route = useRoute()
const router = useRouter()
const session = ref('')

const slice = computed(() => slices.find((s) => route.path.startsWith(`/${s.slug}`)))
const current = computed(() => (route.query.scenario as string) || 'default')

function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
    e.preventDefault()
    open.value = !open.value
    session.value = (route.query.session as string) || ''
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

/** Back to the seed: clears what this slice saved in the browser, for every scenario and session. */
function resetData() {
  const prefix = `uxtospec:${slice.value?.slug ?? ''}:`
  Object.keys(localStorage).filter((k) => k.startsWith(prefix)).forEach((k) => localStorage.removeItem(k))
  location.reload()
}

function go(query: Record<string, string | undefined>) {
  router.replace({ path: route.path, query: { ...route.query, ...query } }).then(() => location.reload())
}
</script>

<template>
  <aside v-if="open" class="fixed right-3 bottom-3 z-50 w-72 rounded-md border border-line bg-surface p-3 text-sm shadow-lg">
    <p class="mb-2 font-semibold">Moderator</p>
    <template v-if="slice">
      <p class="mb-1 text-muted">Scenario ({{ slice.title }})</p>
      <div class="mb-3 flex flex-col gap-1">
        <button
          v-for="s in slice.scenarios"
          :key="s.id"
          class="rounded px-2 py-1 text-left hover:bg-subtle"
          :class="{ 'bg-subtle font-semibold': s.id === current }"
          @click="go({ scenario: s.id === 'default' ? undefined : s.id })"
        >
          {{ s.label }}
        </button>
      </div>
    </template>
    <label class="mb-1 block text-muted" for="ux-session">Session (participant code)</label>
    <div class="mb-3 flex gap-1">
      <input id="ux-session" v-model="session" class="w-full rounded border border-line px-2 py-1" placeholder="U-01" />
      <button class="rounded border border-line px-2" @click="go({ session: session || undefined })">Set</button>
    </div>
    <button class="w-full rounded border border-line px-2 py-1" @click="resetData">Reset data</button>
  </aside>
</template>
