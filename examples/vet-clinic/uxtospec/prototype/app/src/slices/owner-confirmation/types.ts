// Reference data model for the spec (capability: appointment-confirmation).

export type AppointmentStatus = 'awaiting' | 'confirmed' | 'cancelled_free' | 'cancelled_late' | 'attended' | 'no_show'

export interface Clinic {
  name: string
  phone: string
  address: string
}

export interface Appointment {
  token: string // from the message link; no login (XP-04)
  ownerFirstName: string
  pet: { name: string; species: string }
  service: string
  vet: string
  start: string // ISO date-time
  fee: number // visit fee
  currency: string
  status: AppointmentStatus
  answeredAt?: string
  cancellationFee?: number // set when cancelled late (DEC-0001)
}

/** What cancelling now would mean, shown before the owner decides (XP-02). */
export interface CancellationTerms {
  free: boolean
  freeUntil: string // ISO: 24 hours before the start
  fee: number // 0 when free, half the visit fee after the deadline
}

export interface OwnerData {
  clinic: Clinic
  appointment: Appointment
}
