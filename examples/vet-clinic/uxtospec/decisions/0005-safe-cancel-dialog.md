# DEC-0005 — The cancel dialog defaults to keeping the appointment

Status: accepted
Date: 2026-12-15
Decided by: designer

## Context and problem

In round 01, an owner cancelled and paid the late fee by mistake: the destructive action came first and looked like the way out, and there is no undo (V-003, severity 3).

## Options considered

1. Keep first, as the main button; cancel second, named with its cost; a "You can't undo this" line when a fee applies.
2. Add an undo for a few seconds after cancelling.
3. Ask the owner to type a confirmation.

## Decision

Option 1. It fixes the order that caused the error without adding steps. An undo (option 2) would mean the fee is charged and then reversed, which billing does not support today.

## Consequences

- Behavior: cancelling with a fee always takes a deliberate second tap on a button that names the cost.
- Applies to every destructive action in the product (XP-02).

Origin: V-003, XP-02
