# Discovery briefing

Validated: 2026-12-10 by designer

## Why the project exists

The clinic loses about 18% of booked appointments to no-shows, and each one is a vet slot nobody uses. The front desk spends much of the day on the phone booking, confirming and rescheduling. Management wants fewer no-shows and less front desk rework, without replacing the current system.

## Questions discovery must answer

1. Why do appointments vanish from the schedule?
2. How do vet blocks reach the front desk, and why do they sometimes not?
3. Which cancellation rule actually applies?
4. What stops pet owners from confirming or cancelling on their own?

## Out of scope

- Billing.
- Pet owner registration.

## Stakeholders

| Role | Interest | How they take part |
| --- | --- | --- |
| Managing partner | Fewer no-shows, full vet schedules | Sponsor; interviewed; approves scope |
| Front desk | Less phone work, a schedule they can trust | Main users; interviewed; test participants |
| Vets | Their blocks respected, fewer double bookings | Block slots in the mobile app |
| Billing | Charges that match what happened | Affected by vanished appointments |
| IT | Knows how the system behaves | Answers technical questions |

## Constraints

- The clinic will not replace the system this year. Any change is built on the current system.

## Sources

| Source | Exists? | Note |
| --- | --- | --- |
| code | Yes | Scheduling module repository |
| documentation | Yes | User manual of the scheduling module, v2.3 |
| interviews | Yes | Front desk (U-01) and managing partner (S-01) |
| support-tickets | Yes | Ticket export, Sep–Oct 2026 |
| heuristic-evaluation | Not yet | |
| usage-data | Not yet | |

## Open questions

### Q-01 — Does the system cancel any appointment automatically?

Audience: development
Status: open

The managing partner does not know and pointed to IT.
