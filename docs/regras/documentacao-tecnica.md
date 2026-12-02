# Documentação técnica dos manuais (`documentacao`)

Os documentos técnicos (manuais, catálogos, esquemas) e as fichas curtas tiradas deles, com busca. Não confundir com esta pasta `docs/`, que documenta o software.

## Onde fica

- `apps/api/src/documentacao/domain/{tech-card,tech-document,search-text}.ts` (com specs)
- `apps/api/src/documentacao/application/tech-cards.ts`, `tech-documents.ts`

## Regras

### Documentos
- PDF ou imagem (PNG, JPEG, WEBP) de até 200 MB.
- Tipo: `operator_manual`, `parts_catalog`, `electrical_schematic` ou `other`; em branco vira `other`.
- Pertence a um modelo de equipamento. Documento que é fonte de ficha não se exclui.

### Fichas
- Tipos: `error_code`, `interface`, `signal`, `part`, `parameter`, `procedure`.
- Exatamente um alvo: modelo, máquina ou linha. Campos que não são do tipo são recusados.
- Código obrigatório em `error_code` e `part`.
- A página exige documento e é um inteiro de 1 a 100000. Título até 200 caracteres; até 20 etiquetas sem repetição.
- O subconjunto da ficha precisa ser do modelo da ficha (ou do modelo da máquina). O documento citado precisa ser do mesmo modelo.

### Busca
- Ignora acento, caixa e pontuação.
- Ordem: acerto exato de código ou TAG, começo do código, título, mais recente.
- Até 200 por página, padrão 50.

## Relacionados

- [Cadastro](cadastro.md) (linha e máquina com ficha não saem)
- [MCP](mcp.md) (`buscar_documentacao`, `criar_ficha`)
