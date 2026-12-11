# Findings — owner-confirmation, round 02

Participants: U-05, U-06. Severity on Nielsen's 0–4 scale.

### V-006 — With keeping as the default, owners cancel only when they mean to

Severity: 0 (works)
Status: active

Both owners opened the cancel dialog in the late scenario. One kept the visit, one cancelled and paid on purpose. No accidental cancellation. Resolves V-003 (DEC-0005).

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/sessions/raw/2026-12-17_session_U-05.md (00:01:50–00:02:30), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/sessions/raw/2026-12-17_session_U-06.md (00:01:40), V-003, DEC-0005

### V-007 — Confirming and free cancellation still work without help

Severity: 0 (works)
Status: active

Both confirmed in seconds; one cancelled for free after reading the deadline. Consistent with V-001 and V-002.

Origin: cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/sessions/raw/2026-12-17_session_U-05.md (00:03:40), cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/sessions/raw/2026-12-17_session_U-06.md (00:02:20, 00:03:30), V-001, V-002

## Decision

No problem rated 3 or 4 remains, and the slice solved its problems: owners confirm without a call (P-02) and know the deadline and fee before cancelling (P-04). **The slice is approved** and moves on to specification.

Validated: 2026-12-17 by designer
