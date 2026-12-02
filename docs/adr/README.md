# Decisões de arquitetura (ADRs)

Um ADR (Architecture Decision Record) registra uma decisão importante: o contexto, o que foi decidido e o que isso custa. É curto, um arquivo por decisão, e não se reescreve: se a decisão mudar, cria-se um ADR novo que substitui o antigo e muda o status do antigo para "Substituída por ADR NNNN".

Os ADRs de 0001 a 0012 foram escritos em 2026-12-02, depois do fato, a partir do código, do [AGENTS.md](../../AGENTS.md), do README e das [notas do legado](../legacy-notes.md). Onde o motivo não está escrito, o texto diz isso.

| Nº | Decisão | Status |
|---|---|---|
| [0000](0000-modelo.md) | Modelo para novos ADRs | Modelo |
| [0001](0001-modulos-nest-como-contextos-com-camadas.md) | Módulos NestJS como contextos, com camadas domain, application, http e infra | Aceita |
| [0002](0002-regras-puras-no-dominio-e-pacote-shared.md) | Regras como funções puras testadas, com o pacote `shared` entre API e web | Aceita |
| [0003](0003-prisma-atras-de-repositorios.md) | Prisma atrás de repositórios | Aceita |
| [0004](0004-migracoes-so-acrescentam.md) | Migrações só acrescentam; remover leva dois PRs | Aceita |
| [0005](0005-conta-unica-do-gestor-com-cookie.md) | Conta única do gestor, com sessão em cookie e guard global | Aceita |
| [0006](0006-front-na-vercel-e-api-na-vps.md) | Front na Vercel e API em container na VPS (hoje pelo Coolify) | Aceita |
| [0007](0007-servidor-mcp-com-oauth.md) | Servidor MCP com OAuth para apps de IA | Aceita |
| [0008](0008-rp-publico-por-link-secreto.md) | Acesso público ao RP por link secreto, com limite global | Aceita |
| [0009](0009-web-push-e-lembretes-por-relogio-interno.md) | Web Push direto com VAPID e lembretes por relógio interno | Aceita |
| [0010](0010-estado-em-memoria-com-instancia-unica.md) | Estado em memória, pressupondo uma instância da API | Aceita |
| [0011](0011-documentacao-em-markdown-no-repositorio.md) | Documentação em Markdown no repositório, aberta no Obsidian | Proposta |
| [0012](0012-registro-e-rp-sem-chave-estrangeira-para-o-cadastro.md) | Registro e RP sem chave estrangeira para fábrica e linha | Aceita |

Novo ADR: copie o [modelo](0000-modelo.md), use o próximo número e acrescente a linha nesta tabela.
