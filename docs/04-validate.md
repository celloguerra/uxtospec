# Stage 4: User validation (`cycles/<cycle>/validate/`)

**The most important stage of the method.** The user actually uses the prototype, and their response decides whether the slice moves on or goes back.

- **Input:** the slice's prototype, published.
- **Output:** each round's `findings.md`, with the decision: approve or redo.

The basis is moderated usability testing (Nielsen Norman Group, ISO 9241-11), run in short rounds, as in the RITE method: fix the problem as soon as it shows up and test the fix with new participants.

## Rounds

Each round is a folder that is never overwritten: `cycles/<cycle>/validate/<slice>/round-NN/`.

| File | Content |
| --- | --- |
| `round.yaml` | Tested file (and link, if any), prototype commit and tag (`proto/<cycle>/<slice>/rNN`), dates, participants (U-NN) |
| `prototype.html` | The tested prototype, as a single file. Committed |
| `research-questions.md` | Research questions derived from the slice's problem |
| `test-protocol.md` | Tasks, think-aloud script, final questionnaire |
| `sessions/raw/` | Recordings (screen and voice) and notes. Local, never pushed |
| `sessions/processed/` | One anonymized synthesis per session |
| `findings.md` | `V-NNN` findings with severity and the round's decision |
| `changes.md` | What changes in the prototype for the next round and why (V → DEC) |

The `round.yaml` with the commit is what lets the spec say what changed after the test and why. The tested version stays available through the tag and `prototype.html`, even after the changes.

## Steps

1. **Publishing.** `uxtospec publish` builds `prototype.html` in the round folder, tags the commit and fills `round.yaml`.
2. **Research questions.** Derived from the slice's problem. Example: "does the user complete this process without help?".
3. **Moderated session.** A moderator sits with the user while they use the prototype, with tasks based on the slice's processes. The user thinks aloud and the moderator stays neutral, without leading. The moderator panel takes the participant straight to an exception when the task calls for it. The session may be recorded, and a questionnaire closes the interview.
4. **Processing.** Recording and transcript follow the discovery logic: the raw material stays local (imported with `uxtospec import <file> --round <slice>/<NN>`), the processed material is anonymized and each finding points to its origin. A new problem revealed by the test is recorded first as a P, citing the V.
5. **Decision.** After the sessions, the evaluation starts simple: what worked, what did not, and whether the slice solved the problem defined for it.

## Severity

Each problem gets a rating on Nielsen's 0–4 scale. The scale is for prioritizing, not scoring.

| Rating | Meaning | Action |
| --- | --- | --- |
| 0 | Not a usability problem | Record and take no action |
| 1 | Cosmetic | Fix if time allows |
| 2 | Minor | Low priority |
| 3 | Major | High priority. Blocks the slice's approval |
| 4 | Catastrophic | Fix before moving on. Blocks the slice's approval |

A single evaluator's rating is not very reliable. Ratings 3 and 4 need at least two evaluators. An AI agent can be the second, with the rating marked as such.

The same scale applies to heuristic evaluation findings in discovery (F-HEU).

## Decision rule

- **Any problem rated 3 or 4 remains:** the slice goes back to the prototype. `changes.md` records what changes, and a new round starts.
- **No problem rated 3 or 4, and the slice solved the problem defined for it:** the slice is approved and moves on to specification.

An adjustment that changes behavior becomes a decision in `decisions/`. A cosmetic adjustment stays only in `changes.md`.

The slicing plan defines only which problem each slice solves; it does not set approval criteria in advance. After testing, a slice is approved when it solves its problem and no severity 3–4 issue remains. Otherwise, it goes back to prototyping.

If testing reveals a new problem, record it first as a problem (P) in `define/problem-statements.md`, then cite it from the validation finding (V). The chain F → P → V → R stays linear.

## Exit criteria

- The last round has no open problem rated 3 or 4.
- The slice solved the problem defined in `slices/<slice>.md`.
- Every behavior change between rounds has a recorded decision.
