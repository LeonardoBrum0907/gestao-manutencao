# Servidor MCP para IA (`mcp`)

Servidor MCP em `/mcp` para apps de IA lerem e lançarem dados com as mesmas regras das telas, protegido por OAuth.

## Onde fica

- `apps/api/src/mcp/application/{mcp-tools,mcp-cadastro-tools,mcp-matrix-tools,mcp-doc-tools,mcp-oauth.provider,mcp-use-cases,mcp-instructions,mcp-tool-kit}.ts`
- `apps/api/src/mcp/domain/{authorization-codes,login-attempts,cadastro-removal,matrix-merge,merge,due}.ts`
- `apps/api/src/mcp/http/mount-mcp.ts`, `login-page.ts`

## Regras

### Ferramentas
- 37 ferramentas, que chamam os mesmos casos de uso das telas (`mcp-use-cases.ts`). Cada gravação sai no log com o nome da ferramenta e o cliente.
- As instruções que o servidor manda para a IA ficam em `mcp-instructions.ts`.

### Autenticação
- OAuth com registro dinâmico de cliente; PKCE *(inferido do `codeChallenge` em `authorization-codes.ts`)*.
- Código de autorização: 5 minutos, uso único, só para o cliente que pediu; em memória, até 200 pendentes.
- Acesso de 1 h, renovação de 30 dias; tokens guardados por hash (`McpToken`).
- O login recusa a senha padrão do gestor mesmo quando ela confere.
- 5 senhas erradas travam o login por 15 minutos; a trava é global, porque só existe uma conta (`LoginAttempts`).
- `MCP_TOKEN`, opcional, com 32 caracteres ou mais, é aceito como chave fixa; comparação em tempo constante.
- A página de login usa CSP restritiva e `frame-ancestors 'none'`.

### Exclusão pela IA
- `excluir_do_cadastro` só exclui fábrica, máquina, modelo e subconjunto.
- Recusa (409) quando há registros, RPs ou fichas técnicas ligados, mesmo quando a tela deixaria; a mensagem manda o gestor excluir pela tela (`assertNothingLinked`). O modo "conferir" mostra o que iria junto sem excluir.

### Edição parcial
- O que não vem fica como está; o que vem como `null` limpa (`merge.ts`).
- Prazo com dia sozinho vale o dia; com horário, vale a hora (`due.ts`).
- Na nota da matriz, mantém o esperado da linha e marca o equipamento novo do técnico quando ele ganha nota (`matrix-merge.ts`).
- Habilidade repetida (sem diferenciar acento e caixa, na mesma categoria) é pulada; sem categoria, vai para mecânico.

## Relacionados

- [ADR 0007: servidor MCP com OAuth](../adr/0007-servidor-mcp-com-oauth.md)
- [Identidade](identidade.md)
- [Cadastro](cadastro.md)
