# Problem statements

Global register. Each problem: who suffers, what, in what context, and the impact. Problems stay across cycles.

## schedule

### P-01 — Appointments vanish from the schedule without anyone being told

Module: schedule, confirmation
Profile: front desk, pet owner
Status: active

Every night, the system cancels tomorrow's unconfirmed appointments, and neither the front desk nor the owner is told. The front desk finds the gap in the morning and cannot explain it, owners may come for a visit that no longer exists, and charges come out wrong.

Origin: D-001, F-COD-001, F-INT-008, F-SUP-001, F-INT-009

### P-03 — Vet blocks do not reach the front desk schedule

Module: schedule
Profile: front desk, vet
Status: active

Blocks made in the vet app often do not show at the front desk. The front desk books on top of them, then calls owners to reschedule, and keeps a side spreadsheet to avoid it.

Origin: D-003, F-INT-002, F-INT-003, F-INT-004, F-INT-005, F-SUP-002

## confirmation

### P-02 — Confirming an appointment takes a phone call from the front desk

Module: confirmation
Profile: front desk, pet owner
Status: active

The only way to confirm is a call from the front desk, about forty every afternoon. Owners cannot confirm or cancel on their own, and an unanswered call leaves the appointment exposed to the nightly cancellation.

Origin: D-004, F-INT-006, F-INT-007, F-INT-001, F-INT-012

### P-04 — Owners cannot know the cancellation rule before they cancel

Module: schedule, confirmation
Profile: pet owner
Status: active

The rule the clinic wants (DEC-0001) is not the one the system applies, and nothing shows the owner the deadline or the fee. Owners cancel by phone without knowing the consequence.

Origin: D-002, D-005, F-INT-013, F-COD-002

### P-05 — Owners who cannot make it can only cancel, not move the visit

Module: schedule, confirmation
Profile: pet owner
Status: active

When the time no longer works, the link offers only confirm or cancel. Owners would rather move the visit, and expect to call for that, which brings back the calls the cycle is removing. Found in user testing; outside this cycle's scope (DEC-0002).

Origin: V-004
