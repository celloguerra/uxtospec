# Divergence map

Validated: 2026-12-10 by designer

Classes: `aligned` (the sources agree), `gap` (missing from one source), `conflict` (the sources disagree), `hidden-rule` (the system does something nobody records).
Becomes: `problem`, `question`, `requirement`, `record`.

## Summary

| Class | Count |
| --- | --- |
| hidden-rule | 1 |
| conflict | 2 |
| gap | 2 |
| aligned | 1 |

## Divergences

### D-001 — The nightly job explains the vanishing appointments

Class: hidden-rule
Becomes: problem
Status: active

The code cancels tomorrow's unconfirmed appointments every night at 11 pm, without telling anyone. The manual says there is no automatic cancellation, and the managing partner believes there is none. The front desk and four tickets describe exactly its effect: appointments gone in the morning, with no one cancelling. Since the front desk leaves unanswered confirmations as they are, those appointments are the ones the job removes.

Origin: F-COD-001, F-DOC-003, F-INT-015, F-INT-008, F-INT-007, F-SUP-001

### D-002 — Cancellation deadline: 24 hours or 2 hours

Class: conflict
Becomes: question
Status: active

The managing partner says owners can cancel free up to 24 hours before. The manual and the code allow cancelling up to 2 hours before. Which rule the clinic wants is a business decision: Q-02.

Origin: F-INT-013, F-DOC-002, F-COD-002

### D-003 — Vet blocks: immediate in the manual, missing at the front desk

Class: conflict
Becomes: problem
Status: active

The manual says a block made in the app shows up immediately. The receptionist and three tickets say it does not, which causes double bookings and a side spreadsheet. The sync code is not in the analyzed repository: Q-03.

Origin: F-DOC-004, F-INT-002, F-INT-003, F-INT-005, F-SUP-002

### D-004 — Confirmation: by phone today, self-service expected

Class: gap
Becomes: problem
Status: active

The front desk spends the afternoon calling about forty owners. The managing partner wants owners to confirm or cancel on their own. The manual says nothing about confirmation, and the only confirmation logic in the code is the nightly cancellation.

Origin: F-INT-006, F-INT-001, F-INT-012, F-COD-001

### D-005 — Late cancellation fee exists only in the partner's words

Class: gap
Becomes: question
Status: active

Half the visit fee for late cancellation appears only in the meeting. The manual and the code record a late cancellation as a no-show, with no fee. Part of Q-02.

Origin: F-INT-013, F-DOC-002, F-COD-002

### D-006 — Manual and code agree on the 2-hour limit

Class: aligned
Becomes: record
Status: active

Origin: F-DOC-002, F-COD-002

## Questions

### Q-02 — Which cancellation rule should apply: 24 hours with a half fee, or 2 hours with a no-show record?

Audience: business
Status: answered

Answered by the managing partner: 24 hours free, half the fee after. See DEC-0001.

Origin: D-002, D-005

### Q-03 — How do vet blocks reach the front desk schedule, and why do some not show?

Audience: development
Status: open

Origin: D-003
