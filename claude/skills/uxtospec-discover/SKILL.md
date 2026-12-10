---
name: uxtospec-discover
description: Conduz a etapa de Descoberta do UXtoSpec (briefing, inventário do sistema, fontes, mapa de divergências e relatório de descoberta). Use quando a pessoa pedir para começar ou continuar a descoberta, perguntar em que ponto ela está, ou pedir o briefing, o inventário, o mapa de divergências, os artefatos (afinidade, jornada atual, personas) ou o relatório de descoberta.
---

# UXtoSpec: Descoberta

Siga o procedimento em `.uxtospec/agents/discover/discover.md`. Ele diz como diagnosticar onde a descoberta está e qual arquivo de passo ler em seguida. Leia só o passo da vez.

Regras que valem o tempo todo (detalhe em `.uxtospec/AGENTS.md` e `.uxtospec/constitution.md`):

- Um passo por vez, com a validação da pessoa ao fim de cada um.
- Nunca escreva em `raw/` nem leia `.uxtospec/local/`. Material novo entra pela pessoa, com `uxtospec import`.
- Toda afirmação cita a origem por ID ou caminho. Sem evidência, vira pergunta (Q) ou hipótese (H).
- IDs novos com `uxtospec next-id <prefixo>`. Feche cada passo com `uxtospec check`.
- Para processar material bruto de uma fonte, use a skill `uxtospec-process-source`.
