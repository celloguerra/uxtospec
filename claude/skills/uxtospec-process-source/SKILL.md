---
name: uxtospec-process-source
description: Processa material bruto de uma fonte do UXtoSpec (discover/sources/<fonte>/raw/ → processed/), anonimizando pessoas e gerando achados F com origem e Status draft. Use quando a pessoa pedir para processar, analisar ou extrair achados de entrevistas, transcrições de reunião, documentação, código, tickets de suporte, avaliação heurística, dados de uso ou das fontes de greenfield (restrições, avaliações públicas, concorrentes, solução atual).
---

# UXtoSpec: processar uma fonte

Siga o procedimento em `.uxtospec/agents/discover/process-source.md` e, para a fonte em questão, `.uxtospec/agents/discover/sources/<fonte>.md` e `discover/sources/<fonte>/INSTRUCTIONS.md`.

Regras que valem o tempo todo:

- Um arquivo bruto por vez. Mostre o resultado e espere a revisão antes do próximo.
- Nunca escreva em `raw/` nem leia `.uxtospec/local/`.
- Pessoas viram papéis e códigos. Nenhum nome real no processado.
- Todo achado nasce com `Status: draft`. Só a pessoa promove para `active`.
- IDs com `uxtospec next-id F-<CÓDIGO>`. Termine com `uxtospec check`.
