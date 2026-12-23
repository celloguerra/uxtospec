# UXtoSpec

**From UX research to specification.** An evidence-driven UX process method that ends in a software specification where every requirement points to the problem and the evidence that justify it.

Site: [uxtospec.org](https://uxtospec.org) · Blog, with release notes: [uxtospec.org/blog](https://uxtospec.org/blog/)

> Status: **v0.6, under construction.** The method is already in use on a real project, and this documentation is being written from that practice.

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
| **2. Definition** | Problem statements, prioritization, How Might We, experience principles, future journey, HEART metrics, user flows, process map | Definition document, with agreed scope |
| **3. Prototyping** | Slicing plan and fully functional prototypes: states, exceptions, mock data and scenarios | Prototype of each slice, published at a link |
| **4. Validation** | Moderated testing with think-aloud, Nielsen's 0–4 severity, short rounds | Findings and the decision: approve or redo |
| **5. Specification** | Behavior record extracted from the prototype, given / when / then requirements, open questions | Canonical spec + navigable prototype |

**Validation with users is the most important stage of the method.** Users actually use the prototype, and their response decides whether the slice moves on or goes back.

### How much to do: tiers

Not every demand needs every artifact. The [Universal UX Standard](docs/standard.md) lists 43 UX artifact types in three tiers: **Core** (12, the minimum for any demand), **Extended** (27) and **Complete** (43). Brownfield adds 5 more. Each cycle picks a tier, suggested from the project type and the demand.

Skipping a recommended artifact is allowed, but never silent: it goes into a waivers file with the reason and the risk, and someone accepts it. `uxtospec status` shows a coverage score, and the spec carries it to the dev team.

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

Requires Node 22 or newer and [Claude Code](https://claude.com/claude-code). In your project folder:

```bash
npx uxtospec@latest
```

The installer asks up to six questions about the project (what you are working on, how much of it, what kind of product, the tier, who builds from the spec, and the content language), shows what it will create and asks before writing. Your source code is not touched. It creates:

- `uxtospec/config.yaml`: your answers. The project's work (research, decisions, cycles, prototype, spec) grows in `uxtospec/` as you go;
- `.uxtospec/`: the method (constitution, agent instructions, templates, scripts), replaced on update;
- `.claude/skills/`: the `/uxtospec` entry point and the stage skills, plus the `raw/` protection in `.claude/settings.json`;
- two lines in `CLAUDE.md` and a block in `.gitignore` that keeps raw material and the participant key out of Git.

Then open Claude Code in the folder and type `/uxtospec`. It asks what you want to solve first, opens the cycle and guides you stage by stage. Claude makes the commits for you.

The agent uses the CLI while it works, and you can too:

```bash
npx uxtospec status            # where the project stands: cycle, stage, slices, coverage
npx uxtospec slice status orders validating   # a slice's status; the plan's table follows
npx uxtospec check --matrix    # traceability: IDs, origins, evidence, leaked names; the matrix
npx uxtospec export            # the handoff for the dev team, in uxtospec/specify/exports/
npx uxtospec import interview.md --source interviews --new-participant user --name "…"
```

Running `npx uxtospec` again updates the method without touching the work. A project set up with 0.4 or earlier is moved into `uxtospec/` (with `git mv`, so history follows the files). Without prompts: `npx uxtospec --yes --terrain brownfield --type application --lang pt-BR` (`--help` lists every flag). Installing the command globally (`npm install -g uxtospec`) also works; then use `uxtospec` instead of `npx uxtospec`.

## Documentation

- [The method](docs/method.md): positioning, constitution, triage and the five stages
- The stages: [discover](docs/01-discover.md), [define](docs/02-define.md), [prototype](docs/03-prototype.md), [validate](docs/04-validate.md), [specify](docs/05-specify.md)
- [Universal UX Standard](docs/standard.md): the 43 artifact types, tiers and the risk of each gap
- [Folder structure](docs/folder-structure.md): the folder contract of a project
- [Traceability and anonymization](docs/traceability.md)
- [Decisions of 2026-12-13](docs/decisions-2026-12-13.md): tiers, waivers, coverage, spec deltas and the dev team handoff
- [Notes for the manifesto](docs/manifesto-notes.md)
- [Example: a complete cycle](examples/README.md), on a fictional vet clinic

## Roadmap

- [x] **M0:** repository, license, master document of the method
- [x] **M1:** `npx uxtospec` with triage and structure creation
- [x] **M1.5:** traceability IDs and `uxtospec check`
- [x] **M2:** discovery stage with agents
- [x] **M3:** definition stage
- [x] **M4:** prototype starter (`uxtospec prototype init`), slicing plan and single-file publishing (`uxtospec publish`)
- [x] **M5:** validation stage (`uxtospec import --round`)
- [x] **M6:** specification, with output for a dev team without an SDD method
- [x] Closing a cycle (`uxtospec cycle close`): the spec delta of a new capability becomes the canonical spec
- [x] Changes to an existing capability: delta format and merge
- [x] Tiers, waivers and coverage score (Core, Extended, Complete)
- [x] Dev team handoff (`uxtospec export`), in the project language
- [ ] Adapters, in this order: BMAD, OpenSpec, vibe coding tools
- [ ] Extended and Complete artifacts, as real projects need them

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
