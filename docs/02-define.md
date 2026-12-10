# Stage 2: Definition (`define/` and `cycles/<cycle>/`)

First diamond, convergent side: turn the findings into a well-framed problem and the desired experience.

- **Input:** validated discovery report.
- **Output:** `cycles/<cycle>/definition.md`, the cycle's backbone document, with the agreed scope.
- **Still no screens or solutions.** That is the next stage.

Part of the work accumulates across cycles (problems, principles, process map, in `define/`). Another part belongs to the cycle (prioritization, How Might We, future journey, metrics, backbone document, in `cycles/<cycle>/`).

## 1. Problem statements

`define/problem-statements.md`, global register of `P-NN`.

- For each prioritized pain point, one sentence: **who suffers, what, in what context, and what the impact is**.
- For a whole system, organized by module and profile, using the inventory.
- Each problem cites the findings (F) and divergences (D) that justify it.

## 2. Prioritization

`cycles/<cycle>/prioritization.md`. It is per cycle, because it defines the scope of the demand.

- Cross **user value**, **business value** and **technical effort**.
- The notes of the `code/` source show what is expensive to change.

## 3. How Might We

`cycles/<cycle>/how-might-we.md`, `HMW-NN`.

- Each priority problem becomes an open question ("How might we…"): the bridge between problem and solution, without jumping to the solution.

## 4. Experience principles

`define/experience-principles.md`, `XP-NN`.

- A few rules valid for the whole system (e.g., "the operator never loses work").
- They keep things coherent when changing several modules. An exception to a principle requires a recorded decision.
- Do not confuse them with the method's principles (the constitution): these say what the product experience should be.

## 5. Future journey

`cycles/<cycle>/future-journey.md`.

- The desired state, side by side with the current journey (`discover/artifacts/current-journey.md`), showing what changes at each step.

## 6. Success metrics

`cycles/<cycle>/metrics.md`, `M-NN`.

- HEART model (Google): Happiness, Engagement, Adoption, Retention, Task success.
- Today's baseline, when usage data allows it.

## 7. Process map

`define/process-map/`, one file per process, `FL-NN`. It closes the stage.

- End-to-end flows in Mermaid, with business rules, states and exceptions.
- Links the future journey to the prototype. Without it, prototyping cannot be sliced by process.
- **Flow before screen:** no prototype starts before the slice's flow is in the map.

## 8. Definition document (deliverable)

`cycles/<cycle>/definition.md`. The cycle's single entry point, for the agent and for the stakeholder. It answers which problem to solve, in what order, and what the experience will be once it is solved. It summarizes and links:

- prioritized problems, each linked to the discovery evidence;
- How Might We;
- experience principles;
- future journey compared with the current one;
- process map;
- success metrics with baseline;
- **scope agreed with the stakeholders:** what is in, in what order, what is left out.

The agreed scope is also recorded as a decision in `decisions/` (MADR format): who approved it (by role), when, which options were discarded and what was left out.

## 9. Exit criteria

- Alignment with the stakeholders on what is in and in what order, recorded as a decision.
- Traceability from each problem to the evidence.
- Flows of the prioritized parts in the process map.
