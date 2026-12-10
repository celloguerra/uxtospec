# Discovery report

Validated: <!-- YYYY-MM-DD by <role> -->

## 1. Discovery goal and questions

Goal: fewer no-shows and less front desk rework, on the current system (see [briefing](briefing.md)).

| Question (from the briefing) | Short answer | Evidence |
| --- | --- | --- |
| Why do appointments vanish from the schedule? | A nightly job cancels tomorrow's unconfirmed appointments, and nobody is told. Nobody knew the rule existed. | D-001, F-COD-001, F-INT-008, F-SUP-001 |
| How do vet blocks reach the front desk, and why sometimes not? | They are supposed to show up immediately; in practice they often do not. The cause is outside the analyzed code. | D-003, gap: Q-03 |
| Which cancellation rule actually applies? | The system applies 2 hours, with no fee. Management states 24 hours and a half fee. | D-002, D-005, gap: Q-02 |
| What stops owners from confirming or cancelling on their own? | There is no channel for it: confirmation happens only by phone, from the front desk. | D-004, F-INT-006, F-INT-012 |

## 2. Source coverage

| Source | State | Findings | Note |
| --- | --- | --- | --- |
| code | partial | 2 | Only the scheduling module; the block sync and the database are elsewhere |
| documentation | processed | 4 | Manual v2.3, March 2024 |
| interviews | processed | 15 | One user (U-01) and one stakeholder (S-01) |
| support-tickets | processed | 3 | 10 tickets, Sep–Oct 2026 |
| heuristic-evaluation | unavailable | 0 | Not done yet |
| usage-data | unavailable | 0 | No access yet |

## 3. Prioritized pain points

1. **Appointments vanish overnight** — the front desk loses appointments with no explanation, owners may show up for a cancelled visit, and charges come out wrong. Confirmed by code, interview and four tickets. Evidence: D-001, F-COD-001, F-INT-008, F-SUP-001, F-INT-009
2. **Confirmation depends on forty phone calls a day** — it takes the front desk's afternoon, and an unanswered call leads straight to the nightly cancellation. Evidence: D-004, F-INT-006, F-INT-007, F-INT-001
3. **Vet blocks do not reach the front desk** — double bookings, rescheduling calls, and a side spreadsheet as a workaround. Evidence: D-003, F-INT-003, F-INT-005, F-SUP-002
4. **Nobody agrees on the cancellation rule** — owners and staff cannot know what applies. Evidence: D-002, D-005

## 4. Divergences

One hidden rule, two conflicts, two gaps and one alignment ([divergence map](divergence-map.md)).

**Hidden rule (D-001):** the nightly cancellation of unconfirmed appointments. The manual denies it and management does not know it exists, yet it explains the most frequent complaint.

## 5. Artifacts

- [Affinity map](artifacts/affinity-map.md)
- [Current journey](artifacts/current-journey.md): front desk, confirming tomorrow's appointments
- Personas: none. There is only one user interview, and a persona needs more than one participant.

## 6. Gaps and hypotheses

### Open questions

### Q-02 — Which cancellation rule should apply: 24 hours with a half fee, or 2 hours with a no-show record?

Audience: business
Status: open

Origin: D-002, D-005

### Q-03 — How do vet blocks reach the front desk schedule, and why do some not show?

Audience: development
Status: open

Origin: D-003

Q-01 (automatic cancellation, in the [briefing](briefing.md)) is answered by F-COD-001, pending confirmation by IT.

### Hypotheses

### H-01 — Part of the no-shows are owners whose appointment the nightly job cancelled

What would have to be true: owners who did not answer the confirmation call still come, or the cancelled slot is counted as a no-show.
How to verify: compare the appointments cancelled with reason `not_confirmed` with arrivals and with the no-show count, over one month.

Origin: F-COD-001, F-INT-007, F-INT-011

### H-02 — Owners would confirm or cancel on their own if they got a message with a link

What would have to be true: owners read messages from the clinic and prefer them to calls.
How to verify: test a prototype of the confirmation message with owners.

Origin: F-INT-012, F-INT-006
