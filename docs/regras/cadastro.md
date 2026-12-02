# Cadastro (`cadastro`)

A hierarquia Fábrica > Linha > Máquina > Subconjunto, mais funções, graus, colaboradores e equipes.

## Onde fica

- `apps/api/src/cadastro/domain/*.ts` (cada regra com `*.spec.ts` ao lado)
- `apps/api/src/cadastro/application/{factories,lines,machines,subassemblies,members,roles,grades,teams}.ts`
- `apps/api/src/cadastro/infra/*.repository.ts`, `infra/cadastro-refs.prisma.ts`

## Regras

### Exclusões e travas
- Fábrica com linha não sai (`assertFactoryCanBeRemoved`). Linha com máquina não sai (`assertLineCanBeRemoved`).
- Fábrica ou linha com registros ou RPs apontando também não sai (`assertNoLaunches`, `launch-removal.ts`), porque Registro e RP guardam `factoryId` e `lineId` sem chave estrangeira (PR #152, [ADR 0012](../adr/0012-registro-e-rp-sem-chave-estrangeira-para-o-cadastro.md)).
- Linha ou máquina com ficha de documentação técnica não sai. Máquina com ficha de pós-preventiva também não.
- O modelo da máquina não muda se ela tem pós-preventiva ou subconjuntos próprios (`assertModelChangeAllowed`, `machine-model.ts`).
- Subconjunto com pós-preventiva só se arquiva.

### Subconjuntos
- Valem para o modelo inteiro (`machineId` nulo) ou só para uma máquina desse modelo (`subassemblyPlace`).
- O nome não repete entre subconjuntos que aparecem juntos numa máquina, sem diferenciar caixa e acento; os "só desta máquina" de máquinas diferentes podem repetir (`assertSubassemblyNameAvailable`, PR #54).
- Numa máquina só se desmarca subconjunto que chega a ela (`assertHideable`).

### Ficha que aponta para máquina e subconjunto (`hierarchy.ts`)
- Subconjunto pede máquina, e máquina pede linha (`assertMachineSpot`).
- A máquina precisa ser da linha, e o subconjunto precisa ser do modelo dela, ativo e não escondido nela (`assertSubassemblyFits`).
- Exceção (`keepsSavedPlace`, PR #152): a ficha mantém a linha, a máquina e o subconjunto que já tinha, mesmo se a máquina mudou de linha ou o subconjunto foi arquivado depois.

### Nomes
- Função, grau, equipe e modelo: nome único sem diferenciar maiúscula, mas o acento conta (`nameOwner`, `names.ts`).
- Subconjunto: ignora acento também (`foldName`).

### Funções, cargo e equipes
- O cargo vem da função: função com `leadsTeams` vira supervisor, as demais viram técnico (`positionOfRole`). O `position` enviado pelo cliente é ignorado ([legacy-notes.md](../legacy-notes.md)).
- Ligar ou desligar `leadsTeams` vale para todos com a função, numa transação; é recusado se alguém da função está em equipe ou lidera equipe (`assertLeadsTeamsChange`).
- Supervisor lidera equipe, mas não é membro, e pode liderar várias (`assertCanJoinTeam`). O líder da equipe precisa ser supervisor (`assertCanLead`).
- Técnico fica em uma equipe só *(inferido do `Member.teamId` único no schema)*.
- Quem lidera equipe não pode passar a técnico (`assertPositionChange`). Equipe com gente não se exclui (`assertTeamCanBeRemoved`).

### Colaborador
- O cadastro exige função (`assertMemberShape`).
- Não se exclui quem lidera equipe, tem anexo no PDI ou aparece em registro; a alternativa é marcar como inativo (`assertMemberCanBeRemoved`).

### Funções e graus
- Função em uso não sai (`assertRoleCanBeRemoved`).
- As funções do SIGEM e "Supervisor" só são criadas num banco sem nenhuma função (`rolesToSeed`).
- Mecânico e Eletricista nascem com a categoria da matriz; categoria nula na função quer dizer "vê as duas" (`requireRoleMatrixCategory`).
- Grau em uso não sai. O esperado por dificuldade do grau vai de 1 a 4, ou nulo para usar o padrão (`requireGradeExpected`).

## Relacionados

- [Matriz de competências](matriz-de-competencias.md) (modelo de equipamento = equipamento da matriz)
- [Pós-preventiva](pos-preventiva.md)
- [Documentação técnica](documentacao-tecnica.md)
