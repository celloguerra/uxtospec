# Spec delta: <!-- capability -->

Cycle: <!-- cycle id -->. Delta type: changes to an existing capability
Canonical spec: `specify/<!-- capability -->/spec.md`
Slices: <!-- slice (status, round) -->
Prototype: <!-- cycles/<cycle>/validate/<slice>/round-NN/prototype.html (tag proto/<cycle>/<slice>/rNN) -->
Behavior record: [behavior-record.md](behavior-record.md)

<!--
Use this template only when the capability already exists in specify/.
For a new capability, use spec.md: the delta is the whole spec.

Every R in this file sits under one of the three sections below.
Their titles stay in English, whatever the project language.
Keep only the sections the cycle uses. Delete the empty ones.

Only the sections reach the canonical spec at cycle close. The lines above
the first section (title, cycle, slices, prototype) stay in the cycle as a
record: do not put anything there that the spec needs.
-->

## Added requirements

<!-- New requirements, each a full block. The ID must not exist anywhere in specify/ (uxtospec next-id R). -->

### R-NNN — <!-- observable behavior -->

Status: active
Priority: <!-- must | should | could -->

- **Given** <!-- context -->, **when** <!-- action -->, **then** <!-- observable result -->.

Origin: <!-- P-…, V-…, DEC-…, FL-… -->

## Modified requirements

<!-- The whole new block, with the same ID as in the canonical spec. It replaces the old block at cycle close. -->

### R-NNN — <!-- observable behavior, as it is now -->

Status: active
Priority: <!-- must | should | could -->

- **Given** <!-- context -->, **when** <!-- action -->, **then** <!-- observable result -->.

Origin: <!-- P-…, V-…, DEC-…, FL-… -->

## Removed requirements

<!-- The ID and the reason only. At cycle close the requirement stays in the canonical spec with Status: deprecated. -->

### R-NNN — <!-- title, as in the canonical spec -->

Reason: <!-- why the cycle removes it, citing the V or DEC -->

<!--
Other sections: copy here, with the same heading, only the sections of the
canonical spec this cycle changes, written whole. Each one replaces the
canonical section at cycle close. A section not here stays as it is.
A title that matches no canonical section adds a new one: check warns.

## Business rules
## States and exceptions
## Reference data model
## Interface copy

The delta's behavior-record.md follows the same rule: keep only the
sections that change, written whole.
-->
