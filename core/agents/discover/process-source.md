# Process raw material (raw/ → processed/)

The procedure is the same for every source. What changes from one source to another is in `sources/<source>.md` and in the source folder's `INSTRUCTIONS.md`, which holds what is specific to the project.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. If the user did not say, ask which source and which material to process. List what is in `discover/sources/<source>/raw/` and has no matching file in `processed/` yet.
2. Read, in this order: `sources/<source>.md` (from this method), `discover/sources/<source>/INSTRUCTIONS.md` (from the project) and `discover/briefing.md` (to know what discovery needs to answer).
3. **One file at a time.** Process one, show the result, wait for the review, and only then move to the next.

## Reading

- Read the file in `raw/`. If there is a version in `raw/_converted/` (PDF, .docx and similar, already converted), read that one. If there is no conversion and you cannot read the format, ask the user to install `markitdown` or `pandoc` and import again, or to export as .md or .txt.
- **Never write to `raw/`** and never read `.uxtospec/local/`.

## Writing

One processed file per raw file, in `discover/sources/<source>/processed/`, named after the raw file in lowercase kebab-case: `2026-11-03_interview_U-04.md` becomes `2026-11-03-interview-u-04.md`. Use the template `.uxtospec/templates/discover/processed.md`.

Each finding:

```markdown
### F-INT-012 — Short title that states the finding

Participant: U-04 (user, role: financial analyst)
Module: order approval
Status: draft

What was said, observed or found, in a few sentences, in the project's language.

> "Short, literal excerpt, with names replaced by [role]."

Origin: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
```

- **ID:** run `uxtospec next-id F-<CODE>` for each finding. Never count by hand. Codes: INT, DOC, COD, SUP, HEU, USE, CON, REV, CMP, CUR.
- **Status: draft.** Every finding starts as `draft`. Only the user promotes it to `active`, after review. Never mark `active` on your own.
- **Origin:** the path of the **original** file in `raw/`, relative to the project, plus the excerpt: time (interviews and recordings), page or section (documents), line (code, spreadsheets). If you read the converted version, cite the original and the page or section.
- **Module:** use the names from `system-inventory.md`, when it exists.
- **One finding, one idea.** Small findings combine later. Large findings do not split well.
- **Language:** write the finding content in the project's language (`language` in `.uxtospec/config.yaml`). Field names (`Participant`, `Module`, `Type`, `Status`, `Origin`) stay in English.

## Anonymization

- People become roles and codes. The file's participant is the code in the file name (`U-04`). Ask the user for their role if the material does not make it clear.
- Other people mentioned in the material become roles: "the area manager", "a colleague from finance". Never the name.
- Watch out for small groups: "the CFO" identifies a single person. Prefer a more generic role.
- Literal quotes only if short, with names replaced by `[role]`.
- No email, phone, ID document, address or user identifier in the processed file.

## Evidence

- Only what is in the material is a finding. Your interpretation goes in as a hypothesis (`H-NN`, in the report) or a question (`Q-NN`), never as a finding.
- A finding that contradicts another finding is not corrected: both stay, and the contradiction goes to the divergence map.
- If the material does not answer a briefing question, record it at the end of the processed file, in the "Gaps" section.

## When the file is done

1. Run `uxtospec check` and fix the errors.
2. Show the user: how many findings, their titles and the gaps.
3. Ask for review: the user can correct, discard (`Status: deprecated`) or approve. Once approved, switch the reviewed findings to `Status: active`, only the ones the user approved.
