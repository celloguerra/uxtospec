import type { AppointmentStatus, OwnerData } from './types'

const HOUR = 3_600_000

/** Initial data per scenario. Times are relative to "now", so each scenario stays in its state. */
export function seed(scenario: string, now = Date.now()): OwnerData {
  // Rounded to the next half hour, so times look like real appointments.
  const base0 = Math.ceil(now / (HOUR / 2)) * (HOUR / 2)
  const at = (hours: number) => new Date(base0 + hours * HOUR).toISOString()
  const base = (startInHours: number, status: AppointmentStatus = 'awaiting'): OwnerData => ({
    clinic: { name: 'Riverside Vet Clinic', phone: '(555) 010-2030', address: '12 River Road' },
    appointment: {
      token: 'k7q2m9',
      ownerFirstName: 'Ana',
      pet: { name: 'Luna', species: 'dog' },
      service: 'Annual check-up',
      vet: 'Dr. Costa',
      start: at(startInHours),
      fee: 60,
      currency: 'USD',
      status,
    },
  })

  switch (scenario) {
    case 'late':
      return base(10)
    case 'confirmed': {
      const d = base(30, 'confirmed')
      d.appointment.answeredAt = at(-2)
      return d
    }
    case 'cancelled': {
      const d = base(30, 'cancelled_free')
      d.appointment.answeredAt = at(-2)
      return d
    }
    case 'expired':
      return base(-3, 'attended')
    default:
      return base(48)
  }
}
