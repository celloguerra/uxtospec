# Spec: schedule

Cycle: 2026-12-10-schedule-redesign. Delta type: new capability (the whole spec is added).
Slices: front-desk-schedule (approved, round 01).
Prototype: `cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/prototype.html` (tag `proto/2026-12-10-schedule-redesign/front-desk-schedule/r01`).
Behavior record: [behavior-record.md](behavior-record.md).

## Context and problem

Appointments with no confirmation are cancelled by a nightly job, in silence. Pets arrive for visits that are no longer on the schedule, and the front desk calls about forty owners every afternoon to avoid it (P-01, D-001).

## Goal

The front desk sees every appointment's state, calls only the owners who have not answered 24 hours before, and no appointment leaves the schedule without a person deciding it.

## Flows

FL-01, front desk side ([process map](../../define/process-map/fl-01-confirm-or-cancel.md)). The owner side is in [appointment-confirmation](../appointment-confirmation/spec.md).

```mermaid
stateDiagram-v2
  awaiting --> to_call: no answer 24 h before
  to_call --> confirmed: front desk reaches the owner
  to_call --> cancelled_late: owner cancels by phone
  to_call --> unconfirmed: owner not reached
  unconfirmed --> confirmed: reached on a later call
  unconfirmed --> cancelled_late: owner cancels by phone
```

## Requirements and acceptance criteria

### R-007 — Every state is visible on the schedule

Status: active

- **Given** tomorrow's schedule, **when** the front desk opens it, **then** each appointment shows one of: message sent, to call, confirmed, not reached, cancelled free, cancelled with late fee.
- **Given** a cancelled appointment, **then** it stays on the schedule, crossed out, with its kind of cancellation.

Origin: P-01, V-009, FL-01, XP-01

### R-008 — "To call" list, 24 hours before

Status: active

- **Given** an appointment with no answer from the owner, **when** it is under 24 hours away, **then** it appears on the "to call" list with the owner's phone and the hours left, in order of time.
- **Given** every owner has answered, **then** the list says "Everyone has answered. Nobody to call."

Origin: P-01, V-008, FL-01

### R-009 — Record that the owner confirmed by phone

Status: active

- **Given** an item on the list, **when** the front desk taps "Confirmed", **then** the appointment becomes confirmed, records that the front desk got the answer, and leaves the list.

Origin: P-01, V-008

### R-010 — Not reached: the appointment stays

Status: active

- **Given** an item on the list, **when** the front desk taps "Not reached", **then** the appointment becomes "Not reached", stays on the schedule and on the list, and can still be confirmed or cancelled on a later call.
- **Given** any appointment, **then** the system never cancels it on its own. The nightly cancellation job is turned off.

Origin: P-01, V-009, D-001, FL-01, XP-01

### R-011 — Cancel by phone with the late fee

Status: active

- **Given** an item on the list, **when** the front desk taps "Owner cancels", **then** a dialog shows the late fee to tell the owner and "You can't undo this", with "Keep appointment" first.
- **When** the front desk taps "Cancel with late fee", **then** the appointment becomes cancelled with the late fee. **When** it taps "Keep appointment", **then** nothing changes.

Origin: P-04, V-010, DEC-0001, DEC-0005

### R-012 — Empty schedule and service error

Status: active
Unvalidated: states not covered by the test protocol

- **Given** no appointments tomorrow, **then** the schedule says "No appointments tomorrow."
- **Given** the schedule cannot be loaded, **then** it shows "We could not load the schedule" and "Try again".

Origin: P-01, FL-01

## Business rules

1. An appointment with no answer under 24 hours before goes to the "to call" list (FL-01 rule 4).
2. The system never cancels an appointment on its own (FL-01 rule 5, D-001).
3. A cancellation by phone under 24 hours costs half the visit fee (DEC-0001); the owner side states the same terms.
4. Keeping is the default when cancelling (DEC-0005).

## States and exceptions

See the [behavior record](behavior-record.md#states) and [exceptions](behavior-record.md#exceptions).

## Reference data model

See the [behavior record](behavior-record.md#data). It shares the appointment with [appointment-confirmation](../appointment-confirmation/behavior-record.md#data); the development team decides the actual model.

## Interface copy

See the [behavior record](behavior-record.md#interface-copy).

## Experience requirements

- WCAG 2.2 AA. Status is never shown by color alone: every badge has text.
- Nothing changes without whoever it affects seeing it (XP-01).
- The list updates as soon as an outcome is recorded, with no reload.

## Validation evidence

| Round | Participants | Result |
| --- | --- | --- |
| 01 | U-07, U-08 (front desk) | List found and worked without help (V-008); trust that nothing disappears (V-009); fee told before cancelling (V-010); wish to know if the message was read (V-011, severity 1, waits for Q-04). Approved |

## Open questions

### Q-06 — What happens when an owner refuses to pay the late fee?

Audience: business
Status: open

Origin: V-010, cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-08.md (00:04:20)

### Q-07 — How does the system learn that a reminder was not delivered?

Audience: development
Status: open

FL-01 sends an owner whose message was not delivered straight to the list. The prototype does not model delivery, and the answer depends on the channel (Q-04). Related: V-011.

Origin: FL-01, Q-04, V-011

## Traceability

Generated: `uxtospec check --matrix`.

## History

| Date | Cycle | Change |
| --- | --- | --- |
| 2026-12-10 | 2026-12-10-schedule-redesign | Created from the cycle's spec delta |
