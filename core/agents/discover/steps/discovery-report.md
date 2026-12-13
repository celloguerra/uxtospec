# Step 5: Artifacts and discovery report

Produces the artifacts in `discover/artifacts/` and the stage deliverable, `discover/discovery-report.md`, from the templates in `.uxtospec/templates/discover/`.

## Prerequisites

- Sources processed or marked unavailable.
- Divergence map validated.
- The findings the report will cite are `active`. List the ones still in `draft` and ask for their review first.

## 5a. Artifacts

One file per artifact, all with origin by ID. Propose to the user which ones make sense for the project:

- `artifacts/affinity-map.md`: findings grouped by affinity, with each group's name and the F items it gathers.
- `artifacts/current-journey.md`: the current journey, step by step, with each step's pain points citing the findings.
- `artifacts/personas/PER-NN.md` (`uxtospec next-id PER`): personas or jobs to be done, each backed by findings from more than one participant, with `Confidence: evidenced`. A persona without evidence is a hypothesis: write it as a proto-persona with `Confidence: assumed`, and say what would confirm it.

## 5b. Report

The equivalent of the BMAD brief. Sections:

1. **Discovery goal and questions**, from the briefing, with a short answer to each question (or the gap).
2. **Source coverage:** one line per active source: processed, partial or unavailable (with the reason), number of findings.
3. **Prioritized pain points:** the strongest pain points, each citing the findings and divergences that support it. Strength criteria: how many sources confirm it, frequency (tickets, usage data) and reported impact.
4. **Divergences:** summary by class, with the hidden rules highlighted.
5. **Artifacts:** links to `artifacts/`.
6. **Gaps and hypotheses:** what is still unknown (`Q-NN`, with the audience: business, development or users; questions already created in the divergence map are cited, not repeated) and what is assumed (`H-NN`, with what would have to be true and how to verify it).

Everything cites IDs. Nothing goes in without an origin.

## Validation

1. Run `uxtospec check`: no errors, and no warning about an item citing a finding in `draft`.
2. Go over the stage exit criteria (in `discover.md`).
3. Ask the designer for validation. Once validated, record it in the header: `Validated: <date> by <role>`.
