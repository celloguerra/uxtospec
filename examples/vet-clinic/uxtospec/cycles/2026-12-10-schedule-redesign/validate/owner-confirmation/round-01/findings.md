# Findings — owner-confirmation, round 01

Participants: U-02, U-03, U-04. Severity on Nielsen's 0–4 scale; ratings 3 and 4 by two evaluators.

### V-001 — Owners confirm from the message without help

Severity: 0 (works)
Status: active

All three confirmed in seconds, without help and without calling. Answers research question 1 and supports H-02.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-02.md (00:02:05), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-15_session_U-04.md (00:03:20), P-02

### V-002 — Owners read the deadline or the fee before deciding

Severity: 0 (works)
Status: active

Two owners read the cancellation line before acting and decided with it: one cancelled knowing it was free, one kept the visit to avoid the fee. Answers research question 2.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-02.md (00:03:30), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-15_session_U-04.md (00:01:45), P-04, XP-02

### V-003 — The cancel dialog leads to an accidental paid cancellation

Severity: 3 (designer: 3; agent, AI: 3)
Status: active

In the dialog, the destructive action comes first and looks like the way out. One owner cancelled and paid the fee by mistake, with no undo; another hesitated over the same buttons. Breaks XP-02 in practice: the consequence was shown, but the action did not match the intent.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-03.md (00:02:20–00:03:40), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-15_session_U-04.md (00:04:00), XP-02

### V-004 — Owners want to reschedule, not only confirm or cancel

Severity: 2
Status: active

All three said they would rather move the visit to another time, and expect to need a call for that. Rescheduling is out of this slice and this cycle: recorded as a new problem, P-05.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-02.md (00:05:00), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-03.md (00:05:10), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-15_session_U-04.md (00:05:30)

### V-005 — One owner doubted whether the link was safe

Severity: 1
Status: active

He checked the address before tapping and then trusted it. Answers research question 3: trust is fine when the clinic's address is recognizable.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-01/sessions/raw/2026-12-14_session_U-03.md (00:00:50)

## Decision

A severity 3 problem remains (V-003): the slice goes back to the prototype. Changes in [changes.md](changes.md); round 02 follows.
