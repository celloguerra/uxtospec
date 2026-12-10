# Slicing plan

Cycle: 2026-12-10-schedule-redesign
Slicing unit: audience of the process (FL-01)
Decision: DEC-0003

| Order | Slice | Problem | Flows | Depends on | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | [owner-confirmation](slices/owner-confirmation.md) | P-02, P-04 | FL-01 (owner side) | — | specified |
| 2 | [front-desk-schedule](slices/front-desk-schedule.md) | P-01 | FL-01 (front desk side) | owner-confirmation | validating |
