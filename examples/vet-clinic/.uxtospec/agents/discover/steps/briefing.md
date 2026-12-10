# Step 1: Briefing

Produces `discover/briefing.md`, from the template `.uxtospec/templates/discover/briefing.md`.

Without a briefing, source analysis prioritizes nothing. It is the first step, and it does not depend on any processed source.

## How to do it

1. Interview the user, one question at a time, and write in their words:
   - Why does the project exist? What is the business goal?
   - Which questions must discovery answer? (Ask for 3 to 7, concrete.)
   - What is out of scope?
   - Who are the stakeholders? (As roles, never names.)
   - What are the constraints: deadline, technology, regulation, budget, access to users?
   - Which sources exist and which do not? (Compare with the active sources in `config.yaml`.)
2. If the user already has a briefing document, ask them to import it into `documentation/` and use it as a starting point, citing it.
3. What the user cannot answer becomes a question (`Q-NN`) in the "Open questions" section.

## Validation

Show the briefing and ask for acceptance. Once validated, record it in the header: `Validated: <date> by <role>`.
