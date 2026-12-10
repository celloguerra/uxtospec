# DEC-0002 — Scope of the schedule redesign cycle

Status: proposed
Date: 2026-12-10
Decided by: <!-- role, once accepted -->

## Context and problem

Discovery found four problems (P-01 to P-04). Which ones does this cycle solve, and in what order? (see the [prioritization](../cycles/2026-12-10-schedule-redesign/prioritization.md))

## Options considered

1. Confirmation and cancellation first (P-02, P-01, P-04), vet blocks later (P-03).
2. All four problems in this cycle.
3. Vet blocks first (P-03).

## Decision

Option 1. This cycle solves P-02, P-01 and P-04 as one process (FL-01): owners confirm or cancel from a message, the nightly job stops cancelling, and the 24-hour rule (DEC-0001) is shown before acting. P-03 waits for Q-03.

## Consequences

- Out of this cycle: vet blocks (P-03), billing, owner registration.
- Changing the nightly job (F-COD-001) needs development's agreement.
- The no-show baseline (M-01) needs one month of measurement to set a target.

Origin: P-01, P-02, P-03, P-04, FL-01
