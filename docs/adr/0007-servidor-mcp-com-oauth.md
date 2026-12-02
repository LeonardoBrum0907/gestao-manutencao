# 0007. Servidor MCP com OAuth para apps de IA

- **Status:** Aceita
- **Data:** 2026-10-11 (migração `mcp_oauth`, registrada em 2026-12-02)

## Contexto

O gestor quer consultar e lançar dados conversando com um app de IA (Claude no navegador, no celular ou no Claude Code), sem passar pela tela.

## Decisão

A API responde em `/mcp` como servidor MCP. As ferramentas chamam os mesmos casos de uso das telas, então valem as mesmas regras. O acesso é por OAuth com registro dinâmico de cliente e login com a senha do gestor, ou por uma chave fixa opcional (`MCP_TOKEN`).

## Consequências

- Qualquer cliente MCP conecta sem configuração especial.
- A IA tem limites a mais que a tela: só exclui fábrica, máquina, modelo e subconjunto, e recusa quando há algo ligado ([MCP](../regras/mcp.md)).
- O login recusa a senha padrão e trava por 15 minutos depois de 5 erros.
- Códigos de autorização ficam em memória ([ADR 0010](0010-estado-em-memoria-com-instancia-unica.md)).

## Evidência no código

`apps/api/src/mcp/`, rotas do MCP em `vercel.json`, seção "IA (servidor MCP)" do README.
