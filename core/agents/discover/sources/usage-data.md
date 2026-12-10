# Fonte: usage-data (F-USE)

Analytics, logs, funis, abandono, telas pouco usadas.

TODO(decisão): como coletar os dados de uso. Por enquanto, processe o que a pessoa importar.

> Arquivo do método: é substituído quando o UXtoSpec é atualizado. O que é específico do projeto vai no `INSTRUCTIONS.md` da pasta da fonte.

## O que extrair

- Um achado por fato quantitativo: a métrica, o valor, o período, o recorte (perfil, módulo, tela) e de onde veio (ferramenta, consulta).
- Funis: em que passo as pessoas abandonam, e quantas.
- O que **não é usado** também é achado.

## Cuidados

- Nada de identificador de usuário, e-mail ou IP no processado: só agregados.
- Número sem contexto engana. Registre o período e o tamanho da amostra.
- Esses números são a linha de base das métricas HEART da Definição: guarde o valor exato.
