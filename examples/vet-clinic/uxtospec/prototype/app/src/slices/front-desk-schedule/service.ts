// Simulated schedule service for the front desk. Rules follow FL-01 and DEC-0001.

import { sessionStore } from '@/lib/session'
import { ServiceError, simulate } from '@/lib/service'
import { seed } from './seed'
import type { ScheduleAppointment } from './types'

const CALL_HOURS = 24 // FL-01 rule 4: no answer 24 h before → to call
const LATE_FEE_SHARE = 0.5 // DEC-0001
export const VISIT_FEE = 60

export interface Context {
  scenario: string
  session: string
  slow: boolean
  reset: boolean
}

const store = (c: Context) => sessionStore<ScheduleAppointment[]>('front-desk-schedule', c.scenario, c.session, () => seed(c.scenario), c.reset)

/** An appointment still awaiting an answer under 24 h before goes to the "to call" list. Never cancelled (FL-01 rule 5). */
function derive(a: ScheduleAppointment, now = Date.now()): ScheduleAppointment {
  const hours = (new Date(a.start).getTime() - now) / 3_600_000
  return a.status === 'awaiting' && hours < CALL_HOURS ? { ...a, status: 'to_call' } : a
}

export const lateFee = () => VISIT_FEE * LATE_FEE_SHARE

export function getSchedule(c: Context) {
  return simulate(() => store(c).read().map((a) => derive(a)).sort((x, y) => x.start.localeCompare(y.start)), c)
}

type Outcome = 'confirmed' | 'cancelled' | 'not_reached'

/** What the front desk records after calling an owner on the list. */
export function recordCall(c: Context, id: string, outcome: Outcome) {
  return simulate(() => {
    const s = store(c)
    const all = s.read()
    const a = all.find((x) => x.id === id)
    if (!a) throw new ServiceError('Appointment not found.')
    const current = derive(a).status
    if (current !== 'to_call' && current !== 'unconfirmed') throw new ServiceError('This appointment is no longer waiting for a call.')
    if (outcome === 'confirmed') Object.assign(a, { status: 'confirmed', answeredBy: 'front_desk' })
    // Under 24 h, a cancellation is late: half the fee (DEC-0001).
    if (outcome === 'cancelled') Object.assign(a, { status: 'cancelled_late', answeredBy: 'front_desk' })
    if (outcome === 'not_reached') Object.assign(a, { status: 'unconfirmed', note: 'Owner not reached' })
    s.write(all)
    return all.map((x) => derive(x))
  }, c)
}
