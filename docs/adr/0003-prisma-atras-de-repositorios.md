# 0003. Prisma atrás de repositórios

- **Status:** Aceita
- **Data:** 2026-09 (registrada em 2026-12-02)

## Contexto

O acesso ao banco é feito com Prisma, mas os casos de uso não deveriam depender da biblioteca nem ficar difíceis de testar.

## Decisão

Prisma no PostgreSQL, sempre atrás de repositórios finos em `apps/api/src/<módulo>/infra/*.repository.ts`, injetados pelo construtor. A regra geral do [AGENTS.md](../../AGENTS.md) é que toda biblioteca de terceiros fique atrás de uma interface fina do projeto.

## Consequências

- Os casos de uso testam com repositórios falsos.
- Leituras pesadas do painel ficam em leitores próprios (`dashboard/infra/*-read.prisma.ts`), separados dos repositórios de escrita.
- Mais um nível de código para cada consulta nova.

## Evidência no código

`apps/api/src/*/infra/*.repository.ts`, `apps/api/src/prisma/`, `apps/api/prisma/schema.prisma`.
