import type { Slice } from '@/lib/slice'

export const ownerConfirmation: Slice = {
  slug: 'owner-confirmation',
  title: 'Owner confirmation',
  routes: [
    { path: '/owner-confirmation', component: () => import('./MessageView.vue') },
    { path: '/owner-confirmation/a/:token', component: () => import('./AppointmentView.vue') },
  ],
  scenarios: [
    { id: 'default', label: 'Awaiting, 48 h before (free to cancel)' },
    { id: 'late', label: 'Awaiting, under 24 h (fee applies)' },
    { id: 'confirmed', label: 'Already confirmed' },
    { id: 'cancelled', label: 'Already cancelled' },
    { id: 'expired', label: 'Link expired (visit in the past)' },
    { id: 'loading', label: 'Loading' },
    { id: 'error', label: 'Service error' },
  ],
}
