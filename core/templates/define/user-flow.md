# User flow: <!-- task name -->

### UF-NN — <!-- persona does the task -->

Status: active
Origin: <!-- framing: P-…, M-…, HMW-…, XP-… (never an R) -->
Persona: <!-- PER-NN -->

Entry point: <!-- where the person starts: screen, link, notification -->

```mermaid
flowchart TD
  entry([Entry point]) --> step[Step]
  step --> choice{Decision?}
  choice -- yes --> success([Success exit])
  choice -- no --> other([Other exit])
```

## Steps

1. <!-- what the person does, and what the system shows -->

## Decisions

- <!-- where the path splits, and on what -->

## Exit points

- **Success:** <!-- what the person has achieved -->
- **Other exits:** <!-- error, abandon, hand-off to another flow (UF or FL) -->
