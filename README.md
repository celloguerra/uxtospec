# UXtoSpec

**Da pesquisa de UX à especificação.** Um método de processo de UX, guiado por evidências, que termina numa especificação de software em que cada requisito aponta o problema e a evidência que o justificam.

> Status: **v0.1, em construção.** O método já está em uso num projeto real, e esta documentação vem sendo escrita a partir dessa prática. O instalador ainda não foi publicado.

---

## Por que existe

O Spec-Driven Development (SDD) resolveu um problema importante: dar aos agentes de IA uma especificação clara antes de gerar código. Mas ele parte do princípio de que **já se sabe o que deve ser construído**.

Na prática, essa é justamente a parte mais difícil. Processos mal compreendidos, regras de negócio escondidas no banco, documentação que não bate com o sistema e telas desenhadas antes de entender o fluxo produzem especificações bem escritas de soluções erradas. Com IA, isso acontece mais rápido e em maior volume.

O UXtoSpec recoloca o humano no centro desse processo. Ele organiza o trabalho de design (entender, definir, prototipar, validar e especificar) para que a especificação nasça de evidências, e não de suposições. **A IA extrai, organiza e redige. As decisões e o aceite são das pessoas.**

## Onde ele entra

```
pesquisa e processo de UX  ──►  UXtoSpec  ──►  spec rastreável  ──►  Spec Kit · OpenSpec · BMAD · time de dev
```

O UXtoSpec não substitui o SDD: é a etapa anterior. As ferramentas de SDD começam do requisito. O UXtoSpec começa da pesquisa.

## Como funciona

O método segue o Double Diamond, em cinco etapas. Cada uma termina num documento que alimenta a seguinte.

```mermaid
flowchart LR
  subgraph D1["Primeiro diamante: o problema certo"]
    direction LR
    A["1. discover"] --> B["2. define"]
  end
  subgraph D2["Segundo diamante: a solução certa"]
    direction LR
    C["3. prototype"] --> V["4. validate"] --> E["5. specify"]
    V -- "volta se houver problema grave" --> C
  end
  B --> C
```

| Etapa | O que acontece | Entrega |
| --- | --- | --- |
| **1. Descoberta** | Seis fontes (código, documentação, entrevistas, suporte, avaliação heurística, dados de uso), processadas com anonimização e origem, e cruzadas num mapa de divergências | Relatório de descoberta, com lacunas e hipóteses |
| **2. Definição** | Declarações de problema, priorização, How Might We, princípios de experiência, jornada futura, métricas HEART, mapa de processos | Documento de definição, com escopo acordado |
| **3. Prototipação** | Plano de fatiamento e protótipos totalmente funcionais: estados, exceções, dados simulados e cenários | Protótipo de cada fatia, publicado num link |
| **4. Validação** | Teste moderado com think-aloud, severidade 0–4 de Nielsen, rodadas curtas | Achados e a decisão: aprovar ou refazer |
| **5. Especificação** | Registro de comportamento extraído do protótipo, requisitos dado / quando / então, perguntas em aberto | Spec canônica + protótipo navegável |

**A validação com usuários é a etapa mais importante do método.** O usuário usa o protótipo de verdade, e a resposta dele decide se a fatia segue ou volta.

## Princípios

1. Toda afirmação cita a evidência.
2. O que não tem evidência vira pergunta ou hipótese, nunca fato.
3. Tudo rastreável por ID, do requisito até o trecho de entrevista, ticket ou linha de código.
4. Pessoas viram papéis: o material bruto fica local, e só o processado, anonimizado, sobe para o repositório.
5. As fontes são somente leitura.
6. Fluxo antes de tela.
7. Fidelidade de comportamento, não de stack.
8. O conhecimento fica fora do chat, versionado e revisado em pull request.
9. O humano aprova.

## Rastreabilidade

```
raw/ (local)  →  processed/ F-…  →  problema P-…  →  validação V-…  →  requisito R-…
```

Quem só tem o Git vê o caminho da prova, mas não o conteúdo. A prova existe, mas fica protegida. Detalhes em [docs/pt-BR/traceability.md](docs/pt-BR/traceability.md).

## Como usar

O pacote ainda não foi publicado no npm. Quando for:

```bash
npx uxtospec install
```

Enquanto isso, para testar a partir de um clone deste repositório (Node 22 ou mais novo), registre o comando `uxtospec` uma vez com o `npm link`. Ele passa a existir no seu terminal e no do agente:

```bash
cd /caminho/do/clone/uxtospec && npm link
cd /pasta/do/seu/projeto
uxtospec install
```

A instalação começa com a triagem: terreno (greenfield ou brownfield), escopo, tipo de projeto, destino da spec e a demanda do primeiro ciclo. Depois ela cria:

- `.uxtospec/`: o método (constituição, instruções para agentes, scripts) e a configuração do projeto (`config.yaml`), separados do trabalho;
- as pastas de etapa (`discover/`, `define/`, `prototype/`, `specify/`, `decisions/`) e o primeiro ciclo em `cycles/<cycle>/cycle.yaml`;
- um bloco no `.gitignore` que mantém o material bruto (`raw/`) e a chave de participantes fora do Git;
- a ligação com o [Claude Code](https://claude.com/claude-code): um bloco no `CLAUDE.md` que carrega o método e a proteção do `raw/` no `.claude/settings.json`.

Com o projeto andando, o `check` confere a cadeia de rastreabilidade (IDs únicos, origens, evidência dos problemas e requisitos, nomes de participantes vazando) e gera a matriz:

```bash
uxtospec check --matrix
```

O material bruto entra pela CLI, que tira nomes de pessoas dos caminhos e trava o `raw/` contra escrita:

```bash
uxtospec import entrevista.md --source interviews --new-participant user --name "…"
uxtospec source update code --repo <url-do-repositório>
```

No Claude Code, a descoberta é conduzida pelas skills `uxtospec-discover` e `uxtospec-process-source`.

Rodar a instalação de novo atualiza os arquivos do método sem tocar no trabalho nem na configuração. Para rodar sem perguntas, use flags (`--help` lista todas):

```bash
uxtospec install --yes --terrain brownfield --project-type system --demand full-redesign
```

## Documentação

- [O método](docs/pt-BR/method.md): posicionamento, constituição, triagem e as cinco etapas
- [Estrutura de pastas](docs/pt-BR/folder-structure.md): o contrato de pastas de um projeto
- [Rastreabilidade e anonimização](docs/pt-BR/traceability.md)
- [Notas para o manifesto](docs/manifesto-notes.md)

A documentação está em português por enquanto. A estrutura já está pronta para `docs/en/`.

## Roadmap

- [x] **M0:** repositório, licença, documento mestre do método
- [x] **M1:** `npx uxtospec install` com triagem e criação da estrutura
- [x] **M1.5:** IDs de rastreabilidade e `uxtospec check`
- [x] **M2:** etapa de descoberta com agentes
- [ ] **M3:** etapa de definição
- [ ] **M4:** starter de protótipo e plano de fatiamento
- [ ] **M5:** etapa de validação
- [ ] **M6:** especificação, com saída para um time de dev sem método de SDD
- [ ] Depois: adaptadores (OpenSpec, Spec Kit, BMAD, Lovable), internacionalização, integração com outras ferramentas

## Inspirações

- [Double Diamond](https://www.designcouncil.org.uk/our-resources/the-double-diamond/), do Design Council
- [Nielsen Norman Group](https://www.nngroup.com/): heurísticas, severidade, teste moderado
- [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD), pela triagem guiada e pelas trilhas por escala
- [Spec Kit](https://github.com/github/spec-kit) e [OpenSpec](https://github.com/Fission-AI/OpenSpec), como destinos da spec
- Décadas de prática em design de experiência dentro de equipes de desenvolvimento

## Autor

Criado por **Marcelo Guerra** ([@celloguerra](https://github.com/celloguerra)).

## Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE).

O nome UXtoSpec e o logo não são cobertos pela licença MIT.
