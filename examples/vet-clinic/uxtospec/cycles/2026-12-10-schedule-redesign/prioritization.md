# Prioritization

Cycle: 2026-12-10-schedule-redesign. Scale: high, medium, low.

| Problem | User value | Business value | Technical effort | Note |
| --- | --- | --- | --- | --- |
| P-02 Confirmation by phone | High | High | Medium | New channel (message with a link) on top of the current schedule |
| P-01 Silent nightly cancellation | High | High | Low | The job exists (F-COD-001); change what it does, not add a system |
| P-04 Rule unknown to owners | Medium | Medium | Low | Comes with the confirmation screen; DEC-0001 sets the rule |
| P-03 Blocks not reaching the front desk | High | Medium | Unknown | The sync code is not in the analyzed repository (Q-03) |

## Proposal

1. **First:** P-02, P-01 and P-04 together. They are one process (confirming or cancelling tomorrow's visit), share the same screens, and attack the no-show goal directly.
2. **Later:** P-03, once Q-03 is answered and the effort is known.

Scope decision: DEC-0002.
