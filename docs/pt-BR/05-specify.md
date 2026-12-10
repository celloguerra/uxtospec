# Etapa 5: Especificação (`specify/` e `cycles/<cycle>/spec-delta/`)

Segundo diamante, lado convergente: transformar cada fatia validada numa especificação pronta para o desenvolvimento. É aqui que o UXtoSpec entrega o seu produto: uma spec em que **cada requisito aponta o problema e a evidência que o justificam**.

- **Entrada:** a fatia aprovada na validação, com o protótipo e os `findings.md` das rodadas. Fatia que não passou pela validação não entra.
- **Unidade de trabalho:** a spec canônica é organizada por **capacidade** do sistema (`specify/<capability>/`), e não por fatia. Uma fatia pode tocar várias capacidades, e uma capacidade é construída por várias fatias ao longo dos ciclos. O `slices/<slice>.md` lista as capacidades que a fatia toca.
- **Durante o ciclo:** o que a fatia muda na spec é escrito como delta em `cycles/<cycle>/spec-delta/<capability>/`, com requisitos adicionados, alterados e removidos. No fechamento do ciclo, o delta é incorporado à spec canônica.
- **Saída:** a spec canônica, depois convertida no formato do destino escolhido no setup.
- **Papel da IA:** extrair do protótipo e redigir. As decisões e o aceite final são das pessoas.

## Registro de comportamento

Cada protótipo entrega para a spec um registro de comportamento: a descrição estruturada do que o protótipo faz. É a ponte entre o protótipo navegado pelo usuário e o texto que o time de dev lê. Fica em `specify/<capability>/behavior-record.md`.

| Item | O que registra | De onde sai |
| --- | --- | --- |
| Telas e rotas | Cada tela, sua rota e como se chega nela | Rotas do protótipo |
| Estados | Vazio, carregando, erro, sucesso, sem permissão e outros específicos da tela | Cenários da simulação de dados |
| Regras de negócio | Validações, cálculos, permissões e condições | Mapa de processos e código do protótipo |
| Exceções | O que acontece quando algo sai do caminho principal | Mapa de processos e cenários de erro |
| Textos de interface | Rótulos, mensagens, avisos e confirmações | Protótipo |
| Dados | Entidades, campos, tipos e obrigatoriedade | Tipos TypeScript dos dados simulados |

Como os dados simulados são tipados e os cenários têm nome, boa parte do registro pode ser extraída automaticamente pelo agente e depois revisada por uma pessoa.

## Passos

1. **Extração:** o agente percorre o protótipo da fatia (rotas, cenários, tipos e textos) e gera o registro de comportamento. Uma pessoa revisa e corrige.
2. **Cruzamento com a validação:** o que o usuário confirmou vira requisito. O que foi ajustado depois do teste aparece com o motivo (V → DEC).
3. **Escrita da spec:** requisitos com critérios de aceite no formato **dado / quando / então**, regras, exceções, dados e requisitos de experiência, sempre com a origem de cada item.
4. **Perguntas em aberto:** o que o protótipo não resolve vira pergunta registrada (Q-NN), dirigida a negócio, desenvolvimento ou usuários. Nunca vira suposição.
5. **Refinamento com o time de dev:** uma sessão de passagem em que o dev lê a spec com o protótipo aberto. As dúvidas voltam como perguntas, e as respostas atualizam a spec.
6. **Geração da saída:** a spec canônica é convertida no formato do destino escolhido no setup.

## Conteúdo da spec

`specify/<capability>/spec.md` tem sempre as mesmas seções.

| Seção | Conteúdo | Origem |
| --- | --- | --- |
| Contexto e problema | Quem sofre, o quê e qual o impacto | `define/problem-statements.md` (P) |
| Objetivo | O que a capacidade resolve e as fatias que a construíram | `cycles/<cycle>/slices/<slice>.md` |
| Fluxos | Caminho principal e alternativos, em Mermaid | `define/process-map/` (FL) |
| Requisitos e critérios de aceite | Cada requisito (R-NNN) com cenários dado / quando / então e uma linha de origem | Registro de comportamento e validação |
| Regras de negócio | Validações, cálculos e permissões | Mapa de processos e registro de comportamento |
| Estados e exceções | Cada estado de tela e o que acontece em cada exceção | Registro de comportamento |
| Modelo de dados de referência | Entidades, campos e tipos usados na interface | Tipos dos dados simulados |
| Textos de interface | Rótulos, mensagens e confirmações | Protótipo |
| Requisitos de experiência | Acessibilidade (WCAG 2.2 AA), mensagens de erro, desempenho percebido e princípios de experiência | `define/experience-principles.md` (XP) |
| Evidências da validação | O que o teste confirmou e o que mudou depois dele | `cycles/<cycle>/validate/<slice>/round-NN/findings.md` (V) |
| Perguntas em aberto | O que ainda depende de alguém responder | Passos 4 e 5 (Q) |
| Rastreabilidade | Requisito → problema → achado → fonte | Gerada pelo `uxtospec check` |

O protótipo navegável acompanha a spec como referência visual e de comportamento. O modelo de dados é de referência, porque a modelagem real é decisão do time de dev.

TODO(decisão): templates de `spec.md` e `behavior-record.md`, com um exemplo preenchido a partir de uma fatia real, anonimizada. Formato do `spec-delta/` (seções ADDED / MODIFIED / REMOVED, no estilo do OpenSpec) a fechar junto.

## Saída por destino

A spec canônica é sempre a mesma. O que muda é o formato gerado para o destino escolhido no setup, por meio de adaptadores. A saída vai para `specify/exports/<target>/`, é gerada e nunca é editada à mão. Opcionalmente, é copiada para a pasta nativa da ferramenta.

| Destino | Formato da saída |
| --- | --- |
| Time de dev sem método de SDD (primeiro destino) | A própria spec canônica em markdown, com o protótipo navegável publicado |
| OpenSpec, Spec Kit ou BMAD | Arquivos no formato de entrada de cada ferramenta, gerados a partir da spec canônica |
| Lovable e outras ferramentas de vibe coding | Prompt estruturado, mais enxuto, com fluxos, telas, estados e textos |

TODO(decisão): formato de cada adaptador (OpenSpec, Spec Kit, BMAD, Lovable), um por vez, depois que o método estiver funcionando.

## Critério de saída

A fatia está especificada quando:

- todo requisito aponta o problema e o achado de validação que o justificam;
- todo estado e toda exceção do registro de comportamento têm critério de aceite;
- nenhuma pergunta bloqueante continua aberta;
- o time de dev leu a spec com o protótipo e deu o aceite.
