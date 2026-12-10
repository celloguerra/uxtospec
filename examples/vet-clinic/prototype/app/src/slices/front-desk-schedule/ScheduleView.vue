<script setup lang="ts">
// Front desk: tomorrow's schedule with every state visible, and the "to call" list (FL-01, front desk side).
import { PhoneCall } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { UxAlert, UxBadge, UxButton, UxCard, UxDialog, UxSpinner } from '@/design-system'
import { ServiceError } from '@/lib/service'
import { getSchedule, lateFee, recordCall } from './service'
import type { ScheduleAppointment, ScheduleStatus } from './types'
import { useContext } from './useContext'

const ctx = useContext()
const list = ref<ScheduleAppointment[] | null>(null)
const error = ref<string | null>(null)
const busy = ref(false)
const cancelling = ref<ScheduleAppointment | null>(null)

const time = (iso: string) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const day = computed(() => (list.value?.[0] ? new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date(list.value[0].start)) : 'Tomorrow'))
const hoursLeft = (iso: string) => Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3_600_000))
const money = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v)

const toCall = computed(() => (list.value ?? []).filter((a) => a.status === 'to_call' || a.status === 'unconfirmed'))

const LABEL: Record<ScheduleStatus, { text: string; tone: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }> = {
  awaiting: { text: 'Message sent', tone: 'info' },
  to_call: { text: 'To call', tone: 'warning' },
  confirmed: { text: 'Confirmed', tone: 'success' },
  unconfirmed: { text: 'Not reached', tone: 'warning' },
  cancelled_free: { text: 'Cancelled, free', tone: 'neutral' },
  cancelled_late: { text: 'Cancelled, late fee', tone: 'danger' },
}

async function load() {
  error.value = null
  try {
    list.value = await getSchedule(ctx)
  } catch (e) {
    error.value = e instanceof ServiceError ? e.message : 'Something went wrong.'
  }
}
onMounted(load)

async function record(id: string, outcome: 'confirmed' | 'cancelled' | 'not_reached') {
  busy.value = true
  error.value = null
  try {
    list.value = (await recordCall(ctx, id, outcome)).sort((x, y) => x.start.localeCompare(y.start))
  } catch (e) {
    error.value = e instanceof ServiceError ? e.message : 'Something went wrong.'
  } finally {
    busy.value = false
    cancelling.value = null
  }
}
</script>

<template>
  <main class="mx-auto max-w-5xl p-4">
    <header class="mb-4 flex items-baseline justify-between">
      <h1 class="text-xl font-semibold">Schedule · {{ day }}</h1>
      <span class="text-sm text-muted">Riverside Vet Clinic · Front desk</span>
    </header>

    <UxSpinner v-if="!list && !error" />
    <UxAlert v-else-if="!list && error" tone="danger" title="We could not load the schedule">
      <p>{{ error }}</p>
      <UxButton class="mt-3" variant="secondary" @click="load">Try again</UxButton>
    </UxAlert>

    <template v-else-if="list">
      <!-- XP-01: nothing leaves the schedule in silence -->
      <UxAlert class="mb-4">Nothing is cancelled automatically. Owners who don't answer stay on the schedule and come to your call list 24 hours before.</UxAlert>
      <UxAlert v-if="error" tone="danger" class="mb-4">{{ error }}</UxAlert>

      <div v-if="!list.length" class="rounded-md border border-dashed border-line p-8 text-center text-muted">No appointments tomorrow.</div>

      <div v-else class="grid gap-4 md:grid-cols-[1fr_22rem]">
        <UxCard>
          <table class="w-full text-left text-sm">
            <thead class="text-muted">
              <tr><th class="py-1">Time</th><th>Pet · owner</th><th>Service · vet</th><th>Status</th></tr>
            </thead>
            <tbody>
              <tr v-for="a in list" :key="a.id" class="border-t border-line" :class="{ 'text-muted line-through': a.status.startsWith('cancelled') }">
                <td class="py-2 pr-2 whitespace-nowrap">{{ time(a.start) }}</td>
                <td class="pr-2">{{ a.pet }} · {{ a.owner }}</td>
                <td class="pr-2">{{ a.service }} · {{ a.vet }}</td>
                <td class="no-underline"><UxBadge :tone="LABEL[a.status].tone">{{ LABEL[a.status].text }}</UxBadge></td>
              </tr>
            </tbody>
          </table>
        </UxCard>

        <section>
          <h2 class="mb-2 flex items-center gap-2 font-semibold"><PhoneCall class="size-4" />To call ({{ toCall.length }})</h2>
          <p v-if="!toCall.length" class="text-sm text-muted">Everyone has answered. Nobody to call.</p>
          <ul class="flex flex-col gap-2">
            <li v-for="a in toCall" :key="a.id">
              <UxCard>
                <div class="mb-1 flex justify-between text-sm">
                  <span class="font-medium">{{ time(a.start) }} · {{ a.pet }}</span>
                  <span class="text-muted">in {{ hoursLeft(a.start) }} h</span>
                </div>
                <p class="mb-2 text-sm">{{ a.owner }} · {{ a.phone }}</p>
                <p v-if="a.status === 'unconfirmed'" class="mb-2 text-sm text-warning">Not reached yet. It stays on the schedule.</p>
                <div class="flex flex-wrap gap-2">
                  <UxButton :disabled="busy" @click="record(a.id, 'confirmed')">Confirmed</UxButton>
                  <UxButton variant="secondary" :disabled="busy" @click="cancelling = a">Owner cancels</UxButton>
                  <UxButton v-if="a.status === 'to_call'" variant="ghost" :disabled="busy" @click="record(a.id, 'not_reached')">Not reached</UxButton>
                </div>
              </UxCard>
            </li>
          </ul>
        </section>
      </div>

      <UxDialog :open="!!cancelling" title="Cancel this appointment?" @close="cancelling = null">
        <p class="mb-2 text-sm">It is less than 24 hours before the visit. Tell the owner a late fee of <strong>{{ money(lateFee()) }}</strong> (half the visit fee) applies.</p>
        <p class="mb-4 text-sm font-medium">You can't undo this.</p>
        <div class="flex flex-col gap-2">
          <UxButton block :disabled="busy" @click="cancelling = null">Keep appointment</UxButton>
          <UxButton block variant="danger" :disabled="busy" @click="cancelling && record(cancelling.id, 'cancelled')">Cancel with late fee</UxButton>
        </div>
      </UxDialog>
    </template>
  </main>
</template>
