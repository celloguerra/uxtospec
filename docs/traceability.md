# Traceability and anonymization

Traceability is the brain of the method. Through a chain of IDs, every requirement in the spec reaches the interview excerpt, ticket, line of code or test session that justifies it. Without that, UXtoSpec would be just another document generator.

## The chain

```mermaid
flowchart LR
  RAW["raw/<br/>original excerpt"] --> F["F-…<br/>processed finding"]
  F --> D["D-NNN<br/>divergence"]
  F --> P["P-NN<br/>problem"]
  D --> P
  P --> HMW["HMW-NN"] --> SL["slice"]
  P --> UF["UF-NN<br/>user flow"] --> SL
  P --> FL["FL-NN<br/>process"] --> SL
  SL --> V["V-NNN<br/>validation finding"]
  V --> R["R-NNN<br/>requirement"]
  P --> R
  V -. "changes the prototype" .-> DEC["DEC-NNNN<br/>decision"]
  DEC --> R
```

1. `raw/` → original excerpt (local).
2. `processed/` → anonymized finding (F), with its origin.
3. `discovery-report.md` and `define/` → problem and priority, citing the findings.
4. `cycles/<cycle>/validate/<slice>/round-NN/findings.md` → confirmation or correction by user testing (V).
5. `specify/<capability>/spec.md` → requirement (R), citing the problem and the validation.

## IDs

Every traceable item has an immutable ID, with a prefix by type. Links between documents always use the ID, never the text.

| Type | Format | Example | Where it is born |
| --- | --- | --- | --- |
| Participant | `U-NN` (user), `S-NN` (stakeholder) | U-04, S-02 | `.uxtospec/local/participants.csv` (local) |
| Source finding | `F-<source>-NNN` | F-INT-012, F-COD-031 | `discover/sources/*/processed/` |
| Divergence | `D-NNN` | D-004 | `discover/divergence-map.md` |
| Hypothesis | `H-NN` | H-03 | `discover/discovery-report.md` |
| Open question | `Q-NN` | Q-11 | Where the gap shows up (report, definition, spec) |
| Persona | `PER-NN` | PER-01 | `discover/artifacts/personas/` |
| Problem | `P-NN` | P-07 | `define/problem-statements.md` |
| Experience principle | `XP-NN` | XP-02 | `define/experience-principles.md` |
| How Might We | `HMW-NN` | HMW-05 | `cycles/<cycle>/how-might-we.md` |
| Metric | `M-NN` | M-03 | `cycles/<cycle>/metrics.md` |
| User flow | `UF-NN` | UF-02 | `define/user-flows/` |
| Process flow | `FL-NN` | FL-05 | `define/process-map/` |
| Validation finding | `V-NNN` | V-018 | `cycles/<cycle>/validate/<slice>/round-NN/findings.md` |
| Requirement | `R-NNN` | R-042 | `specify/<capability>/spec.md` |
| Decision | `DEC-NNNN` | DEC-0007 | `decisions/NNNN-<slug>.md` |

Source codes: `INT` (interviews), `DOC` (documentation), `COD` (code), `SUP` (support-tickets), `HEU` (heuristic-evaluation), `USE` (usage-data). In greenfield: `CON` (constraints), `REV` (reviews), `CMP` (competitors), `CUR` (current-solution).

Open questions (Q) are born where the gap shows up. There is no central register: the index of `uxtospec check --index` and the export's README list the open ones ([decisions-2026-12-13.md](decisions-2026-12-13.md), #38).

### ID rules

- **Unique in the project, forever.** An ID is born once, never changes and is never reused, even across cycles.
- **Human review.** Findings (F) and divergences (D) are born with `Status: draft`, written by the agent. Only the designer promotes them to `active`, after review. Problems, the report and the rest of the synthesis cite only `active` findings.
- **Discarding is not deleting.** A discarded item gets `Status: deprecated` and stays in the file, so old references do not break.
- **Requirements have a global ID** (`R-042`), with the capability and the module in the metadata. An ID with the module name would break when the module is renamed, and modules get renamed in every Definition.
- **ID collisions** (two people creating the same ID on different branches) are detected by `uxtospec check`. Renumbering is manual, before the merge.

## Item format

Each item is a heading with the ID in front, followed by the metadata and the origin line.

```markdown
### F-INT-012 — Approval redone when the order changes cost center

Participant: U-04 (user, profile: financial analyst)
Status: draft

Finance users redo the approval when the order changes cost center.

Origin: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
```

Fields that `check` reads inside an item: `Origin:`, `Status:` (`draft`, `active` or `deprecated`; questions use `open` or `answered`), in divergences `Class:` (`aligned`, `gap`, `conflict` or `hidden-rule`), in requirements `Unvalidated:` (the reason a requirement has no validation finding, such as a legal rule or a business rule taken from code) and `Priority:` (`must`, `should` or `could`), in removed requirements `Reason:` (why the cycle removes it), and in personas `Confidence:` (`evidenced` or `assumed`). Fields may be bold (`**Origin:**`). The old Portuguese names (`Origem:`, `Classe:`) are still accepted, so older projects keep working.

An item runs from the heading with the ID to the next heading of the same level or higher. Decisions are the exception: the ID comes from the file name (`decisions/0007-orders-slice-scope.md` is `DEC-0007`). IDs inside code blocks are examples and count as neither definition nor reference.

Formats of the `Origin:` line:

| Where it comes from | Format |
| --- | --- |
| Raw material | Path relative to the project + excerpt (time, page, line) |
| Code | Path in the clone + line, with the SHA recorded in `source.yaml`: `discover/sources/code/raw/src/orders/service.ts:212` |
| Other items | List of IDs: `Origin: F-INT-012, F-SUP-004, D-002` |

**What has no evidence becomes a question (Q) or a hypothesis (H), never a fact.** A hypothesis says what would need to be true and how to check it.

## `uxtospec check`

`check` is the method's constitution enforced by machine. It reads every markdown file in the project except `raw/`, `.uxtospec/` and the generated `specify/exports/`, and exits with code 1 if there is an error.

| Rule | Level |
| --- | --- |
| Each ID is defined only once. Exception: a requirement may appear in a cycle's `spec-delta/` and in the canonical spec | Error |
| Every cited ID exists | Error |
| Every F has an `Origin:` with a path in `raw/` (the file may not exist on the machine of someone who only has the Git repo) | Error |
| Every D has a valid class | Error |
| Every P cites at least one F, D or V (a problem revealed in user testing cites the V) | Error |
| Every R cites a P. Exception: an R under `Removed requirements` in a spec delta, which carries only `Reason:` | Error |
| Every R cites a V, unless it has `Unvalidated: <reason>` (for example `Unvalidated: legal rule`). Same exception for a removed R | Error |
| R with `Unvalidated:`: the exception is shown so someone accepts it, and the matrix marks the R as not validated | Warning |
| `Priority:` of an R is `must`, `should` or `could`; `Confidence:` of a PER is `evidenced` or `assumed` | Error |
| A PER with `Confidence: evidenced` cites at least one F or D | Warning |
| In the active cycle, a delta for an existing capability: every R sits in `Added`, `Modified` or `Removed requirements`; a modified or removed R exists in `specify/<capability>/spec.md`; an added R exists nowhere in `specify/`; a removed R has `Reason:` | Error |
| In the active cycle, a delta for an existing capability: a section whose title matches no section of the canonical file (it is added, and replaces nothing) | Warning |
| No project path (including in `raw/`) and no processed markdown contains a name from the local participant key. The comparison ignores accents, case and separators (`Ana Souza`, `ana-souza`). The message cites the code, never the name | Error |
| The item was born where the folder contract expects it (P in `define/problem-statements.md`, V in `findings.md`, etc.) and the F is in its source's folder | Warning |
| D cites the compared F; HMW, V, XP, UF, FL, M and PER have `Origin:` | Warning |
| A solution item (UF, FL) cites at least one framing item (P, M, XP, HMW) and never an R ([standard.md](standard.md#traceability-chain)) | Warning |
| An active item cites a `deprecated` item | Warning |
| A file in `decisions/` is named `NNNN-<slug>.md` | Warning |
| An item, or the running text of a document outside `discover/sources/`, cites an F or D still in `draft` | Warning |

```
uxtospec check              # errors and warnings, with file and line
uxtospec check --matrix     # plus the traceability matrix in markdown
uxtospec check --index      # the index of every item, in JSON (the report goes to stderr)
uxtospec next-id F-INT      # next free ID for the prefix (F-INT-013, P-08, DEC-0003…)
```

When the active cycle has a tier, `check` also prints its coverage ([standard.md](standard.md#guidance-not-gates)): how many recommended artifacts are present, waived, missing, to do in this stage or not yet; a risk sentence for each gap; and how many requirements reach evidence (R → P → F, D or V). A missing artifact, or a waiver without its reason, risk or acceptance, is a warning, never an error.

The matrix (R → P and V → F → origin) is generated on every run, not maintained by hand. To keep it, redirect the output to a file.

The index lists every item once, sorted by ID: `id`, `type`, `label`, `title`, `status`, `origin`, `originIds`, `priority`, `confidence`, `path`, `line` and `copies`. Paths are relative to `uxtospec/`. When an ID is defined in `specify/` and in a spec delta, the entry describes the canonical copy and `copies` lists the others. Adapters read it from `check` directly. It is not saved to a file: `--index` prints it on demand, and `format` is the version of its shape.

Every command finds the project when run from its root or from any folder inside it, such as `uxtospec/`: it looks up the tree for `uxtospec/config.yaml`. Outside a project it fails, and never answers as if the project were empty. `--dir` names the folder directly.

`next-id` looks only at the local copy. Two people on different branches can still create the same ID: `check` flags the collision after both are merged, and renumbering is manual.

## Anonymization

In processed material, people become roles and codes. Anonymizing comes before any processed file exists.

- **Participant codes.** Each person gets a code (`U-04`, `S-02`) on import. The code goes in the raw file name and throughout the processed material.
- **Local key.** The code → person link lives in `.uxtospec/local/participants.csv`, outside Git. It also records consent (what the person authorized) and the planned discard date for the raw material.
- **File names never carry a person's name.** The CLI renames the file on import: `2026-11-03_interview_U-04.md`.
- **Small groups.** A job title or department can identify someone ("the finance director" is a single person). In those cases, use a more generic role.
- **Clients, companies and third-party systems** are also anonymized in processed material when the project requires confidentiality.
