# Etapa 3: Prototipação (`prototype/` e `cycles/<cycle>/`)

Segundo diamante, lado divergente: transformar a Definição em protótipos totalmente funcionais, que servem de especificação testável antes do desenvolvimento.

- **Entrada:** `cycles/<cycle>/definition.md` e o mapa de processos.
- **Saída:** o protótipo de cada fatia, publicado num link que o usuário abre e usa.

## Princípios dos protótipos

- **Totalmente funcionais:** guardam estados, tratam exceções e chegam aos microdetalhes da interação.
- **Escopo escolhível:** sistema todo, módulos, processos, telas ou partes de um processo.
- **Fidelidade de comportamento, não de stack.** O protótipo respeita os dados, as permissões, os estados e as regras levantadas no código e no mapa de processos, mas não precisa usar a tecnologia do time de desenvolvimento: a ponte é a spec. Precisa ser leve e rodar com o mínimo de ambiente (Node).
- **O protótipo é a referência de verdade.** O Figma é opcional. Se existir, entra como evidência, mas não vem antes do protótipo nem é obrigatório.

## 1. Plano de fatiamento

Prototipar tudo de uma vez custa caro e tira o foco. A etapa abre com o plano.

- `cycles/<cycle>/slicing-plan.md`: a unidade de corte (etapa, módulo, processo ou tela), a ordem de ataque (primeiro o que tem mais dor ou mais risco), as dependências entre fatias e o status de cada uma.
- `cycles/<cycle>/slices/<slice>.md`, uma por fatia: objetivo (o problema que a fatia resolve), critério de pronto, fluxos (FL) cobertos, capacidades da spec que ela toca e os achados que a justificam (herdados da Definição, para manter a rastreabilidade).
- O fatiamento é uma decisão registrada em `decisions/`.

O ciclo de cada fatia: **protótipo → teste com usuário → ajuste → entrega para a spec.**

## 2. Base visual

No início da etapa, decidir a base visual e registrar como decisão:

- usar o design system padrão do UXtoSpec;
- usar um design system ou biblioteca de componentes que já existe;
- emular a interface atual a partir de evidências (prints, código, componentes e Figma, se houver);
- refazer o design.

### Design system padrão do UXtoSpec

- O método vem com um design system próprio, para começar a prototipar na hora.
- **Baixa fidelidade** é o protótipo feito com o design system padrão. O foco é o comportamento, não o visual.
- Visual neutro, quase de wireframe, para não ser confundido com o design final.
- Tokens e bibliotecas trocáveis: ir para a alta fidelidade é trocar a pele, sem refazer a lógica.

TODO(decisão): conteúdo do design system padrão. Primeiro a estrutura técnica, depois o design system.

## 3. O app de protótipo

Um app só, em `prototype/app/`, que evolui entre ciclos:

- uma pasta por fatia em `src/slices/<slice>/` e uma rota por fatia (`/<slice>/…`);
- design system compartilhado em `src/design-system/`;
- o isolamento entre fatias vem da URL de preview do commit testado (etapa 4), que fica congelada mesmo que o app evolua.

### Simulação de dados

- **Camada de serviço:** as telas pedem dados a uma camada de serviço, nunca direto a um arquivo. No protótipo, essa camada responde com dados simulados, com a mesma assinatura que um serviço real teria.
- **Dados tipados:** os dados simulados são escritos em TypeScript com tipos explícitos. Esses tipos viram o modelo de dados de referência da spec.
- **Cenários com nome:** `?scenario=default|empty|loading|error|no-permission`, mais os específicos de cada tela. Em inglês, porque são contrato; o texto que o participante lê fica no idioma do projeto.
- **Estado persistente:** o que o usuário faz fica salvo no navegador. Ao navegar ou recarregar, o registro criado no teste continua lá.
- **Sessão de teste:** os dados iniciais ficam em `src/slices/<slice>/seed.ts`. O armazenamento tem um namespace por sessão (`uxtospec:<slice>:<round>:<participant>`), aberto com `?session=U-04`. Cada participante começa do seed.
- **Painel do moderador:** escondido do participante (aberto por atalho de teclado), troca o cenário sem editar a URL na frente da pessoa e tem "Zerar dados", que volta ao seed. `?reset=1` faz o mesmo pela URL.
- **Latência simulada:** um atraso curto nas respostas faz os estados de carregamento aparecerem.

### Publicação

- Build estático. O Node só entra para gerar o build.
- Publicação em Vercel ou Netlify, com preview por commit.
- O template sai com o fallback de SPA: `vercel.json` (rewrite de `/(.*)` para `/index.html`) e `public/_redirects` (`/* /index.html 200`). Para hospedagens sem regra de rewrite, o plano B é o modo hash do roteador.

### Stack base

TODO(decisão): fechar a stack base.

**Proposta:** Vue 3, TypeScript, Vite, Vue Router e Pinia, com build estático.

**Comparação com o protótipo do projeto de referência** (aplicação real do método, brownfield):

| Tema | Proposta | Projeto de referência |
| --- | --- | --- |
| Núcleo | Vue 3, TypeScript, Vite, Vue Router, Pinia | O mesmo núcleo, nas versões atuais |
| Estilo e componentes | A definir com o design system padrão | Framework utilitário de CSS, biblioteca headless de componentes e biblioteca de ícones |
| Formulários | A definir | Validação de formulário por schema |
| Dados simulados | Camada de serviço, persistência por sessão | Camada de serviço com dados em memória (perdidos ao recarregar), latência e erro simulados |
| Estados forçados | `?scenario=` em inglês | Parâmetro na URL, com valores no idioma do projeto |
| Revisão visual | A definir | Captura automática de telas em três larguras |
| Roteamento | A definir (history ou hash) | History mode, sem fallback de SPA configurado |

Candidatos a "trocáveis", e não à base: a biblioteca de estilo e de componentes, a de formulários e a captura de telas.

## 4. Critério de saída (por fatia)

- O critério de pronto da fatia foi atingido.
- Cada estado e cada exceção do mapa de processos da fatia tem um cenário com nome.
- O protótipo está publicado e o commit está marcado para a rodada de validação.
