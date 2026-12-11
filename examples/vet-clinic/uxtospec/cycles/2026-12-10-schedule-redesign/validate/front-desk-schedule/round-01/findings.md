# Findings — front-desk-schedule, round 01

Participants: U-07, U-08 (FICTIONAL sessions). Severity on Nielsen's 0–4 scale.

### V-008 — The front desk finds who to call and works the list without help

Severity: 0 (works)
Status: active

Both went straight to the "To call" list, read the time left and answered every item. One compared it with the forty calls of the current process.

Origin: cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-07.md (00:01:30, 00:02:10), cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-08.md (00:01:45, 00:02:30), P-01

### V-009 — The front desk trusts that an unanswered appointment stays on the schedule

Severity: 0 (works)
Status: active

After "Not reached", both saw the appointment stay on the schedule and on the list. One recalled a pet that arrived after a silent cancellation; the other no longer needs to check the night job.

Origin: cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-07.md (00:03:00), cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-08.md (00:00:50, 00:02:30), P-01, D-001

### V-010 — The front desk tells the late fee before cancelling by phone

Severity: 0 (works)
Status: active

One cancelled after telling the owner the fee shown in the dialog; the other kept the appointment when the owner changed their mind. No accidental cancellation.

Origin: cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-07.md (00:04:15), cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-08.md (00:03:40), P-04, DEC-0001, DEC-0005

### V-011 — "Message sent" does not say whether the owner read it

Severity: 1 (cosmetic)
Status: active

Both wanted to know whether the reminder was read before calling. Whether a read status exists depends on the channel (Q-04): no change in this slice.

Origin: cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-07.md (00:06:00), cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/sessions/raw/2026-12-21_session_U-08.md (00:05:00), Q-04

## Decision

No problem rated 3 or 4, and the slice solved its problem: nothing leaves the schedule in silence, and the front desk calls only who has not answered (P-01). **The slice is approved** in its first round and moves on to specification. V-011 waits for Q-04.

Validated: 2026-12-21 by designer
