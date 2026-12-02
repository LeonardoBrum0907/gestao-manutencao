# Pós-preventiva (`pos-preventiva`)

A ocorrência que apareceu depois de uma preventiva, com o ponto de atenção para a próxima.

## Onde fica

- `apps/api/src/pos-preventiva/domain/post-preventive.ts` (com spec)
- `apps/api/src/pos-preventiva/application/post-preventives.ts`

## Regras

- Obrigatórios: data da preventiva, máquina, subconjunto, ao menos um técnico, o que foi feito, a ocorrência, a ação preventiva e o ponto de atenção (`readPostPreventive`).
- Textos até 4000 caracteres. Dia inexistente é recusado.
- A ocorrência não pode ser antes da preventiva.
- O ponto de atenção nasce ativo e fica ativo até ser desligado; a ficha continua no histórico.
- O subconjunto precisa caber na máquina (`assertSubassemblyFits`), com tolerância ao que a ficha já tinha ([Cadastro](cadastro.md)).
- O RP ligado é opcional, mas precisa existir.
- No banco, máquina e subconjunto têm `onDelete: Restrict`; o RP tem `SetNull`. Por isso máquina com ficha não se exclui e subconjunto com ficha só se arquiva.
- A tela da máquina mostra os pontos ativos por subconjunto e exporta a folha A4 para o técnico.

## Relacionados

- [Cadastro](cadastro.md)
- [RP](rp.md)
