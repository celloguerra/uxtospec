# DEC-0001 — Cancellation rule: free up to 24 hours, half the fee after

Status: accepted
Date: 2026-12-10
Decided by: managing partner

## Context and problem

Management states that owners can cancel free up to 24 hours before, and pay half the visit after that. The manual and the code allow cancelling only up to 2 hours before, with no fee, and record anything later as a no-show. Which rule should the clinic apply? (Q-02)

## Options considered

1. 24 hours free, half the fee after (what management states).
2. Keep the current 2-hour limit, with a no-show record and no fee.

## Decision

Option 1. The clinic applies 24 hours free and half the visit fee for later cancellations. Cancelling stays possible after the 24-hour mark, with the fee.

## Consequences

- The system's 2-hour rule (F-COD-002) and the manual (F-DOC-002) must change.
- The owner must see the deadline and the fee before cancelling.
- Charging the fee belongs to billing, which is out of scope: the schedule only records that the cancellation was late.

Origin: Q-02, D-002, D-005, F-INT-013
