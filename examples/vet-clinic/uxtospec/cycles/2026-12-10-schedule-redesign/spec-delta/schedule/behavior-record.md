# Behavior record — schedule

Extracted from the prototype of slice `front-desk-schedule`, round 01 (tag `proto/2026-12-10-schedule-redesign/front-desk-schedule/r01`), and reviewed by the designer.
Source code: `prototype/app/src/slices/front-desk-schedule/`.

## Screens and routes

| Screen | Route | How to get there |
| --- | --- | --- |
| Schedule with the "to call" list | `#/front-desk-schedule` | Front desk computer, next day's schedule |
| Cancel dialog | (on the schedule) | "Owner cancels" on an item of the list |

## States

| Scenario | What the front desk sees |
| --- | --- |
| `default` | Tomorrow's appointments with a status badge each; "To call (4)" with time left |
| `all-answered` | Every appointment answered; "Everyone has answered. Nobody to call." |
| `empty` | "No appointments tomorrow." |
| `loading` | Loading spinner |
| `error` | "We could not load the schedule", "Try again" |

## Business rules

| Rule | Where in the prototype |
| --- | --- |
| An appointment with no answer under 24 hours before is "to call" (FL-01 rule 4) | `service.ts`, `CALL_HOURS` and `derive()` |
| Nothing is cancelled automatically; "Not reached" keeps the appointment (FL-01 rule 5) | `service.ts`, `recordCall()` |
| A cancellation by phone under 24 hours is late: half the visit fee (DEC-0001) | `service.ts`, `LATE_FEE_SHARE` |
| Only items on the list ("to call" or "not reached") take a call outcome | `service.ts`, `recordCall()` |
| Keeping is the default in the cancel dialog (DEC-0005) | `ScheduleView.vue`, dialog |
| Every state is visible, cancelled rows crossed out (FL-01 rule 6) | `ScheduleView.vue`, `LABEL` |

## Exceptions

| Exception | Behavior |
| --- | --- |
| Owner not reached | Status "Not reached", stays on the schedule and on the list, "Not reached yet. It stays on the schedule." |
| Outcome on an item already answered | "This appointment is no longer waiting for a call." |
| Service does not answer | Error message and "Try again" |

## Interface copy

| Where | Text |
| --- | --- |
| Banner | "Nothing is cancelled automatically. Owners who don't answer stay on the schedule and come to your call list 24 hours before." |
| Status badges | "Message sent", "To call", "Confirmed", "Not reached", "Cancelled, free", "Cancelled, late fee" |
| List title | "To call (<n>)"; empty: "Everyone has answered. Nobody to call." |
| List item | "<time> · <pet>", "in <n> h", "<owner> · <phone>"; buttons "Confirmed", "Owner cancels", "Not reached" |
| Dialog | "Cancel this appointment?" "It is less than 24 hours before the visit. Tell the owner a late fee of <fee> (half the visit fee) applies." "You can't undo this." Buttons "Keep appointment", "Cancel with late fee" |

## Data

From `types.ts`.

| Entity | Field | Type | Notes |
| --- | --- | --- | --- |
| ScheduleAppointment | `id` | string | |
| | `start` | date-time | |
| | `pet`, `owner`, `phone`, `service`, `vet` | string | |
| | `status` | `awaiting` \| `to_call` \| `confirmed` \| `unconfirmed` \| `cancelled_free` \| `cancelled_late` | `to_call` is derived from `awaiting` and the time left |
| | `answeredBy` | `owner` \| `front_desk`, optional | Who gave the answer |
| | `note` | string, optional | What the front desk recorded about the call |
