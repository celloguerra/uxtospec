# UXtoSpec

**From UX research to specification.** An evidence-driven UX process method that ends in a software specification where every requirement points to the problem and the evidence that justify it.

> Status: **v0.1, under construction.** The method is already in use on a real project, and this documentation is being written from that practice.

---

## Why it exists

Spec-Driven Development (SDD) solved an important problem: giving AI agents a clear specification before they generate code. But it assumes that **you already know what should be built**.

In practice, that is exactly the hardest part. Poorly understood processes, business rules hidden in the database, documentation that does not match the system, and screens designed before the flow is understood all produce well-written specifications of the wrong solutions. With AI, this happens faster and at greater volume.

UXtoSpec puts people back at the center of that process. It organizes design work (understand, define, prototype, validate and specify) so that the specification comes from evidence, not assumptions. **AI extracts, organizes and drafts. People make the decisions and give the sign-off.**

## Where it fits

```
UX research and process  ──►  UXtoSpec  ──►  traceable spec  ──►  Spec Kit · OpenSpec · BMAD · dev team
```

UXtoSpec does not replace SDD: it is the stage before it. SDD tools start from the requirement. UXtoSpec starts from research.

## How it works

The method follows the Double Diamond, in five stages. Each one ends in a document that feeds the next.

```mermaid
flowchart LR
  subgraph D1["First diamond: the right problem"]
    direction LR
    A["1. discover"] --> B["2. define"]
  end
  subgraph D2["Second diamond: the right solution"]
    direction LR
    C["3. prototype"] --> V["4. validate"] --> E["5. specify"]
    V -- "goes back if there is a severe problem" --> C
  end
  B --> C
```

| Stage | What happens | Deliverable |
| --- | --- | --- |
| **1. Discovery** | Six sources (code, documentation, interviews, support, heuristic evaluation, usage data), processed with anonymization and origin, and cross-checked in a divergence map | Discovery report, with gaps and hypotheses |
| **2. Definition** | Problem statements, prioritization, How Might We, experience principles, future journey, HEART metrics, process map | Definition document, with agreed scope |
| **3. Prototyping** | Slicing plan and fully functional prototypes: states, exceptions, mock data and scenarios | Prototype of each slice, published at a link |
| **4. Validation** | Moderated testing with think-aloud, Nielsen's 0–4 severity, short rounds | Findings and the decision: approve or redo |
| **5. Specification** | Behavior record extracted from the prototype, given / when / then requirements, open questions | Canonical spec + navigable prototype |

**Validation with users is the most important stage of the method.** Users actually use the prototype, and their response decides whether the slice moves on or goes back.

## Principles

1. Every claim cites the evidence.
2. What has no evidence becomes a question or a hypothesis, never a fact.
3. Everything traceable by ID, from the requirement down to the interview excerpt, ticket or line of code.
4. People become roles: raw material stays local, and only the anonymized, processed material goes into the repository.
5. Sources are read-only.
6. Flow before screen.
7. Fidelity of behavior, not of stack.
8. Knowledge lives outside the chat, versioned and reviewed in pull requests.
9. The human approves.

## Traceability

```
raw/ (local)  →  processed/ F-…  →  problem P-…  →  validation V-…  →  requirement R-…
```

Someone who only has the Git repo sees the path to the proof, but not its content. The proof exists, but stays protected. Details in [docs/traceability.md](docs/traceability.md).

## How to use

Requires Node 22 or newer. Install the `uxtospec` command once; it then exists in your terminal and in the agent's, which uses `uxtospec check` and `uxtospec next-id` while working:

```bash
npm install -g uxtospec
cd /path/to/your/project
uxtospec install
```

To just try it without installing: `npx uxtospec install`. To develop from a clone of this repository, run `npm link` in the clone folder.

Installation starts with triage: terrain (greenfield or brownfield), scope, project type, spec target and the demand of the first cycle. Then it creates:

- `.uxtospec/`: the method (constitution, agent instructions, scripts) and the project configuration (`config.yaml`), kept apart from the work;
- the stage folders (`discover/`, `define/`, `prototype/`, `specify/`, `decisions/`) and the first cycle in `cycles/<cycle>/cycle.yaml`;
- a block in `.gitignore` that keeps raw material (`raw/`) and the participant key out of Git;
- the link to [Claude Code](https://claude.com/claude-code): a block in `CLAUDE.md` that loads the method, and the `raw/` protection in `.claude/settings.json`.

As the project moves forward, `check` verifies the traceability chain (unique IDs, origins, evidence for problems and requirements, leaked participant names) and generates the matrix:

```bash
uxtospec check --matrix
```

Raw material comes in through the CLI, which strips people's names from paths and locks `raw/` against writes:

```bash
uxtospec import interview.md --source interviews --new-participant user --name "…"
uxtospec source update code --repo <repository-url>
```

In Claude Code, discovery is driven by the `uxtospec-discover` and `uxtospec-process-source` skills.

Running the install again updates the method files without touching the work or the configuration. To run without prompts, use flags (`--help` lists them all):

```bash
uxtospec install --yes --terrain brownfield --project-type system --demand full-redesign
```

## Documentation

- [The method](docs/method.md): positioning, constitution, triage and the five stages
- [Folder structure](docs/folder-structure.md): the folder contract of a project
- [Traceability and anonymization](docs/traceability.md)
- [Notes for the manifesto](docs/manifesto-notes.md)
- [Example: a complete cycle](examples/README.md), on a fictional vet clinic

## Roadmap

- [x] **M0:** repository, license, master document of the method
- [x] **M1:** `npx uxtospec install` with triage and structure creation
- [x] **M1.5:** traceability IDs and `uxtospec check`
- [x] **M2:** discovery stage with agents
- [x] **M3:** definition stage
- [x] **M4:** prototype starter (`uxtospec prototype init`), slicing plan and single-file publishing (`uxtospec publish`)
- [x] **M5:** validation stage (`uxtospec import --round`)
- [x] **M6:** specification, with output for a dev team without an SDD method
- [x] Closing a cycle (`uxtospec cycle close`): the spec delta of a new capability becomes the canonical spec
- [ ] Changes to an existing capability: delta format and merge
- [ ] Later: adapters (OpenSpec, Spec Kit, BMAD, Lovable), integration with other tools

## Inspirations

- [Double Diamond](https://www.designcouncil.org.uk/our-resources/the-double-diamond/), by the Design Council
- [Nielsen Norman Group](https://www.nngroup.com/): heuristics, severity, moderated testing
- [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD), for its guided triage and scale-based tracks
- [Spec Kit](https://github.com/github/spec-kit) and [OpenSpec](https://github.com/Fission-AI/OpenSpec), as spec targets
- Decades of experience design practice inside development teams

## Author

Created by **Marcelo Guerra** ([@celloguerra](https://github.com/celloguerra)).

## License

Distributed under the MIT license. See [LICENSE](LICENSE).

The UXtoSpec name and logo are not covered by the MIT license.
