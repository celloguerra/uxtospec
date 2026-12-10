# Examples

## vet-clinic

A complete UXtoSpec cycle on a fictional project: appointment scheduling for a vet clinic, full redesign, brownfield. Every person, clinic, document and line of code is fictional.

- `vet-clinic/`: the project, as it looks after each stage. Read it in order: `discover/`, `define/`, `cycles/`, `prototype/`, `specify/`.
- `vet-clinic-materials/`: the raw material, as the designer would have it before importing (interviews, a manual, a ticket export and a code repository).

Raw material never goes into the project's Git history. To rebuild the local part (`raw/`, the participant key and the code clone), run:

```bash
cd examples/vet-clinic
sh ../vet-clinic-materials/setup.sh
uxtospec check
```

What the material hides, and the method should find:

- people's names in the transcripts;
- a cancellation rule that management states as 24 hours, while the manual and the code say 2 hours;
- a nightly job that cancels unconfirmed appointments, which the manual says does not exist;
- vet blocks that the manual says show up immediately, and the front desk says do not.
