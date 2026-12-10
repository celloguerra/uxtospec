# Slice: front-desk-schedule

Status: validating

## Goal

The front desk sees every appointment's state on the schedule, and a "to call" list of owners who have not answered 24 hours before. Nothing disappears in silence (P-01).

## Definition of done

- Confirmed, unconfirmed and cancelled (free or late) appointments are visible and distinct.
- The "to call" list shows who has not answered, with the time left.
- No automatic cancellation.

## Flows

FL-01, front desk side: to call, unconfirmed, states after the owner's answer.

## Spec capabilities

`schedule` (new). The owner side of `appointment-confirmation` does not change: the front desk records the owner's answer on the schedule.

## Inherited evidence

P-01, HMW-02, XP-01, XP-03, D-001, F-COD-001, F-INT-007, F-INT-008
