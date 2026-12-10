# Etapa 2: Definição (`define/` e `cycles/<cycle>/`)

Primeiro diamante, lado convergente: transformar os achados num problema bem formulado e na experiência desejada.

- **Entrada:** relatório de descoberta validado.
- **Saída:** `cycles/<cycle>/definition.md`, o documento-espinha do ciclo, com o escopo acordado.
- **Ainda sem telas nem soluções.** Isso é a etapa seguinte.

Parte do trabalho acumula entre ciclos (problemas, princípios, mapa de processos, em `define/`). Outra parte é do ciclo (priorização, How Might We, jornada futura, métricas, documento-espinha, em `cycles/<cycle>/`).

## 1. Declarações de problema

`define/problem-statements.md`, registro global de `P-NN`.

- Para cada dor priorizada, uma frase: **quem sofre, o quê, em que contexto e qual o impacto**.
- Em sistema inteiro, organizadas por módulo e perfil, usando o inventário.
- Cada problema cita os achados (F) e divergências (D) que o justificam.

## 2. Priorização

`cycles/<cycle>/prioritization.md`. É por ciclo, porque define o escopo da demanda.

- Cruzar **valor para o usuário**, **valor para o negócio** e **esforço técnico**.
- As notas da fonte `code/` indicam o que é caro mexer.

## 3. How Might We

`cycles/<cycle>/how-might-we.md`, `HMW-NN`.

- Cada problema prioritário vira uma pergunta aberta ("Como poderíamos…"): a ponte entre problema e solução, sem pular para a solução.

## 4. Princípios de experiência

`define/experience-principles.md`, `XP-NN`.

- Poucas regras válidas para o sistema todo (ex.: "o operador nunca perde trabalho").
- Garantem coerência ao mexer em vários módulos. Uma exceção a um princípio exige decisão registrada.
- Não confundir com os princípios do método (a constituição): estes dizem como a experiência do produto deve ser.

## 5. Jornada futura

`cycles/<cycle>/future-journey.md`.

- O estado desejado, lado a lado com a jornada atual (`discover/artifacts/current-journey.md`), mostrando o que muda em cada passo.

## 6. Métricas de sucesso

`cycles/<cycle>/metrics.md`, `M-NN`.

- Modelo HEART (Google): Happiness, Engagement, Adoption, Retention, Task success.
- Linha de base de hoje, quando os dados de uso permitirem.

## 7. Mapa de processos

`define/process-map/`, um arquivo por processo, `FL-NN`. Fecha a etapa.

- Fluxos de ponta a ponta em Mermaid, com regras de negócio, estados e exceções.
- Liga a jornada futura ao protótipo. Sem ele não dá para fatiar a prototipação por processo.
- **Fluxo antes de tela:** nenhum protótipo começa antes do fluxo da fatia estar no mapa.

## 8. Documento de definição (entregável)

`cycles/<cycle>/definition.md`. A porta de entrada única do ciclo, para o agente e para o stakeholder. Responde qual problema resolver, em que ordem, e como será a experiência quando resolvido. Resume e liga:

- problemas priorizados, cada um ligado às evidências da descoberta;
- How Might We;
- princípios de experiência;
- jornada futura comparada com a atual;
- mapa de processos;
- métricas de sucesso com linha de base;
- **escopo acordado com os stakeholders:** o que entra, em que ordem, o que fica de fora.

O escopo acordado também é registrado como decisão em `decisions/` (formato MADR): quem aprovou (por papel), quando, quais opções foram descartadas e o que ficou fora.

## 9. Critério de saída

- Alinhamento com os stakeholders sobre o que entra e em que ordem, registrado como decisão.
- Rastreabilidade de cada problema até as evidências.
- Fluxos das partes priorizadas no mapa de processos.
