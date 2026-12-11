# Definition — schedule redesign

Cycle: 2026-12-10-schedule-redesign
Validated: 2026-12-10 by designer and managing partner
Scope: DEC-0002

## The problem to solve

Confirming tomorrow's visit depends on forty phone calls a day (P-02). An owner who does not answer has the appointment cancelled overnight, in silence (P-01). And nobody shows the owner the cancellation rule the clinic wants (P-04). Together, these feed the no-shows management wants to cut (F-INT-011).

## In what order

| Order | Problems | Why |
| --- | --- | --- |
| 1 | P-02, P-01, P-04 | One process (FL-01), high value, low to medium effort |
| Later | P-03 | Effort unknown until Q-03 is answered |

Left out: billing and owner registration.

## How Might We

HMW-01, HMW-02, HMW-03 ([how-might-we.md](how-might-we.md)). HMW-04 waits for P-03.

## Experience principles

XP-01 Nothing changes on the schedule in silence. XP-02 The owner sees the consequence before acting. XP-04 One tap for the owner. XP-03 One schedule, the real one, applies fully when P-03 is solved ([experience-principles.md](../../define/experience-principles.md)).

## Future journey

Owners confirm or cancel from a message 48 hours before; only those who do not answer get a call; nothing is cancelled in silence ([future-journey.md](future-journey.md)).

## Process map

FL-01 Confirm or cancel an appointment ([fl-01-confirm-or-cancel.md](../../define/process-map/fl-01-confirm-or-cancel.md)).

## Success metrics

M-01 no-show rate (about 18% today), M-02 confirmations by owners (0% today), M-03 confirmation calls per day (about forty), M-04 vanished-appointment tickets (4 in two months), M-05 owner satisfaction ([metrics.md](metrics.md)).

## Risks and open questions

- Q-03: how vet blocks reach the front desk. Blocks P-03, not this cycle.
- Q-01: confirm with IT that the nightly job is the only automatic cancellation.
- H-01 and H-02 are verified in validation and with usage data.
