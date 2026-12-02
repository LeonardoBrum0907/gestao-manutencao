# 0006. Front na Vercel e API em container na VPS (hoje pelo Coolify)

- **Status:** Aceita
- **Data:** 2026-10 a 2026-11 (registrada em 2026-12-02)

## Contexto

O front é estático e se beneficia de publicação automática e CDN. A API precisa de banco, volume de anexos, relógio de lembretes e processo sempre ligado. O caminho passou por fases: PC como servidor com túnel da Cloudflare, depois VPS com Caddy e deploy por SSH, e agora VPS com Coolify.

## Decisão

- **Front na Vercel:** `vercel.json` publica `apps/web` e repassa `/api`, `/health`, as rotas do MCP e `/.well-known/*` para o domínio da API. O navegador fala com uma origem só.
- **API em Docker na VPS, publicada pelo Coolify:** o workflow `deploy-api.yml` roda `pnpm test` e os tipos e só então pede o deploy à API do Coolify. O Coolify só troca o container quando o `HEALTHCHECK` passa e mantém a versão anterior no ar se o deploy falhar.
- A API fecha em menos de 1 s no SIGTERM (`enableShutdownHooks`), para trocar sem queda.

## Alternativas consideradas

- PC como servidor com túnel da Cloudflare (`docker-compose.servidor.yml`): o endereço muda quando o túnel reinicia e o `vercel.json` precisa acompanhar.
- VPS com Caddy e `caderno-admin` por SSH (`docker-compose.vps.yml`, `deploy/vps/admin`): funcionava, com rollback próprio, mas deixava HTTPS, rollback e operação por conta de scripts do projeto.

## Consequências

- Deploy da API automático a cada merge na `main` que mexa em `apps/api`, `packages/shared` ou no lockfile; o front publica sozinho.
- O rollback volta o código, não o banco: daí o [ADR 0004](0004-migracoes-so-acrescentam.md).
- O README ainda descreve o deploy por SSH e precisa ser atualizado.
- Os arquivos do caminho anterior seguem no repositório.

## Evidência no código

`vercel.json`, `.github/workflows/deploy-api.yml`, `apps/api/Dockerfile`, `apps/api/src/main.ts`, `docker-compose.vps.yml`, `docker-compose.coolify-demo.yml`.
