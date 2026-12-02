# Arquitetura

Caderno do gestor de manutenção de uma fábrica: registrar rápido no celular, acompanhar o que ficou aberto e organizar a equipe. Só o gestor tem login; técnicos e supervisores são dados ([project-context.md](project-context.md)).

## Peças

| Pacote | O que é | Tecnologia |
|---|---|---|
| `apps/api` | API HTTP e servidor MCP | NestJS, Prisma, PostgreSQL |
| `apps/web` | Front-end (SPA responsiva) | Vite, React, TanStack Query, Tailwind |
| `packages/shared` | Tipos, constantes de domínio e regras puras usadas pelos dois lados | TypeScript |

## Módulos e camadas da API

Cada pasta de `apps/api/src` é um módulo NestJS que representa um contexto do domínio, com quatro camadas ([ADR 0001](adr/0001-modulos-nest-como-contextos-com-camadas.md)):

| Camada | O que mora ali |
|---|---|
| `domain/` | Regras puras, sem framework nem banco, com `*.spec.ts` ao lado |
| `application/` | Casos de uso: orquestram domínio e repositórios |
| `http/` | Controllers (rotas públicas da API) |
| `infra/` | Repositórios Prisma e integrações externas |

Módulos: `identity`, `cadastro`, `registro`, `turno`, `rp`, `rp-publico`, `pos-preventiva`, `competencia`, `avaliacao`, `dashboard`, `documentacao`, `lembrete`, `aviso`, `mcp`. O `demo` é um script de carga, fora do `AppModule`. Apoio: `kernel` (erros de domínio, ordenação, conferência de exclusão), `ports` (portas entre módulos), `http`, `health`, `prisma`.

Módulos conversam por portas, não importando o repositório do outro: por exemplo, o turno grava problemas pela porta `PROBLEM_LOG` (`ports/problem-log.ts`), implementada pelo registro, e as conferências de cadastro passam por `CADASTRO_REFS`.

No web, a organização espelha os módulos: `apps/web/src/modules/<módulo>/{data,model,ui}`, com componentes reutilizáveis em `apps/web/src/design/ui`.

## Regras transversais

- **Erros de regra:** todo erro de domínio é `DomainError(code, statusCode, message)`; o filtro global devolve `{code, message}` com o status, e qualquer outro erro vira 500 (`kernel/domain-error.ts`, `http/domain-exception.filter.ts`).
- **Exclusão conferida antes:** `removalCheck` (`kernel/removal.ts`) roda as regras de exclusão sem excluir, para a tela avisar antes de tentar.
- **Reordenar:** a nova ordem de um cadastro precisa trazer cada item existente exatamente uma vez (`requireOrder`, `kernel/order.ts`).
- **Fuso único:** prazos, semanas e trimestres contam no fuso do gestor (`GESTOR_TIME_ZONE` em `packages/shared`).
- **Proteção global:** toda rota exige sessão, salvo as marcadas com `@Public()` ([Identidade](regras/identidade.md)).

## Fluxo

```mermaid
flowchart LR
  cel[Gestor no celular ou PC] --> web[Web na Vercel]
  web -->|/api, /mcp, OAuth| api[API NestJS]
  wpp[Equipe pelo link público] --> web
  ia[App de IA via MCP] --> api
  api --> db[(PostgreSQL)]
  api --> files[Volume de anexos]
  api -->|Web Push| push[Serviço de push do navegador]
```

## Hospedagem

- **Front:** Vercel, configurado em `vercel.json`. Ele publica `apps/web` e repassa `/api`, `/health`, as rotas do MCP (`/mcp`, `/authorize`, `/token`, `/register`, `/revoke`) e `/.well-known/*` para o domínio da API.
- **API:** container Docker na VPS. Hoje o deploy é feito pelo Coolify: o workflow `.github/workflows/deploy-api.yml` roda `pnpm test` e os tipos e então pede o deploy à API do Coolify, que só troca o container quando o `HEALTHCHECK` do `apps/api/Dockerfile` passa.
- **Banco:** PostgreSQL. As migrações rodam no boot da API (`prisma migrate deploy`) antes de ela escutar a porta.
- **Anexos:** volume local (`ATTACHMENT_DIR`), fora do dump do banco.

Ver [ADR 0006](adr/0006-front-na-vercel-e-api-na-vps.md). Os arquivos `docker-compose.vps.yml` (Caddy) e `deploy/vps/admin/caderno-admin` são do caminho anterior, com deploy por SSH.

## Variáveis de ambiente da API (só nomes)

`DATABASE_URL`, `SESSION_SECRET`, `COOKIE_SECURE`, `ATTACHMENT_DIR`, `PORT`, `PUBLIC_URL`, `MCP_TOKEN`, `GESTOR_PASSWORD`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` e, só na carga da demonstração, `DEMO_SEED`. A API recusa subir sem `DATABASE_URL` e `SESSION_SECRET` (`apps/api/src/env.ts`).

## Testes e checagens

`pnpm test` na raiz; tipos com os comandos do [AGENTS.md](../AGENTS.md).

## Pontos desatualizados no README da raiz

Achados da leitura do código, sem mudança feita no README:

- A seção de deploy automático descreve SSH com `caderno-admin` e os segredos `VPS_SSH_*`; o workflow atual usa o Coolify.
- O servidor MCP tem 37 ferramentas, incluindo `excluir_do_cadastro`; o README fala em 24 e diz que não há nenhuma de excluir.
- O RP tem 5 status (inclui "parado, aguardando qualificação"); o README cita 4.
- O README diz que cada RP gera um Problema; desde 2026-10-29 isso não acontece mais ([legacy-notes.md](legacy-notes.md)).
