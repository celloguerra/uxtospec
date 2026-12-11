// Simulated service for the owner's link. Business rules follow FL-01 and DEC-0001.

import { sessionStore } from '@/lib/session'
import { ServiceError, simulate } from '@/lib/service'
import { seed } from './seed'
import type { CancellationTerms, OwnerData } from './types'

const FREE_HOURS = 24 // DEC-0001: free up to 24 hours before
const LATE_FEE_SHARE = 0.5 // DEC-0001: half the visit fee after that

export interface Context {
  scenario: string
  session: string
  slow: boolean
  reset: boolean
}

const store = (c: Context) => sessionStore<OwnerData>('owner-confirmation', c.scenario, c.session, () => seed(c.scenario), c.reset)

export function termsFor(start: string, fee: number, now = Date.now()): CancellationTerms {
  const freeUntil = new Date(new Date(start).getTime() - FREE_HOURS * 3_600_000)
  const free = now < freeUntil.getTime()
  return { free, freeUntil: freeUntil.toISOString(), fee: free ? 0 : fee * LATE_FEE_SHARE }
}

/** The link is open while the visit is ahead and not cancelled. */
export function isOpen(d: OwnerData, now = Date.now()) {
  const a = d.appointment
  return new Date(a.start).getTime() > now && (a.status === 'awaiting' || a.status === 'confirmed')
}

export function getAppointment(c: Context, token: string) {
  return simulate(() => {
    const d = store(c).read()
    if (d.appointment.token !== token) throw new ServiceError('Link not found.', 'not_found')
    return d
  }, c)
}

export function confirm(c: Context) {
  return simulate(() => {
    const s = store(c)
    const d = s.read()
    if (!isOpen(d) || d.appointment.status !== 'awaiting') throw new ServiceError('This appointment can no longer be confirmed.', 'closed')
    d.appointment.status = 'confirmed'
    d.appointment.answeredAt = new Date().toISOString()
    s.write(d)
    return d
  }, c)
}

export function cancel(c: Context) {
  return simulate(() => {
    const s = store(c)
    const d = s.read()
    if (!isOpen(d)) throw new ServiceError('This appointment can no longer be cancelled.', 'closed')
    const t = termsFor(d.appointment.start, d.appointment.fee)
    d.appointment.status = t.free ? 'cancelled_free' : 'cancelled_late'
    d.appointment.cancellationFee = t.fee
    d.appointment.answeredAt = new Date().toISOString()
    s.write(d)
    return d
  }, c)
}
