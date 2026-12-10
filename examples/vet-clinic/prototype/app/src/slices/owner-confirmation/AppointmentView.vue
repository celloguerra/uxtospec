<script setup lang="ts">
// The page behind the message link (FL-01, owner side).
import { CalendarClock, MapPin, Phone, Stethoscope } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { UxAlert, UxBadge, UxButton, UxCard, UxDialog, UxSpinner } from '@/design-system'
import { ServiceError } from '@/lib/service'
import { dateTime, money, shortDateTime } from './format'
import { cancel, confirm, getAppointment, isOpen, termsFor } from './service'
import type { OwnerData } from './types'
import { useContext } from './useContext'

const route = useRoute()
const ctx = useContext()
const data = ref<OwnerData | null>(null)
const error = ref<string | null>(null)
const busy = ref(false)
const asking = ref(false)
const justAnswered = ref(false)

const a = computed(() => data.value?.appointment)
const terms = computed(() => (a.value ? termsFor(a.value.start, a.value.fee) : null))
const open = computed(() => (data.value ? isOpen(data.value) : false))

async function load() {
  error.value = null
  try {
    data.value = await getAppointment(ctx, route.params.token as string)
  } catch (e) {
    error.value = e instanceof ServiceError ? e.message : 'Something went wrong.'
  }
}
onMounted(load)

async function act(fn: typeof confirm) {
  busy.value = true
  error.value = null
  try {
    data.value = await fn(ctx)
    justAnswered.value = true
  } catch (e) {
    error.value = e instanceof ServiceError ? e.message : 'Something went wrong.'
  } finally {
    busy.value = false
    asking.value = false
  }
}
</script>

<template>
  <main class="mx-auto max-w-md p-4">
    <p class="mb-4 text-sm text-muted">{{ data?.clinic.name ?? 'Riverside Vet Clinic' }}</p>

    <UxSpinner v-if="!data && !error" />

    <UxAlert v-else-if="!data && error" tone="danger" title="We could not load your appointment">
      <p>{{ error }} Try again, or call the clinic.</p>
      <div class="mt-3 flex gap-2">
        <UxButton variant="secondary" @click="load">Try again</UxButton>
      </div>
    </UxAlert>

    <template v-else-if="data && a && terms">
      <h1 class="mb-3 text-xl font-semibold">{{ a.pet.name }}'s appointment</h1>

      <UxCard class="mb-4">
        <div class="mb-3 flex items-center justify-between">
          <span class="font-medium">{{ a.service }}</span>
          <UxBadge v-if="a.status === 'awaiting'" tone="warning">Not confirmed</UxBadge>
          <UxBadge v-else-if="a.status === 'confirmed'" tone="success">Confirmed</UxBadge>
          <UxBadge v-else-if="a.status === 'cancelled_free' || a.status === 'cancelled_late'" tone="danger">Cancelled</UxBadge>
          <UxBadge v-else>Past visit</UxBadge>
        </div>
        <ul class="flex flex-col gap-2 text-sm">
          <li class="flex items-center gap-2"><CalendarClock class="size-4 text-muted" />{{ dateTime(a.start) }}</li>
          <li class="flex items-center gap-2"><Stethoscope class="size-4 text-muted" />{{ a.vet }}</li>
          <li class="flex items-center gap-2"><MapPin class="size-4 text-muted" />{{ data.clinic.address }}</li>
        </ul>
      </UxCard>

      <UxAlert v-if="error" tone="danger" class="mb-4">{{ error }}</UxAlert>

      <!-- Result of the owner's answer -->
      <UxAlert v-if="justAnswered && a.status === 'confirmed'" tone="success" title="Appointment confirmed" class="mb-4">
        See you on {{ shortDateTime(a.start) }}.
      </UxAlert>
      <UxAlert v-if="a.status === 'cancelled_free'" tone="info" title="Appointment cancelled" class="mb-4">
        No charge. Need another time? Call {{ data.clinic.phone }}.
      </UxAlert>
      <UxAlert v-if="a.status === 'cancelled_late'" tone="warning" title="Appointment cancelled" class="mb-4">
        A late cancellation fee of {{ money(a.cancellationFee ?? 0, a.currency) }} applies. Need another time? Call {{ data.clinic.phone }}.
      </UxAlert>

      <!-- Link expired: the visit is in the past -->
      <UxAlert v-if="!open && (a.status === 'attended' || a.status === 'no_show' || new Date(a.start).getTime() < Date.now())" tone="info" title="This link has expired" class="mb-4">
        This visit has already happened. For a new appointment, call {{ data.clinic.phone }}.
      </UxAlert>

      <template v-if="open">
        <!-- XP-02: the consequence is visible before acting -->
        <p v-if="terms.free" class="mb-4 text-sm">Free cancellation until {{ shortDateTime(terms.freeUntil) }}.</p>
        <p v-else class="mb-4 text-sm text-warning">
          Cancelling now costs {{ money(terms.fee, a.currency) }}, half the visit fee. Free cancellation ended
          {{ shortDateTime(terms.freeUntil) }}.
        </p>

        <div class="flex flex-col gap-2">
          <UxButton v-if="a.status === 'awaiting'" block :disabled="busy" @click="act(confirm)">Confirm appointment</UxButton>
          <UxButton block variant="secondary" :disabled="busy" @click="asking = true">Cancel appointment</UxButton>
        </div>
      </template>

      <p class="mt-6 flex items-center gap-2 text-sm text-muted"><Phone class="size-4" />Questions? Call {{ data.clinic.phone }}.</p>

      <UxDialog :open="asking" title="Cancel this appointment?" @close="asking = false">
        <p v-if="terms.free" class="mb-4 text-sm">It is free to cancel until {{ shortDateTime(terms.freeUntil) }}.</p>
        <p v-else class="mb-4 text-sm">
          It is less than 24 hours before the visit. A fee of <strong>{{ money(terms.fee, a.currency) }}</strong> (half the visit fee) will
          be charged.
        </p>
        <!-- DEC-0005: keeping is the default; the destructive action comes second and names its cost. -->
        <p v-if="!terms.free" class="mb-4 text-sm font-medium">You can't undo this.</p>
        <div class="flex flex-col gap-2">
          <UxButton block :disabled="busy" @click="asking = false">Keep appointment</UxButton>
          <UxButton block variant="danger" :disabled="busy" @click="act(cancel)">
            {{ terms.free ? 'Cancel appointment' : `Cancel and pay ${money(terms.fee, a.currency)}` }}
          </UxButton>
        </div>
      </UxDialog>
    </template>
  </main>
</template>
