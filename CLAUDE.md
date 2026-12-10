# UXtoSpec: regras para o Claude Code

Repositório da ferramenta UXtoSpec (método + CLI `uxtospec`). Público, licença MIT.

## Fonte da verdade

- O método está em `docs/pt-BR/` (`method.md` é o índice). `docs/reference/` é histórico: não edite, só consulte.
- A árvore de `docs/pt-BR/folder-structure.md` é **contrato**. Caminhos, slugs, parâmetros e IDs não mudam sem decisão do autor e nota de migração.
- Pendências marcadas `TODO(decisão)` são do autor. Não decida sozinho: pergunte, ou deixe o ponto de extensão marcado.
- Se encontrar contradição entre documentos, liste e pergunte.

## Confidencialidade

- Nunca escreva neste repositório nomes de clientes, empresas, pessoas ou sistemas reais, nem dados ou trechos de entrevistas. Generalize o padrão e descarte o conteúdo.
- `_private/` e `CLAUDE.local.md` são locais e nunca sobem.
- O pre-commit (`.githooks/pre-commit`) roda `scripts/check-text.mjs`, que recusa termos da lista local `_private/forbidden-terms.txt`. Ative por clone: `git config core.hooksPath .githooks`.

## Idioma e nomes

- Pastas, arquivos, comandos, identificadores de agentes, parâmetros e IDs em inglês, kebab-case (`INSTRUCTIONS.md` em maiúsculas).
- Conteúdo de templates, instruções e documentação em português do Brasil, com frases curtas.
- "UXtoSpec" na prosa, "uxtospec" no técnico. Termos consagrados de UX com o nome canônico em inglês.

## Código

- Node >= 22 (desenvolvimento e CI em 24), ESM, sem etapa de build. Prefira zero dependências de runtime.
- Testes com `node:test` em `test/`. `npm test` roda a checagem de texto e os testes.
- O método genérico (sequência, regras de evidência, templates, formatos) fica separado da configuração de cada projeto (fontes, stack, design system, convenções).

## Git

- Commits pequenos e descritivos, em português.
- Nunca faça push sem o autor pedir.
