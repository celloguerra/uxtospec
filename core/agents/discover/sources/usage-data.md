# Source: usage-data (F-USE)

Analytics, logs, funnels, drop-off, rarely used screens.

TODO(decision): how to collect usage data. For now, process what the user imports.

> Method file: it is replaced when UXtoSpec is updated. What is specific to the project goes in the `INSTRUCTIONS.md` of the source folder.

## What to extract

- One finding per quantitative fact: the metric, the value, the period, the segment (profile, module, screen) and where it came from (tool, query).
- Funnels: at which step people drop off, and how many.
- What is **not used** is also a finding.

## Watch out

- No user identifier, email or IP in the processed file: aggregates only.
- A number without context misleads. Record the period and the sample size.
- These numbers are the baseline for the HEART metrics in Definition: keep the exact value.
