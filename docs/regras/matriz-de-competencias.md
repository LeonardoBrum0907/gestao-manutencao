# Matriz de competências (`competencia`)

Habilidades por modelo de equipamento e subconjunto, com nota de 0 a 4 por técnico, e a visão da cobertura da equipe.

## Onde fica

- `apps/api/src/competencia/domain/{catalog,matrix,team,team-layout}.ts` (com specs)
- `apps/api/src/competencia/application/{matrix-catalog,member-matrix,team-matrix,matrix-settings,parse-matrix}.ts`

## Regras

### Catálogo
- O modelo de equipamento do cadastro é o mesmo `MatrixEquipment` da matriz. Nome único; trocar só a maiúscula do próprio nome é permitido.
- Equipamento só se exclui sem habilidade, técnico marcado, subconjunto, máquina nem documentação; a alternativa é arquivar (`assertEquipmentCanBeRemoved`).
- Habilidade só se exclui se nunca foi avaliada (`assertSkillCanBeRemoved`).
- Níveis: `basic`, `intermediate`, `advanced`. Categoria: `mechanical` ou `electrical`.

### Configurações
- Mínimo de qualificados de 0 a 99; corte de aderência para qualificar de 1 a 100 (padrão 80%); meta de desempenho igual a uma das notas da escala.

### Notas
- Só técnico tem matriz (`assertMatrixEditable`, 409).
- O técnico só recebe nota em habilidade da categoria da sua função; função com categoria nula vê as duas (`assertSkillInCategory`).
- Habilidade ou equipamento arquivado não recebe nota nova; o arquivado já marcado continua marcado (`requireSkill`).
- Nota de 0 a 4, e 0 quer dizer "não apto", não vazio. Esperado de 1 a 4. Nota e "não se aplica" juntos são recusados; entrada vazia apaga a linha (`normalizeEntry`).
- Esperado: primeiro o da linha, depois o do grau do técnico, depois o padrão do nível (`expectedFor`).

### Aderência e equipe
- Aderência = (acima do esperado + igual ao esperado) / aplicáveis; "não se aplica" sai da conta (`summarize`).
- Só contam os equipamentos marcados para o técnico e as habilidades ativas (`buildMatrix`).
- Na equipe, qualificado é quem atinge o corte de aderência, contado por turno. Cobertura: `none`, `short`, `single` ou `ok` (`coverageStatus`, `buildTeamMatrix`).

## Relacionados

- [Cadastro](cadastro.md) (função, grau e categoria)
- [Avaliação](avaliacao.md)
- [MCP](mcp.md) (`dar_nota_matriz`, `cadastrar_habilidades`)
