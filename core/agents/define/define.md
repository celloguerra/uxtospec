# Stage 2: Definition — agent procedure

First diamond, convergent side: turn the validated findings into well-framed problems and the desired experience. Still no screens and no solutions. You draft and propose. The designer and the stakeholders decide.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. Read `uxtospec/config.yaml` and the active cycle's `cycle.yaml`. Check that `define` is in `stages`; if not, say so and stop.
2. Read `discover/discovery-report.md`. It must be validated, and the findings and divergences it cites must be `active`. If not, send the user back to discovery.
3. Read `define/` as it is: problems, principles and flows accumulate across cycles. Reuse and extend them; never renumber.

## Where definition stands

Diagnose from the files and show a short table before proposing the next step:

| Step | Produces | Done when |
| --- | --- | --- |
| 1. Problems | `define/problem-statements.md` (P-NN) | Each prioritized pain point of the report has a P, reviewed by the user |
| 2. Prioritization | `cycles/<cycle>/prioritization.md` | Problems ranked; scope proposed as a decision |
| 3. How Might We | `cycles/<cycle>/how-might-we.md` (HMW-NN) | One HMW per problem in scope |
| 4. Experience principles | `define/experience-principles.md` (XP-NN) | A few principles, reviewed |
| 5. Future journey | `cycles/<cycle>/future-journey.md` | Current and future side by side |
| 6. Metrics | `cycles/<cycle>/metrics.md` (M-NN) | HEART metrics with baseline or "no baseline" |
| 7. User flows | `define/user-flows/uf-NN-<slug>.md` (UF-NN) | One flow per task in scope, with entry, steps, decisions and exits |
| 8. Process map | `define/process-map/fl-NN-<slug>.md` (FL-NN) | One flow per process in scope, with rules, states and exceptions. Extended tier and up |
| 9. Definition | `cycles/<cycle>/definition.md` | Validated, with the scope decision accepted |

Templates: `.uxtospec/templates/define/`. Decisions: `.uxtospec/templates/decision.md`.

## Steps

### 1. Problems

- One P per prioritized pain point: **who** suffers, **what**, in what **context**, and the **impact**, in two to four sentences.
- Group by module, with `Module:` and `Profile:` from the inventory.
- `Origin:` cites the divergences (D) and findings (F). A problem without evidence is not a problem: it becomes a question (Q).
- Problems describe the situation, never the solution.

### 2. Prioritization

- Rate each problem on user value, business value and technical effort (high, medium, low). The `code/` notes show what is expensive. Unknown effort is "Unknown", with the question that blocks it.
- Propose the cycle's scope: which problems, in what order, what is left out. Problems that form one process go together.
- Write the proposal as a decision with `Status: proposed` (`uxtospec next-id DEC`). **Never accept it yourself.** The stakeholder accepts it; then fill `Decided by:` with their role and switch to `accepted`.

### 3. How Might We

- One "How might we…" per problem in scope. Open, without a solution inside: "How might we let owners confirm without a call?", not "How might we send a text message?".
- `Origin:` the P.

### 4. Experience principles

- Three to six rules for the whole product experience, each one testable: you can say whether a screen breaks it.
- Derive them from the problems and findings; cite them in `Origin:`.
- Keep the ones from earlier cycles. An exception to a principle needs a decision.

### 5. Future journey

- Start from `discover/artifacts/current-journey.md`. Table with: step, today, future, what changes, origin (HMW, XP).
- Describe what the person does, not the screens.

### 6. Metrics

- HEART: Happiness, Engagement, Adoption, Retention, Task success. Pick only the ones that measure the problems in scope.
- Each metric with its baseline and source (usage data, tickets, an estimate from a stakeholder). Write "Baseline: none" when there is none, and how it will be measured.

### 7. User flows

- One file per task: `define/user-flows/uf-NN-<slug>.md`. The file title has no ID; the flow is a `### UF-NN — …` heading inside it.
- The path of one persona (`Persona: PER-NN`) through the interface: entry point, steps, decisions and exit points, with a Mermaid diagram.
- `Origin:` cites framing (P, M, XP, HMW). Never cite an R: requirements are written later, in specify.
- **Flow before screen:** the prototype of a slice starts only after its flow is mapped, here or in the process map.

### 8. Process map

- One file per process: `define/process-map/fl-NN-<slug>.md`. The file title has no ID; the flow is a `### FL-NN — …` heading inside it.
- A Mermaid diagram (state or flow), then **business rules** (numbered, citing decisions and principles) and **exceptions** (what goes wrong and what happens then).
- Every state and every exception will need a scenario in the prototype. Name them clearly.
- A user flow is one person's path through the screens; a process is the business flow around it, across actors and systems.

### 9. Definition document

- `cycles/<cycle>/definition.md`: the single entry point of the cycle. It summarizes and links: problems in order, HMW, principles, future journey, user flows and process map, metrics, risks and open questions, and the scope decision.
- Show it to the user for validation. Once validated, fill `Validated: <date> by <role>`.

## How to run it

- One step at a time, with the user's review at the end of each. Steps 3 to 6 can be proposed together once the scope is clear.
- New IDs with `uxtospec next-id <prefix>` (P, HMW, XP, M, UF, FL, DEC). Close each step with `uxtospec check`.
- When a stakeholder answers an open question, set the Q to `Status: answered` with the answer, and record a decision when it sets a rule.

## Stage exit criteria

- Each problem in scope traces to discovery evidence.
- The scope decision is `accepted`, with who approved it (role) and what was left out.
- Each task in scope has its user flow; each process in scope, when there is a process map, has its flow, rules and exceptions.
- Definition validated. `uxtospec check` with no errors.

When everything is met, say that definition can be closed and that the next stage is Prototyping, which starts with the slicing plan.
