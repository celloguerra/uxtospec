# UX to Spec — Etapa 1: Descoberta

Escopo atual do método: UX para especificação de desenvolvimento de software. Caso de referência: projeto brownfield, trabalhando no sistema como um todo (não uma feature). Esta estrutura é um norte inicial e vai evoluir com o uso.

## 1. Triagem inicial

Perguntas no estilo questionário (inspirado no BMAD) que classificam o projeto em dois eixos:

- **Terreno:** greenfield ou brownfield.
- **Escopo:** sistema inteiro ou feature.

Brownfield com escopo de sistema inteiro é o caso mais completo e exige uma descoberta forte antes de qualquer spec.

## 2. Ponto de partida (briefing da descoberta)

Antes de analisar as fontes, definir:

- Por que o projeto existe e qual o objetivo de negócio.
- Quais perguntas a descoberta precisa responder.
- O que está fora do escopo.

Sem isso, a IA analisa tudo e não prioriza nada.

## 3. Inventário do sistema

- Lista de módulos, telas e fluxos principais.
- Perfis de usuário, cruzados com os módulos que cada um usa.

É o mapa onde todos os achados se encaixam.

## 4. Fontes da descoberta

Cada fonte é uma pasta no projeto, com um arquivo de instruções próprio para a automação.

1. **Código** — qual é a stack, onde está, do que é feito, tabelas e banco de dados. Como o código é o próprio repositório, a pasta guarda só as notas da análise técnica.
2. **Documentação e comunicação** — docs do repositório, ajuda, manuais, vídeos, documentos que descrevem o sistema.
3. **Conversas com usuários e stakeholders** — transcrições de reuniões em .md geradas por assistentes de IA; inclui entrevistas com stakeholders sobre objetivos de negócio.
4. **Suporte** — tickets, agrupados por tema, frequência e área do sistema, gerando um ranking de dores.
5. **Interface** — avaliação heurística (10 heurísticas de Nielsen) e percurso cognitivo nas telas existentes; idealmente observação de uso real, mesmo por gravação de tela.
6. **Dados de uso** — analytics, logs, funis, abandono, telas pouco usadas. Como obter esses dados será discutido depois.

## 5. Estrutura de pastas

- Pasta raiz do método (ex.: `.uxtospec`), com uma subpasta por fonte.
- Em cada fonte: **bruto** e **processado**.
- **Bruto:** qualquer formato (texto, PDF, .docx, planilhas, links). Fica só local, nunca sobe para o servidor (no gitignore).
- **Processado:** sempre markdown, gerado pelo agente. Pode subir e é o que caminha com as entregas do projeto.
- **Conversão:** PDF, .docx e planilhas são convertidos para markdown antes da análise. Links ficam num arquivo próprio de referências.
- **Instruções por pasta:** o que entra ali e como o agente deve tratar.

A estrutura de diretórios vai nascendo conforme o trabalho avança.

## 6. Regras do processado (o cérebro do método)

- **Anonimização:** nomes de clientes e usuários viram papéis (ex.: gestor financeiro, operador).
- **Rastreabilidade:** cada achado aponta a origem (arquivo bruto e trecho), permitindo rastrear uma decisão da spec até o ticket ou a fala que a justificou.

## 7. Síntese e triangulação

- Cruzamento das fontes: o código mostra o que o sistema faz, a documentação o que deveria fazer, as conversas o que as pessoas vivem, os tickets e dados o que de fato dói.
- **Mapa de divergências:** onde as fontes discordam.
- A IA sintetiza, mas o designer valida os achados (contexto e empatia; contraponto ao AI slop).

## 8. Relatório de descoberta (entregável)

Equivalente ao brief do BMAD. Contém:

- Consolidação das seis fontes.
- Dores priorizadas.
- Mapa de divergências.
- Artefatos que o designer já conhece: mapa de afinidade, jornada atual, personas ou jobs to be done — todos com rastreabilidade.
- **Lacunas e hipóteses:** o que ainda não se sabe, para a spec não tratar suposição como fato.

## 9. Critério de saída (portão para a próxima etapa)

- Cada fonte processada ou marcada como indisponível.
- Divergências registradas.
- Dores priorizadas.
- Lacunas e hipóteses explícitas.
- Relatório validado pelo designer.

# Etapa 2: Definição

Segunda etapa do Double Diamond: converge os achados da descoberta num problema bem formulado e na experiência desejada. Entrada: relatório de descoberta validado. Abordagem: primeiro detalhar o processo de UX tintim por tintim, depois lapidar e otimizar.

## 1. Declarações de problema

- Para cada dor priorizada, uma frase: quem sofre, o quê, em que contexto e qual o impacto.
- Em sistema inteiro, organizadas por módulo e perfil, usando o inventário.

## 2. Priorização

- Cruzar valor para o usuário, valor para o negócio e esforço técnico.
- A análise de código da descoberta indica o que é caro mexer.

## 3. Perguntas "como poderíamos"

- Cada problema prioritário vira uma pergunta aberta: ponte entre problema e solução, sem pular para a solução.

## 4. Princípios de experiência

- Poucas regras válidas para o sistema todo (ex.: "o operador nunca perde trabalho").
- Garantem coerência ao mexer em vários módulos.

## 5. Jornada futura

- Estado desejado, lado a lado com a jornada atual, mostrando o que muda em cada passo.

## 6. Métricas de sucesso

- Base no framework HEART (Google): satisfação, engajamento, adoção, retenção e sucesso na tarefa.
- Linha de base de hoje, quando os dados de uso permitirem.

## 7. Documento de definição (entregável)

Responde: qual problema resolver, em que ordem, e como será a experiência quando resolvido. Contém:

- Problemas priorizados, cada um ligado às evidências da descoberta.
- Perguntas "como poderíamos".
- Princípios de experiência.
- Jornada futura comparada com a atual.
- Métricas de sucesso com linha de base.
- Escopo acordado com stakeholders: o que entra, em que ordem, o que fica de fora.

Ainda não contém telas nem soluções: isso é a etapa seguinte (desenvolvimento de soluções e protótipos), antes da spec.

## 8. Critério de saída

- Alinhamento com os stakeholders sobre o que entra e em que ordem.
- Rastreabilidade de cada problema até as evidências.
