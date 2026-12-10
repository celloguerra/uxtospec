# Process map: confirm or cancel an appointment

### FL-01 — Confirm or cancel an appointment

Status: active
Origin: P-01, P-02, P-04, HMW-01, HMW-02, HMW-03, DEC-0001

Actors: pet owner, front desk, system.

```mermaid
stateDiagram-v2
  [*] --> booked
  booked --> awaiting: message sent 48 h before
  awaiting --> confirmed: owner confirms
  awaiting --> cancelled_free: owner cancels, 24 h or more before
  awaiting --> to_call: no answer 24 h before
  to_call --> confirmed: front desk reaches the owner
  to_call --> cancelled_late: owner cancels, under 24 h
  to_call --> unconfirmed: owner not reached
  confirmed --> cancelled_late: owner cancels, under 24 h
  confirmed --> attended
  unconfirmed --> attended
  unconfirmed --> no_show
  confirmed --> no_show
  cancelled_free --> [*]
  cancelled_late --> [*]
  attended --> [*]
  no_show --> [*]
```

## Business rules

1. The message goes out 48 hours before the appointment, with a link that needs no login (XP-04).
2. Cancelling 24 hours or more before is free. Under 24 hours, half the visit fee applies (DEC-0001).
3. The link shows the deadline and, after it, the fee, before the owner confirms the cancellation (XP-02).
4. An owner who has not answered by 24 hours before goes to the front desk's "to call" list.
5. The system never cancels an appointment on its own. The nightly job (F-COD-001) stops cancelling (XP-01).
6. Every state is visible on the front desk schedule (XP-01).

## Exceptions

- **Link expired:** the appointment already happened or was cancelled; the page says so and gives the clinic's phone number.
- **Already answered:** opening the link again shows the current state, and allows cancelling if the appointment is still ahead.
- **Late cancellation:** allowed, with the fee shown and an explicit confirmation.
- **Message not delivered:** the owner goes straight to the "to call" list.
