# Behavior record — appointment-confirmation

Extracted from the prototype of slice `owner-confirmation`, round 02 (tag `proto/2026-12-10-schedule-redesign/owner-confirmation/r02`), and reviewed by the designer.
Source code: `prototype/app/src/slices/owner-confirmation/`.

## Screens and routes

| Screen | Route | How to get there |
| --- | --- | --- |
| Reminder message | `#/owner-confirmation` | Stands for the message on the owner's phone, 48 hours before |
| Appointment page | `#/owner-confirmation/a/:token` | The link in the message; no login |
| Cancel dialog | (on the appointment page) | "Cancel appointment" |

## States

| Scenario | What the owner sees |
| --- | --- |
| `default` | Appointment card, "Not confirmed", "Free cancellation until <date>", Confirm and Cancel buttons |
| `late` | Same, with "Cancelling now costs $30.00, half the visit fee. Free cancellation ended <date>." |
| `confirmed` | "Confirmed" badge; Cancel still available while the visit is ahead |
| `cancelled` | "Cancelled" badge and the cancellation message; no actions |
| `expired` | "Past visit" badge, "This link has expired", clinic phone; no actions |
| `loading` | "Loading…" |
| `error` | "We could not load your appointment", "Try again" and the clinic phone |

## Business rules

| Rule | Where in the prototype |
| --- | --- |
| Free cancellation until 24 hours before the start (DEC-0001) | `service.ts`, `FREE_HOURS` and `termsFor()` |
| After that, the fee is half the visit fee (DEC-0001) | `service.ts`, `LATE_FEE_SHARE` |
| The link is open while the visit is ahead and not cancelled | `service.ts`, `isOpen()` |
| Only an awaiting appointment can be confirmed | `service.ts`, `confirm()` |
| A confirmed appointment can still be cancelled, with the same terms | `service.ts`, `cancel()` |
| Keeping is the default in the cancel dialog; cancelling with a fee names its cost (DEC-0005) | `AppointmentView.vue`, dialog |

## Exceptions

| Exception | Behavior |
| --- | --- |
| Link for a past visit | "This link has expired. This visit has already happened. For a new appointment, call <phone>." |
| Link opened again after answering | Shows the current state; Cancel available if the visit is ahead |
| Unknown token | "Link not found." with "Try again" and the phone |
| Service does not answer | Error message, "Try again", phone |
| Confirm or cancel after the link closed | "This appointment can no longer be confirmed / cancelled." |

## Interface copy

| Where | Text |
| --- | --- |
| Message | "Hi <first name>, this is <clinic>. <pet> has an <service> with <vet> on <date, time>. Please confirm or cancel here: <link>" |
| Free terms | "Free cancellation until <date, time>." |
| Late terms | "Cancelling now costs <fee>, half the visit fee. Free cancellation ended <date, time>." |
| Dialog title | "Cancel this appointment?" |
| Dialog, free | "It is free to cancel until <date, time>." Buttons: "Keep appointment", "Cancel appointment" |
| Dialog, late | "It is less than 24 hours before the visit. A fee of <fee> (half the visit fee) will be charged." "You can't undo this." Buttons: "Keep appointment", "Cancel and pay <fee>" |
| Confirmed | "Appointment confirmed. See you on <date, time>." |
| Cancelled, free | "Appointment cancelled. No charge. Need another time? Call <phone>." |
| Cancelled, late | "Appointment cancelled. A late cancellation fee of <fee> applies. Need another time? Call <phone>." |

## Data

From `types.ts`.

| Entity | Field | Type | Notes |
| --- | --- | --- | --- |
| Appointment | `token` | string | In the link; identifies the appointment without login |
| | `ownerFirstName` | string | Used in the message only |
| | `pet` | { name, species } | |
| | `service` | string | |
| | `vet` | string | |
| | `start` | date-time | |
| | `fee` | number | Visit fee, in `currency` |
| | `currency` | string | ISO 4217 |
| | `status` | `awaiting` \| `confirmed` \| `cancelled_free` \| `cancelled_late` \| `attended` \| `no_show` | States of FL-01 on the owner side |
| | `answeredAt` | date-time, optional | When the owner confirmed or cancelled |
| | `cancellationFee` | number, optional | Set when cancelled late |
| Clinic | `name`, `phone`, `address` | string | |
| CancellationTerms (derived) | `free`, `freeUntil`, `fee` | boolean, date-time, number | Computed, shown before cancelling |
