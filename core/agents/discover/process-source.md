# Processar material bruto (raw/ → processed/)

O procedimento é o mesmo para todas as fontes. O que muda de uma fonte para outra está em `sources/<fonte>.md` e no `INSTRUCTIONS.md` da pasta da fonte, que traz o que é específico do projeto.

> Arquivo do método: é substituído quando o UXtoSpec é atualizado.

## Antes de começar

1. Pergunte qual fonte e qual material processar, se a pessoa não disse. Liste o que está em `discover/sources/<fonte>/raw/` e ainda não tem arquivo correspondente em `processed/`.
2. Leia, nesta ordem: `sources/<fonte>.md` (deste método), `discover/sources/<fonte>/INSTRUCTIONS.md` (do projeto) e `discover/briefing.md` (para saber o que a descoberta precisa responder).
3. **Um arquivo por vez.** Processe um, mostre o resultado, espere a revisão e só então passe ao próximo.

## Leitura

- Leia o arquivo em `raw/`. Se existir uma versão em `raw/_converted/` (PDF, .docx e afins já convertidos), leia essa. Se não houver conversão e você não conseguir ler o formato, peça à pessoa para instalar `markitdown` ou `pandoc` e importar de novo, ou para exportar em .md ou .txt.
- **Nunca escreva em `raw/`** e nunca leia `.uxtospec/local/`.

## Escrita

Um arquivo processado por arquivo bruto, em `discover/sources/<fonte>/processed/`, com o nome do bruto em kebab-case e minúsculas: `2026-11-03_interview_U-04.md` vira `2026-11-03-interview-u-04.md`. Use o modelo `.uxtospec/templates/discover/processed.md`.

Cada achado:

```markdown
### F-INT-012 — Título curto que diz o achado

Participante: U-04 (usuário, papel: analista financeiro)
Módulo: aprovação de pedidos
Status: draft

O que foi dito, observado ou encontrado, em poucas frases, no idioma do projeto.

> "Trecho curto, literal, com nomes trocados por [papel]."

Origem: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
```

- **ID:** rode `uxtospec next-id F-<CÓDIGO>` para cada achado. Nunca conte à mão. Códigos: INT, DOC, COD, SUP, HEU, USE, CON, REV, CMP, CUR.
- **Status: draft.** Todo achado nasce em `draft`. Só a pessoa promove para `active`, depois de revisar. Nunca marque `active` por conta própria.
- **Origem:** o caminho do arquivo **original** em `raw/`, relativo ao projeto, mais o trecho: tempo (entrevistas e gravações), página ou seção (documentos), linha (código, planilhas). Se você leu a versão convertida, cite o original e a página ou seção.
- **Módulo:** use os nomes do `system-inventory.md`, quando ele existir.
- **Um achado, uma ideia.** Achados pequenos se combinam depois; achados grandes não se separam bem.

## Anonimização

- Pessoas viram papéis e códigos. O participante do arquivo é o código no nome do arquivo (`U-04`). Pergunte à pessoa o papel dele, se não estiver claro no material.
- Outras pessoas citadas no material viram papéis: "o gestor da área", "uma colega do financeiro". Nunca o nome.
- Cuidado com grupos pequenos: "o diretor financeiro" identifica uma pessoa só. Prefira um papel mais genérico.
- Citações literais só curtas, e com nomes trocados por `[papel]`.
- Nada de e-mail, telefone, documento, endereço ou identificador de usuário no processado.

## Evidência

- Só é achado o que está no material. Interpretação sua vai como hipótese (`H-NN`, no relatório) ou pergunta (`Q-NN`), nunca como achado.
- Achado que contradiz outro achado não é corrigido: os dois ficam, e a contradição vai para o mapa de divergências.
- Se o material não responde a uma pergunta do briefing, registre isso no fim do arquivo processado, na seção "Lacunas".

## Ao terminar o arquivo

1. Rode `uxtospec check` e corrija os erros.
2. Mostre à pessoa: quantos achados, os títulos e as lacunas.
3. Peça a revisão: ela pode corrigir, descartar (`Status: deprecated`) ou aprovar. Aprovado, troque os achados revisados para `Status: active`, só os que ela aprovou.
