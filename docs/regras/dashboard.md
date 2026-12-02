# Dashboard (`dashboard`)

O painel do coordenador: faixa "Agora", entradas contra conclusões, máquinas e pessoas.

## Onde fica

- `apps/api/src/dashboard/domain/{period,flow,machines,people,ranking}.ts` (com specs)
- `apps/api/src/dashboard/application/{show-overview,show-dashboard,overview-facts,parse-overview}.ts`
- `apps/api/src/dashboard/infra/*-read.prisma.ts`

## Regras

- Período de 7, 30 ou 90 dias, padrão 30; outro valor é recusado. Filtro de fábrica opcional; com fábrica, sai o que não tem linha.
- Períodos no fuso de São Paulo: semana começa na segunda; as 8 semanas do fluxo vão da mais antiga à atual. Entradas e conclusões contam cada uma na sua semana, pela `completedAt`.
- Chamados: a duração média considera só os fechados; a lista mostra os não liberados, do aberto há mais tempo primeiro.
- Pareto: os 5 primeiros por quantidade e, no empate, por minutos. Chamado sem máquina conta na linha; sem linha, fica de fora.
- Reincidência: máquina com 2 falhas ou mais, juntando chamados, RPs e problemas, com o subconjunto mais citado; os 5 primeiros.
- O 4M dos RPs conta cada M separado.
- Avaliação: olha o último trimestre fechado (em outubro, o 3º; em janeiro, o 4º do ano anterior) e conta quem falta avaliar e quem ficou abaixo da meta.
- "Sem feedback": quem nunca recebeu ou recebeu há mais de 60 dias; conta feedback e observação.
- Ranking: por abertos, depois nome, depois id, com corte em 5; ignora quem saiu do cadastro.
- As contas usam o filtro `inRegistros`, então chamado, RP e ficha ficam fora das contas de registros *(inferido do uso em `registros-scope.ts`)*.

## Relacionados

- [Registro](registro.md)
- [Turno](turno.md)
- [Avaliação](avaliacao.md)
