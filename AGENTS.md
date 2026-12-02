# Regras para agentes

Monorepo pnpm em TypeScript: `apps/api` (NestJS + Prisma), `apps/web` (Vite + React) e `packages/shared`.

Três partes. **Versionamento** diz como escrever commits, branches e PRs. **Código novo** vale para tudo que você escreve ou altera. **Código existente** diz como mexer no que já está aqui, que é anterior a estas regras.

Base: "Clean Code para agentes de IA" de Fabio Akita (akitaonrails.com/2026/04/20/clean-code-para-agentes-de-ia), adaptado para TypeScript, mais a regra do escoteiro (Uncle Bob) e testes de caracterização e seams (Michael Feathers).

## Comandos

- Testes: `pnpm test` na raiz. Builda `packages/shared` e roda os `*.spec.ts` do shared, da API e do web com `tsx --test`. No web só as regras puras em `model/` têm teste (os `*.spec.ts` ficam fora do `tsconfig` do web).
- Tipos da API: `pnpm --filter @manutencao/api exec tsc -p tsconfig.json --noEmit`
- Tipos do web: `pnpm --filter @manutencao/web exec tsc -p tsconfig.json --noEmit`
- Build de tudo: `pnpm build`

# Versionamento

Commits, branches, títulos e descrições de PR são em inglês. O código, os comentários e a documentação do repositório continuam em português. Commits anteriores a 2026-10-16 ficam como estão no histórico.

## Commits: Conventional Commits

- Formato: `<tipo>(<escopo>): <descrição>` (https://www.conventionalcommits.org).
- Tipos: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `style`, `revert`.
- Escopos: `api`, `web`, `shared`, `db` (schema e migrações do Prisma), `deploy` (`deploy/`, arquivos do compose, `vercel.json`), `scripts`, `deps`. Sem escopo quando a mudança pega o repositório todo.
- Descrição em inglês, no imperativo, minúscula, sem ponto final, até 72 caracteres. Ex.: `fix(web): keep reminder time when moving a task to today`.
- Corpo (opcional), em inglês: o PORQUÊ, quebrado em 72 colunas. Cite o PR ou issue (`Refs #96`).
- Mudança que quebra quem chama: `!` depois do escopo (`feat(api)!: rename shift routes`) e rodapé `BREAKING CHANGE:` dizendo o que muda para quem chama.
- Uma mudança lógica por commit. Refatoração e mudança de comportamento nunca no mesmo commit (ver **Código existente**).

## Branches

- Formato: `<tipo>/<descricao-curta>` em inglês, com os mesmos tipos dos commits. Ex.: `fix/machines-status-filter`.
- Quando a ferramenta exige prefixo (as sessões do Claude usam `claude/`), mantenha o prefixo e ponha o tipo logo depois: `claude/fix-machines-status-filter`.
- Apague a branch depois que o PR for mesclado ou fechado.
- `main` é a única branch permanente. Nunca faça force-push nela.

## Pull requests

- Título no mesmo formato do commit, em inglês.
- Descrição em inglês: o que muda para quem usa, por quê, e como foi conferido (`pnpm test`, checagem de tipos, prints).

# Código novo

## Estilo

- Funções: de 4 a 20 linhas. Passou disso, divida.
- Arquivos: abaixo de 500 linhas. Divida por responsabilidade.
- Uma coisa por função, uma responsabilidade por módulo (SRP).
- Nomes específicos e únicos. Evite `data`, `handler`, `Manager`. Prefira nomes que deem menos de 5 resultados num grep no repositório.
- Tipos explícitos. `strict: true` já está ligado nos três `tsconfig.json`. Sem `any`, sem export sem tipo.
- Sem duplicação. Lógica repetida vira função ou módulo compartilhado (o que API e web usam juntos vai para `packages/shared`).
- Retorno antecipado em vez de `if` aninhado. No máximo 2 níveis de indentação.
- Mensagens de erro trazem o valor recebido e o formato esperado.

## Comentários

- Mantenha os seus comentários ao refatorar: eles guardam intenção e origem.
- Escreva o PORQUÊ, não o QUÊ. Nada de `// incrementa o contador` em cima de `i++`.
- TSDoc nas funções exportadas: a intenção e um exemplo de uso.
- Cite o número do PR ou o SHA do commit quando uma linha existe por causa de um bug específico ou de uma limitação externa.

## Testes

- Rodam com um comando só: `pnpm test`.
- Toda função nova ganha teste. Correção de bug ganha teste de regressão.
- I/O externo (API, banco, sistema de arquivos) é substituído por classes falsas com nome (`FakeRecordRepository`), não por stubs inline.
- Testes F.I.R.S.T.: rápidos, independentes, repetíveis, autoverificáveis e escritos junto com o código.

## Dependências

- Injete dependências pelo construtor ou por parâmetro, não por variável global ou import direto.
- Bibliotecas de terceiros ficam atrás de uma interface fina deste projeto (como os repositórios em `apps/api/src/*/infra` fazem com o Prisma).

## Estrutura

- Siga a convenção do framework: módulos NestJS na API, componentes e hooks React no web.
- Prefira módulos pequenos e focados a arquivos-deus.
- Caminhos previsíveis, seguindo o que já existe:
  - API: `apps/api/src/<módulo>/{domain,application,http,infra}`, com o `<módulo>.module.ts` na raiz do módulo.
  - Web: `apps/web/src/modules/<módulo>/{data,model,ui}`; componentes reutilizáveis em `apps/web/src/design/ui`.
  - Testes ficam ao lado do arquivo testado, com o mesmo nome e `.spec.ts`.

## Formatação

- O repositório não tem prettier nem eslint. Siga o estilo do arquivo que estiver editando e não discuta estilo além disso.

## Logs

- JSON estruturado quando o log for para depuração ou observabilidade.
- Texto simples só para saída de linha de comando voltada a pessoas (`scripts/`, `apps/api/scripts/`).

# Código existente

## Regra de ouro

- Este código é anterior a estas regras. Não conserte tudo de uma vez.
- Deixe cada arquivo que você tocar um pouco mais limpo do que encontrou.
- Refatore só o código ligado à tarefa atual. Nada de reescrever de passagem.
- **Nunca** misture refatoração e mudança de comportamento no mesmo commit.

## Rede de segurança primeiro

- Antes de mudar código antigo, escreva testes de caracterização que travem o comportamento atual, mesmo que ele pareça errado.
- Se o código não dá para testar, crie primeiro um seam: extraia uma função ou injete a dependência. Depois teste, depois refatore.
- Os testes passam **antes e depois** de cada passo: `pnpm test`.
- Achou um bug? Registre com um teste que falha. Não corrija em silêncio no meio de uma refatoração.

## Passos pequenos

- Uma refatoração por commit: renomear, extrair, mover ou remover duplicação.
- Diffs pequenos o bastante para revisar em poucos minutos.
- Prefira refatorações mecânicas, feitas com ferramenta (renomear símbolo, extrair função), a reescrever à mão.
- Pare e pergunte antes de mexer em:
  - autenticação e sessão (`apps/api/src/identity`);
  - migrações e schema do banco (`apps/api/prisma`);
  - rotas públicas da API (os controllers em `apps/api/src/*/http`) e o roteamento do `vercel.json`.

## Migrações só acrescentam

- Migração nova só cria tabela, coluna opcional (ou com default) ou índice. O rollback automático do deploy volta o código, mas não o banco: a versão anterior precisa rodar no banco novo.
- Remover ou renomear coluna ou tabela vira dois PRs: primeiro o código para de usar, depois (em outro deploy) a migração remove.

## Subir a régua no código novo

- Código novo e alterado segue todas as regras de **Código novo** acima.
- Código novo: sem `any`. `any` existente: troque quando tocar nele.
- Lógica nova vai em módulos novos e pequenos, chamados pelo código antigo (strangler pattern). Não engorde arquivos-deus.
- Rode a checagem de tipos (comandos acima) no pacote que mudou. **Nunca** acrescente erros ou avisos.

## Preservar conhecimento

- Mantenha os comentários existentes. Podem explicar um comportamento estranho do código antigo.
- Quando descobrir por que um código esquisito existe, escreva um comentário com o PORQUÊ.
- Registre refatorações em andamento e armadilhas conhecidas em `docs/legacy-notes.md` (crie o arquivo na primeira anotação).

# Documentação

A documentação do sistema fica em `docs/` (índice em `docs/README.md`), aberta como cofre do Obsidian. As convenções estão em `docs/obsidian.md`.

## Código e documentação no mesmo PR

- Mudou o comportamento de um módulo (uma regra de negócio, um limite, um status, o que uma rota aceita ou devolve, o que uma ferramenta do MCP faz)? Atualize no mesmo commit ou PR o arquivo do módulo em `docs/regras/`. Vale também para mudança feita por agente sem pedido explícito de documentar.
- Regra nova: acrescente. Regra que mudou: corrija o texto antigo, sem deixar as duas versões. Regra que saiu: apague.
- Cite o arquivo e, quando der, a função onde a regra mora. Marque como *(inferido)* o que foi deduzido e não está escrito no código ou nos testes.
- Módulo novo em `apps/api/src` ganha arquivo novo em `docs/regras/` e uma linha no índice `docs/README.md`.
- Decisão de arquitetura nova (stack, hospedagem, modelo de dados, integração, remoção de funcionalidade) ganha um ADR em `docs/adr/` a partir de `docs/adr/0000-modelo.md`, com o próximo número e uma linha em `docs/adr/README.md`. ADR aceito não se reescreve: um ADR novo substitui o antigo.
- Refatoração, estilo ou teste sem mudança de comportamento não precisa mexer na documentação. Armadilhas e refatorações em andamento continuam em `docs/legacy-notes.md`.

## Como escrever

- Português, frases curtas, sem travessão (use vírgula, parênteses ou dois-pontos).
- Links Markdown comuns com caminho relativo (`[Cadastro](regras/cadastro.md)`), nunca `[[wikilinks]]`. Caminhos de código entre crases, não como link.
- Nada de segredos, valores de variáveis de ambiente ou dados reais da fábrica e da equipe. Variáveis só pelo nome.
