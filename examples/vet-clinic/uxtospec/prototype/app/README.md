# Prototype app

Created by `uxtospec prototype init`. It belongs to the project: edit it freely. The method's procedure is in `.uxtospec/agents/prototype/prototype.md`.

```bash
npm install
npm run dev          # http://localhost:5173
```

To publish a slice for a validation round, from the project root: `uxtospec publish <slice>`. It builds one `prototype.html` and saves it in the round folder.

## Structure

| Path | What it holds |
| --- | --- |
| `src/slices/<slice>/` | One folder per slice: `index.ts` (routes and scenarios), `types.ts`, `seed.ts`, `service.ts`, views |
| `src/slices/index.ts` | The list of slices |
| `src/design-system/` | Tokens (`tokens.css`) and components (`Ux*`) |
| `src/lib/` | Service simulation, session and scenarios, moderator panel |

## Conventions

- Screens ask `service.ts` for data, never `seed.ts` directly. `simulate()` adds latency and handles the `loading` and `error` scenarios.
- Types in `types.ts` are the reference data model for the spec.
- Each state and exception of the slice's flow (FL) is a named scenario in `index.ts`, in English kebab-case.
- URL parameters: `?scenario=<id>`, `?session=U-04`, `?slow=1`, `?reset=1`.
- Moderator panel: Ctrl+Shift+M.
- Text the participant reads is in the project's language.
