# 0011. Documentação em Markdown no repositório, aberta no Obsidian

- **Status:** Proposta
- **Data:** 2026-12-02

## Contexto

Os documentos em `docs/` guiaram a v1, mas as regras de negócio atuais estavam só no código e nos testes, e o README já divergia do código em alguns pontos (deploy, MCP, status do RP). Quem chega, pessoa ou agente de IA, precisa ler muito código para saber o que não pode quebrar.

## Decisão

Documentar dentro do repositório, em `docs/`, em Markdown: um arquivo de regras por módulo em `docs/regras/`, ADRs curtos em `docs/adr/` e um índice em `docs/README.md`. Links Markdown comuns, não wikilinks, para funcionar no GitHub, no Obsidian e para agentes. A pasta `docs/` abre como cofre do Obsidian. O [AGENTS.md](../../AGENTS.md) manda atualizar a documentação no mesmo pull request quando o comportamento muda.

## Alternativas consideradas

- Wiki do GitHub ou Notion: separa a documentação do código e do pull request que muda a regra.
- Wikilinks do Obsidian: quebram no GitHub e para quem lê o arquivo cru.

## Consequências

- A documentação passa a ser revisada junto com o código.
- Cada mudança de regra custa um pouco mais de trabalho no pull request.
- É um experimento: se funcionar aqui, a ideia é levar a mesma prática para o trabalho.

## Evidência no código

`docs/README.md`, `docs/obsidian.md`, seção "Documentação" do `AGENTS.md`.
