# DEC-0003 — Two slices, owner first

Status: accepted
Date: 2026-12-10
Decided by: designer

## Context and problem

FL-01 has two audiences: the owner, who answers the message, and the front desk, who sees the result on the schedule. How do we slice it for prototyping and testing?

## Options considered

1. Two slices, owner first: the link page, then the front desk schedule.
2. One slice with both audiences.
3. Two slices, front desk first.

## Decision

Option 1. Each slice is tested with its own audience. The owner slice comes first because it carries the no-show goal (M-01, M-02) and the cancellation rule (DEC-0001).

## Consequences

- Slice `owner-confirmation`: message and link page. Tested with owners.
- Slice `front-desk-schedule`: appointment states and the "to call" list. Tested with the front desk, after the first slice.

Origin: FL-01, DEC-0002
