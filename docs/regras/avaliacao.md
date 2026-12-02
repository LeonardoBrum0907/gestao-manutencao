# Comportamento, desempenho e PDI (`avaliacao`)

O que a ficha do colaborador guarda sobre ele: comportamento, avaliação trimestral de desempenho e o PDI.

## Onde fica

- `apps/api/src/avaliacao/domain/{behavior,behavior-tag-catalog,competency-catalog,performance,pdi,pdi-item}.ts` (com specs)
- `apps/api/src/avaliacao/application/*.ts`

## Regras

### Desempenho
- Notas 10, 8, 6, 4 e 2, ou vazio para limpar. Ano de 2000 a 2100, trimestre válido.
- Só técnico tem avaliação de desempenho (409).
- Médias como no SIGEM: do trimestre, de cada competência, e a do ano como média dos trimestres que têm nota (`summarizePerformance`). O ano corrente segue o fuso do gestor.

### Competências e etiquetas
- Nome de competência único; só se exclui competência sem nota.
- Competência arquivada não recebe nota nova, mas a existente pode ser limpa; ela só aparece nos anos em que tem nota.
- No comportamento, os valores precisam estar no catálogo, e as etiquetas são deduplicadas e ordenadas.
- Etiqueta arquivada não entra em ficha nova, mas fica em quem já tinha. Etiqueta já usada não se exclui, só se arquiva.

### PDI
- A mesma linha não pode ser de padrinho e de desenvolvimento ao mesmo tempo (`pdi.ts`).
- Item do PDI exige a ação na criação; o prazo precisa ser um dia que existe.
- A conclusão é marcada uma vez e limpa ao reabrir.
- O item pode ligar linha, responsável, habilidade ou competência, e todos precisam existir.
- Anexo do PDI até 10 MB. `MemberAttachment` tem `onDelete: Restrict`, o que impede excluir o colaborador com anexo.

### Feedback da ficha
- O feedback gravado na ficha é um registro com origem `ficha` e fica fora de Registros ([Registro](registro.md)).

## Relacionados

- [Matriz de competências](matriz-de-competencias.md)
- [Dashboard](dashboard.md) (quem falta avaliar, quem está sem feedback)
