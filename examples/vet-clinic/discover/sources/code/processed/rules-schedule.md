# Code: business rules of the schedule module

Source: code
Raw file: discover/sources/code/raw/schedule/ (SHA 6f50637)
Processed by: agent (AI) on 2026-12-10

## Findings

### F-COD-001 — A nightly job cancels tomorrow's unconfirmed appointments

Module: confirmation
Type: rule, no apparent documentation
Status: active

Every day at 11 pm, a job finds tomorrow's appointments that are not confirmed and sets them to `cancelled`, with the reason `not_confirmed`. The code comment says the goal is to free the slot for walk-ins. Nothing in the job notifies the owner or the front desk.

Origin: discover/sources/code/raw/schedule/src/schedule/jobs.js:1-10 (SHA 6f50637)

### F-COD-002 — Cancellation allowed only 2 hours or more before the start

Module: schedule
Type: rule
Status: active

`canCancel` returns true only when the appointment starts in 2 hours or more (`LIMIT_HOURS = 2`).

Origin: discover/sources/code/raw/schedule/src/schedule/cancellation.js:1-5 (SHA 6f50637)

## Gaps

- How vet blocks reach the front desk schedule: that code is not in this repository.
- What happens to a cancellation attempted under 2 hours (no-show record, fee): not in this code.
