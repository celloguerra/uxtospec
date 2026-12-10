# Slice: owner-confirmation

Status: prototyping

## Goal

The owner confirms or cancels tomorrow's visit from a message, without a call, and knows the deadline and the fee before cancelling (P-02, P-04).

## Definition of done

- From the message, the owner reaches the appointment page in one tap, with no login (XP-04).
- Confirm and cancel work, and the result is shown clearly.
- Before cancelling, the page shows whether it is free or costs half the fee, and asks for confirmation (XP-02, DEC-0001).
- Every state and exception of FL-01 on the owner side has a named scenario.

## Flows

FL-01, owner side: awaiting, confirmed, cancelled free, cancelled late, link expired, already answered.

## Scenarios

| Scenario | State or exception (FL-01) |
| --- | --- |
| `default` | Awaiting, 48 hours before: cancelling is free |
| `late` | Awaiting, under 24 hours: cancelling costs half the fee |
| `confirmed` | Already answered: confirmed |
| `cancelled` | Already answered: cancelled |
| `expired` | Link expired: the visit already happened |
| `loading` | Waiting for the service |
| `error` | The service did not answer |

## Spec capabilities

`appointment-confirmation`

## Inherited evidence

P-02, P-04, HMW-01, HMW-03, XP-02, XP-04, DEC-0001, F-INT-006, F-INT-012, F-INT-013
