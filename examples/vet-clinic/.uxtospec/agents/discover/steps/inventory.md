# Step 2: System inventory

Produces `discover/system-inventory.md`, from the template `.uxtospec/templates/discover/system-inventory.md`. It is the map where all findings fit.

## What goes in

- **Modules**, each with a short, stable name. Findings use these names in the `Module:` field.
- **Main screens and flows** of each module.
- **User profiles** and the **profiles × modules** matrix: who uses what.
- For each module, a link to the technical notes of the `code/` source (`discover/sources/code/processed/`), when they exist.

## What stays out

Stack, database, tables and integrations: these belong in the `code/` source notes. The inventory is read by the people who design and validate.

## How to do it

1. Start from the briefing and from what the user knows. Ask about modules and profiles.
2. If `code/` or `documentation/` were already processed, use their findings (routes, menus, permissions, manuals) and cite them.
3. **Greenfield:** the inventory describes the current solution (spreadsheet, paper, manual process, another system), from the `current-solution/` source, and what is expected from the product.
4. Keep the inventory alive: when a new source reveals a module or profile, propose the update.

## Validation

Show the inventory and ask for acceptance. Once validated, record it in the header: `Validated: <date> by <role>`.
