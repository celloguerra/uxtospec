# User manual, scheduling module (v2.3, March 2024)

Source: documentation
Raw file: discover/sources/documentation/raw/scheduling-system-manual.md
Processed by: agent (AI) on 2026-12-10

## Summary

The official user manual of the scheduling module, version 2.3, dated March 2024. Two sections: cancelling appointments and blocking time slots. It describes intent at that date.

## Findings

### F-DOC-001 — The front desk cancels on the schedule screen

Module: schedule
Type: flow
Status: active

Cancellation is done by the front desk, on the schedule screen, with the "Cancel" button.

Origin: discover/sources/documentation/raw/scheduling-system-manual.md (section 4.1, v2.3, March 2024)

### F-DOC-002 — Cancellation allowed up to 2 hours before; after that, a no-show

Module: schedule
Type: rule
Status: active

Cancellations are allowed up to 2 hours before the appointment. After that, the system records the appointment as a no-show.

Origin: discover/sources/documentation/raw/scheduling-system-manual.md (section 4.2, v2.3, March 2024)

### F-DOC-003 — No automatic cancellation

Module: schedule
Type: rule
Status: active

Every appointment stays on the schedule until a user cancels it or it is attended.

Origin: discover/sources/documentation/raw/scheduling-system-manual.md (section 4.3, v2.3, March 2024)

### F-DOC-004 — Vet blocks show up immediately on the front desk schedule

Module: schedule
Type: rule
Status: active

Vets block slots in the mobile app, and the block shows up immediately on the front desk schedule.

Origin: discover/sources/documentation/raw/scheduling-system-manual.md (section 5.1, v2.3, March 2024)

## Gaps

- Confirmation of appointments: the manual does not mention it.
- Charges for late cancellation: not mentioned.
