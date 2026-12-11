import type { Slice } from '@/lib/slice'

export const frontDeskSchedule: Slice = {
  slug: 'front-desk-schedule',
  title: 'Front desk schedule',
  routes: [{ path: '/front-desk-schedule', component: () => import('./ScheduleView.vue') }],
  scenarios: [
    { id: 'default', label: 'Tomorrow, mixed answers' },
    { id: 'all-answered', label: 'Everyone answered (nobody to call)' },
    { id: 'empty', label: 'No appointments tomorrow' },
    { id: 'loading', label: 'Loading' },
    { id: 'error', label: 'Service error' },
  ],
}
