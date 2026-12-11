import type { ScheduleAppointment, ScheduleStatus } from './types'

const HOUR = 3_600_000

/**
 * Tomorrow's schedule, seen at the current time. Appointments start tomorrow from 9 am.
 * Those under 24 hours away with no answer show up on the "to call" list.
 */
export function seed(scenario: string, now = Date.now()): ScheduleAppointment[] {
  if (scenario === 'empty') return []
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const at = (h: number, m = 0) => {
    const d = new Date(tomorrow)
    d.setHours(h, m, 0, 0)
    return d.toISOString()
  }
  const row = (id: string, h: number, m: number, pet: string, owner: string, service: string, vet: string, status: ScheduleStatus, answeredBy?: 'owner'): ScheduleAppointment => ({
    id, start: at(h, m), pet, owner, phone: `(555) 010-${id.padStart(4, '0')}`, service, vet, status, answeredBy,
  })
  const all = [
    row('1101', 9, 0, 'Luna', 'Ana P.', 'Annual check-up', 'Dr. Costa', 'confirmed', 'owner'),
    row('1102', 9, 30, 'Thor', 'Ben K.', 'Vaccination', 'Dr. Costa', 'awaiting'),
    row('1103', 10, 0, 'Mia', 'Clara S.', 'Dental cleaning', 'Dr. Ito', 'cancelled_free', 'owner'),
    row('1104', 10, 30, 'Bob', 'Dan R.', 'Follow-up', 'Dr. Ito', 'awaiting'),
    row('1105', 11, 0, 'Nina', 'Eva M.', 'Vaccination', 'Dr. Costa', 'confirmed', 'owner'),
    row('1106', 14, 0, 'Max', 'Felipe O.', 'Skin exam', 'Dr. Costa', 'awaiting'),
    row('1107', 15, 30, 'Kiwi', 'Gina T.', 'Annual check-up', 'Dr. Ito', 'cancelled_late', 'owner'),
    row('1108', 16, 0, 'Rex', 'Hugo L.', 'Vaccination', 'Dr. Ito', 'awaiting'),
  ]
  if (scenario === 'all-answered') {
    return all.map((a) => (a.status === 'awaiting' ? { ...a, status: 'confirmed', answeredBy: 'owner' } : a))
  }
  return all
}
