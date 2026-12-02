# 0001. Módulos NestJS como contextos, com camadas domain, application, http e infra

- **Status:** Aceita
- **Data:** 2026-09 (início do projeto, registrada em 2026-12-02)

## Contexto

O sistema cobre áreas bem diferentes (cadastro da fábrica, registros do dia, RP, matriz de competências, avaliação), e cada uma cresce no seu ritmo. Arquivos-deus e regras espalhadas em controllers tornam qualquer mudança arriscada.

## Decisão

Cada área é um módulo NestJS em `apps/api/src/<módulo>`, tratado como contexto do domínio, com quatro camadas: `domain` (regras puras), `application` (casos de uso), `http` (controllers) e `infra` (Prisma e integrações). Módulos conversam por portas em `apps/api/src/ports` (por exemplo `PROBLEM_LOG`, `CADASTRO_REFS`), não pelo repositório do outro. No web, o mesmo recorte: `apps/web/src/modules/<módulo>/{data,model,ui}`.

## Alternativas consideradas

- Fastify mais magro: citado em [project-context.md](../project-context.md) como alternativa; o NestJS ficou pela organização em módulos e pela injeção de dependência.

## Consequências

- Caminhos previsíveis: dá para achar a regra pelo nome do módulo.
- Mais arquivos por funcionalidade, e cada fronteira nova precisa de uma porta.
- As rotas públicas ficam concentradas nos controllers, o que facilita a regra do [AGENTS.md](../../AGENTS.md) de perguntar antes de mexer nelas.

## Evidência no código

`apps/api/src/app.module.ts`, a árvore de `apps/api/src`, `apps/api/src/ports/`, seção "Estrutura" do `AGENTS.md`.
