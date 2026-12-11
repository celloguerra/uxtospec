// Reference data model for the spec (capability: schedule).

export type ScheduleStatus =
  | 'awaiting' // message sent, no answer yet, 24 h or more before
  | 'to_call' // no answer and under 24 h: on the front desk's list (FL-01 rule 4)
  | 'confirmed'
  | 'unconfirmed' // front desk could not reach the owner; stays on the schedule (FL-01 rule 5)
  | 'cancelled_free'
  | 'cancelled_late'

export interface ScheduleAppointment {
  id: string
  start: string // ISO date-time
  pet: string
  owner: string
  phone: string
  service: string
  vet: string
  status: ScheduleStatus
  answeredBy?: 'owner' | 'front_desk'
  note?: string // what the front desk recorded about the call
}
