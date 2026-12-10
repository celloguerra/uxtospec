# UX to Spec — Etapa 3: Prototipação

## Visão geral

A terceira etapa do método transforma as diretrizes da Definição em protótipos totalmente funcionais. Esses protótipos guardam estados e exceções, cobrem os microdetalhes da experiência e servem de especificação que dá pra testar antes do Spec-Driven Development.

## Ajuste na etapa anterior: mapa de processos na Definição

O mapa de processos fecha a etapa de Definição. Ele descreve os fluxos de ponta a ponta, com regras de negócio, estados e exceções, e liga a jornada futura ao protótipo. Sem ele não dá pra fatiar a prototipação por processo.

## Princípios dos protótipos

- **Totalmente funcionais:** guardam estados, tratam exceções e chegam aos microdetalhes da interação.
- **Escopo escolhível:** podem cobrir o sistema todo, módulos, processos, telas ou partes de um processo.
- **Independentes da stack do time:** não precisam usar a tecnologia da equipe de desenvolvimento, porque a ponte é o spec. Precisam ser leves e rodar com o mínimo de ambiente (Node). Referência do projeto atual: Vue com TypeScript.
- **O protótipo é a referência de verdade:** o Figma é opcional. Se ele existir, entra como evidência, mas não vem antes do protótipo nem é obrigatório.

## Entrada da etapa: plano de fatiamento

Prototipar tudo de uma vez custa caro e tira o foco. Por isso a etapa abre com um plano de fatiamento.

1. **Recepção das diretrizes:** ler as declarações de problema, a priorização, a jornada futura e o mapa de processos, e escolher a unidade de corte (etapa, módulo, processo ou tela). Cada fatia ganha um objetivo e um critério de pronto.
2. **Roteiro das fatias:** definir a ordem de ataque, começando pelo que tem mais dor ou mais risco. Cada fatia herda os achados da descoberta que a justificam, para manter a rastreabilidade.
3. **Ciclo por fatia:** protótipo, teste com usuário, ajuste, e entrega como insumo para o spec.

## Levantamento visual

No início da etapa, decidir a base visual:

- refazer o design;
- usar um design system ou uma biblioteca de componentes que já existe;
- emular a interface atual a partir de evidências (prints, código, componentes e Figma, se houver).

## Design system padrão do UX to Spec

- O método já vem com um design system próprio, para a pessoa começar a prototipar na hora.
- Tokens e bibliotecas podem ser trocados.
- **Baixa fidelidade** é o protótipo feito com o design system padrão do UX to Spec. O foco ali é o comportamento, não o visual.
- Pontos de atenção: visual neutro, quase de wireframe, para não ser confundido com o design final; troca de tokens simples, para que ir para a alta fidelidade seja só trocar a pele, sem refazer a lógica.
- O conteúdo do design system padrão vai ser definido depois da estrutura técnica.

## Etapa 4: Validação com usuários

A validação com usuários é a parte mais importante do método. O usuário usa o protótipo de verdade, e a resposta dele decide se a fatia segue ou volta.

1. **Publicação:** o protótipo de cada fatia é publicado online, com um link que o usuário abre e usa. Uma opção é gerar uma versão estática e hospedar em serviços como Vercel ou Netlify.
2. **Sessão acompanhada:** entrevista com um moderador acompanhando o usuário enquanto ele usa o protótipo, com tarefas baseadas nos processos da fatia. A sessão pode ser gravada (tela e voz), e um questionário fecha a entrevista.
3. **Processamento:** gravação e transcrição seguem a lógica da descoberta. O bruto fica local, o processado é anonimizado e cada achado aponta sua origem.
4. **Decisão:** depois da entrevista, a avaliação começa simples: o que funcionou, o que não funcionou e se a fatia resolveu o problema definido para ela. Se não resolveu, volta para o protótipo e o ciclo recomeça. Se resolveu, segue.

O fatiamento só define qual problema cada fatia resolve. Critérios de aprovação mais formais podem vir com o amadurecimento do método.

### Base mínima de usabilidade

A validação segue o teste de usabilidade moderado (Nielsen Norman Group, ISO 9241-11), com três elementos leves:

- **Perguntas de pesquisa:** derivadas do problema da fatia, por exemplo: "o usuário conclui este processo sem ajuda?".
- **Pensar em voz alta:** o usuário narra o que pensa enquanto usa o protótipo, e o moderador fica neutro, sem conduzir.
- **Severidade dos problemas:** cada problema recebe uma nota de gravidade, de cosmético a catastrófico.

Regra de decisão: se sobrar algum problema grave ou catastrófico, a fatia volta para o protótipo.

Outras práticas, como recrutamento por perfil (cerca de cinco participantes por perfil), métricas por tarefa (sucesso, erros, tempo, SEQ), SUS e teste piloto, podem entrar conforme o método amadurecer.

## Pendências para fechar a etapa

1. **Stack base mínima:** definir a tecnologia padrão dos protótipos, partindo do setup em Vue com TypeScript. As especificações técnicas do projeto atual ainda vão ser enviadas.
2. **Simulação de dados:** definir como o protótipo simula dados, com um mock local que guarde estados e permita forçar exceções.
3. **Entrega para o spec:** definir o que cada protótipo entrega para o Spec-Driven Development, como um registro de fluxos, estados e regras ligado aos achados de origem.
