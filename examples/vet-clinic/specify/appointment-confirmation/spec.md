# Spec: appointment-confirmation

Cycle: 2026-12-10-schedule-redesign. Delta type: new capability (the whole spec is added).
Slices: owner-confirmation (approved, round 02).
Prototype: `cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/prototype.html` (tag `proto/2026-12-10-schedule-redesign/owner-confirmation/r02`).
Behavior record: [behavior-record.md](behavior-record.md).

## Context and problem

Confirming a visit depends on a phone call from the front desk, about forty every afternoon (P-02). Owners do not know the cancellation rule before they cancel (P-04). Unconfirmed appointments are cancelled overnight in silence (P-01), which this capability's second slice addresses.

## Goal

Owners confirm or cancel their visit from a message, without a call and without an account, knowing the deadline and the fee before they act.

## Flows

FL-01, owner side ([process map](../../define/process-map/fl-01-confirm-or-cancel.md)).

```mermaid
stateDiagram-v2
  [*] --> awaiting: message sent 48 h before
  awaiting --> confirmed: owner confirms
  awaiting --> cancelled_free: cancels, 24 h or more before
  awaiting --> cancelled_late: cancels, under 24 h
  confirmed --> cancelled_free: cancels, 24 h or more before
  confirmed --> cancelled_late: cancels, under 24 h
```

## Requirements and acceptance criteria

### R-001 — Reminder message with a link, 48 hours before

Status: active

The system sends the owner a message 48 hours before the appointment, with the pet, service, vet, date and time, and a link to the appointment page that works without login.

- **Given** an appointment 48 hours ahead, **when** the reminder time comes, **then** the owner receives the message with a link unique to that appointment.
- **Given** the link, **when** the owner opens it, **then** the appointment page opens with no login.

Origin: P-02, V-001, FL-01, XP-04

### R-002 — Confirm from the link

Status: active

- **Given** an awaiting appointment, **when** the owner taps "Confirm appointment", **then** it becomes confirmed and the page shows "Appointment confirmed. See you on <date, time>."
- **Given** a confirmed appointment, **when** the owner opens the link again, **then** the page shows "Confirmed" and still offers cancelling while the visit is ahead.

Origin: P-02, V-001, V-007

### R-003 — Free cancellation up to 24 hours before

Status: active

- **Given** an appointment 24 hours or more ahead, **when** the owner opens the page, **then** it shows "Free cancellation until <start minus 24 hours>".
- **Given** the same appointment, **when** the owner cancels and confirms in the dialog, **then** it becomes `cancelled_free` and the page shows "No charge".

Origin: P-04, V-002, V-007, DEC-0001

### R-004 — Late cancellation shows the fee and defaults to keeping

Status: active

- **Given** an appointment under 24 hours ahead, **when** the owner opens the page, **then** it shows that cancelling costs half the visit fee, with the amount.
- **Given** the same appointment, **when** the owner taps "Cancel appointment", **then** a dialog shows the fee and "You can't undo this", with "Keep appointment" first and "Cancel and pay <fee>" second.
- **When** the owner taps "Cancel and pay <fee>", **then** the appointment becomes `cancelled_late`, `cancellationFee` is recorded and the page states the fee.
- **When** the owner taps "Keep appointment", **then** nothing changes.

Origin: P-04, V-002, V-006, DEC-0001, DEC-0005

### R-005 — Expired link

Status: active
Unvalidated: exception not covered by the test protocol; the behavior comes from FL-01

- **Given** an appointment in the past, **when** the owner opens the link, **then** the page says the link has expired and gives the clinic's phone, with no actions.

Origin: P-02, FL-01

### R-006 — The service does not answer

Status: active
Unvalidated: error state, not tested with users

- **Given** the appointment cannot be loaded, **when** the page opens, **then** it shows "We could not load your appointment", a "Try again" button and the clinic's phone.

Origin: P-02, FL-01

## Business rules

1. Free cancellation until 24 hours before the start; after that, half the visit fee (DEC-0001).
2. The link is open while the visit is ahead and not cancelled.
3. Cancelling with a fee always takes a second, deliberate tap on a button that names the cost (DEC-0005).
4. The system never cancels an appointment on its own (FL-01 rule 5): see [schedule](../schedule/spec.md), R-010.

## States and exceptions

See the [behavior record](behavior-record.md#states) and [exceptions](behavior-record.md#exceptions).

## Reference data model

See the [behavior record](behavior-record.md#data). The development team decides the actual model.

## Interface copy

See the [behavior record](behavior-record.md#interface-copy). Text in the project's language; amounts and dates formatted for the owner's locale.

## Experience requirements

- WCAG 2.2 AA. Buttons at least 44 × 44 px; the dialog traps focus and closes with Escape on "Keep appointment".
- Every change is visible to whoever it affects (XP-01). The consequence comes before the action (XP-02). One tap from the message, no account (XP-04).
- The page loads with the message's mobile data in under 2 seconds; a loading state shows after 300 ms.

## Validation evidence

| Round | Participants | Result |
| --- | --- | --- |
| 01 | U-02, U-03, U-04 | Confirming works (V-001); fee read before deciding (V-002); accidental paid cancellation (V-003, severity 3) → DEC-0005; rescheduling wanted (V-004 → P-05, later cycle) |
| 02 | U-05, U-06 | No accidental cancellation (V-006); confirming and free cancellation still work (V-007). Approved |

## Open questions

### Q-04 — Which channel sends the reminder, and can the current system send it?

Audience: development
Status: open

Text message, a chat app or email. The constraint is the current system (F-INT-014).

Origin: R-001, F-INT-014

### Q-05 — How does billing receive the late cancellation fee?

Audience: development
Status: open

Billing is out of scope (DEC-0002), but R-004 records a fee that billing must charge.

Origin: R-004, DEC-0002

## Traceability

Generated: `uxtospec check --matrix`.

## History

| Date | Cycle | Change |
| --- | --- | --- |
| 2026-12-10 | 2026-12-10-schedule-redesign | Created from the cycle's spec delta |
