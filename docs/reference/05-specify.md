# UX to Spec — Etapa 5: Especificação

Dec 10, 2026 · @Marcelo Guerra

## Visão geral

A quinta etapa transforma cada fatia validada em uma especificação pronta para o desenvolvimento. É aqui que o UX to Spec entrega o seu produto final: uma spec em que cada requisito aponta o problema e a evidência que o justificam.

- **Entrada:** a fatia aprovada na validação, com o protótipo e o `validate/<slice>/findings.md`. Fatia que não passou pela validação não entra.
- **Unidade de trabalho:** a mesma fatia do plano de fatiamento. O slug se repete em `prototype/slices/`, `validate/` e `specify/`.
- **Saída:** uma spec canônica por fatia, gerada depois no formato do destino escolhido no setup (time de dev, ferramenta de SDD ou vibe coding).
- **Papel da IA:** extrair do protótipo e redigir. As decisões e o aceite final são das pessoas.

## Registro de comportamento

Cada protótipo entrega para a spec um registro de comportamento: a descrição estruturada do que o protótipo faz. Ele é a ponte entre o protótipo navegado pelo usuário e o texto que o time de dev lê.

| Item | O que registra | De onde sai |
| --- | --- | --- |
| Telas e rotas | Cada tela da fatia, sua rota e como se chega nela | Rotas do protótipo |
| Estados | Vazio, carregando, erro, sucesso, sem permissão e outros específicos da tela | Cenários da simulação de dados |
| Regras de negócio | Validações, cálculos, permissões e condições | Mapa de processos e código do protótipo |
| Exceções | O que acontece quando algo sai do caminho principal | Mapa de processos e cenários de erro |
| Textos de interface | Rótulos, mensagens, avisos e confirmações | Protótipo |
| Dados | Entidades, campos, tipos e obrigatoriedade | Tipos TypeScript dos dados simulados |

O registro fica em `specify/<slice>/behavior-record.md`. Como os dados simulados são tipados e os cenários têm nome, boa parte dele pode ser extraída automaticamente pelo agente e depois revisada por uma pessoa.

## Passos da etapa

1. **Extração:** o agente percorre o protótipo da fatia (rotas, cenários, tipos e textos) e gera o registro de comportamento. Uma pessoa revisa e corrige.
2. **Cruzamento com a validação:** os achados do teste entram na spec. O que o usuário confirmou vira requisito. O que foi ajustado depois do teste aparece com o motivo.
3. **Escrita da spec:** requisitos com critérios de aceite no formato dado / quando / então, regras, exceções, dados e requisitos de experiência, sempre com a origem de cada item.
4. **Perguntas em aberto:** o que o protótipo não resolve vira pergunta registrada, dirigida a negócio, desenvolvimento ou usuários. Nunca vira suposição.
5. **Refinamento com o time de dev:** uma sessão de passagem em que o dev lê a spec com o protótipo aberto. As dúvidas voltam como perguntas, e as respostas atualizam a spec.
6. **Geração da saída:** a spec canônica é convertida no formato do destino escolhido no setup.

## Conteúdo da spec por fatia

A spec canônica de cada fatia fica em `specify/<slice>/spec.md` e tem sempre as mesmas seções.

| Seção | Conteúdo | Origem |
| --- | --- | --- |
| Contexto e problema | Quem sofre, o quê e qual o impacto | `define/problem-statements.md` |
| Objetivo da fatia | O problema que esta fatia resolve | `prototype/slicing-plan.md` |
| Fluxos | Caminho principal e alternativos, em Mermaid | `define/process-map/` |
| Requisitos e critérios de aceite | Cada requisito com cenários dado / quando / então | Registro de comportamento e validação |
| Regras de negócio | Validações, cálculos e permissões | Mapa de processos e registro de comportamento |
| Estados e exceções | Cada estado de tela e o que acontece em cada exceção | Registro de comportamento |
| Modelo de dados de referência | Entidades, campos e tipos usados na interface | Tipos dos dados simulados |
| Textos de interface | Rótulos, mensagens e confirmações | Protótipo |
| Requisitos de experiência | Acessibilidade (WCAG 2.2 AA), mensagens de erro, desempenho percebido e princípios de experiência | `define/experience-principles.md` |
| Evidências da validação | O que o teste confirmou e o que mudou depois dele | `validate/<slice>/findings.md` |
| Perguntas em aberto | O que ainda depende de alguém responder | Passos 4 e 5 |
| Rastreabilidade | Requisito → problema → achado → fonte | Toda a cadeia do método |

O protótipo navegável acompanha a spec como referência visual e de comportamento. O modelo de dados é de referência, porque a modelagem real é decisão do time de dev.

## Saída por destino

A spec canônica é sempre a mesma. O que muda é o formato gerado para o destino escolhido no setup, por meio de adaptadores.

| Destino | Formato da saída |
| --- | --- |
| Time de dev sem método de SDD (projeto atual) | Spec em markdown com o protótipo navegável publicado |
| OpenSpec, Spec Kit ou BMAD | Arquivos no formato de entrada de cada ferramenta, gerados a partir da spec canônica |
| Lovable e outras ferramentas de vibe coding | Prompt estruturado, mais enxuto, com fluxos, telas, estados e textos |

No setup, o tamanho do projeto define quantas etapas rodam e o destino define o formato desta saída. Os adaptadores para cada ferramenta vêm depois que o método e o produto estiverem funcionando.

## Critério de saída

A fatia está especificada quando:

- todo requisito aponta o problema e o achado de validação que o justificam;
- todo estado e toda exceção do registro de comportamento têm critério de aceite;
- nenhuma pergunta bloqueante continua aberta;
- o time de dev leu a spec com o protótipo e deu o aceite.

## Fechamento das pendências da Etapa 3

A entrega do protótipo para a spec ficou resolvida acima, com o registro de comportamento. As outras duas pendências são estas.

### Simulação de dados

- **Camada de serviço:** as telas pedem dados a uma camada de serviço, nunca direto a um arquivo. No protótipo, essa camada responde com dados simulados.
- **Dados tipados:** os dados simulados são escritos em TypeScript com tipos explícitos. Esses tipos viram o modelo de dados de referência da spec.
- **Cenários com nome:** cada estado relevante é um cenário (`?scenario=vazio`, `erro`, `sem-permissao`). Ele pode ser forçado pela URL ou por um painel discreto, para o moderador levar o usuário direto a uma exceção durante o teste.
- **Estado persistente:** o que o usuário faz fica salvo no navegador. Ao navegar ou recarregar, o registro criado no teste continua lá.
- **Latência simulada:** um atraso curto nas respostas faz os estados de carregamento aparecerem.

### Stack base (proposta)

Vue 3, TypeScript, Vite, Vue Router e Pinia, com build estático. O Node só entra para gerar o build, e o resultado publica direto em Vercel ou Netlify, como pede a validação. A proposta parte do setup do projeto atual e só fecha depois da comparação com as especificações técnicas dele.

## Pendências desta etapa

1. **Stack base:** comparar a proposta com as especificações técnicas do projeto atual e fechar.
2. **Template da spec:** escrever o `spec.md` e o `behavior-record.md` modelo, com um exemplo preenchido a partir de uma fatia do projeto atual.
3. **Adaptadores:** definir o formato de cada destino (OpenSpec, Spec Kit, BMAD, Lovable) depois que o método estiver funcionando.
4. **Atualização da estrutura de pastas:** incluir `spec.md` e `behavior-record.md` dentro de `specify/<slice>/`.
