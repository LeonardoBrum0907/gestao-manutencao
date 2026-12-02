# RP: Relatório Padrão de manutenção (`rp`)

A análise de falha que chega pelo WhatsApp: o gestor cola o texto, o sistema lê os campos, casa com o cadastro e o gestor confere antes de salvar.

## Onde fica

- `apps/api/src/rp/domain/{rp-text,rp,rp-match,rp-member-match,rp-marks,rp-cause,rp-date,rp-decision}.ts` (com specs e relatórios reais de exemplo como fixtures)
- `apps/api/src/rp/application/{rps,rp-drafts,parse-rp,parse-rp-list}.ts`
- `apps/api/src/rp/infra/rp.repository.ts`
- Status em `packages/shared/src/index.ts` (`RP_STATUSES`)

## Regras

### Leitura do texto (`parseRpText`, função pura)
- Rótulos aceitos com ou sem asterisco, em qualquer ordem, com ou sem acento.
- Vários relatórios colados juntos se separam por `----`, pelo título ou pela segunda DATA.
- Data inválida, status ausente ou técnico ausente vira aviso, sem falhar. Texto sem nenhum rótulo é recusado.
- Quadrinho marcado aceita X, ✅, ✔ e ☑. Com vários status marcados, vale o primeiro, com aviso.
- No 4M, "N/A", "não" ou "Não se aplica" contam como não marcado; fica só o detalhe da causa (`causeDetail`).
- Data sem ano usa o ano atual, ou o anterior se cairia no futuro, com aviso (`readRpDate`). O dia é gravado ao meio-dia UTC.

### Casamento com o cadastro (`rp-match.ts`, `rp-member-match.ts`)
- Linha e técnicos só casam com resposta única; na dúvida, o texto original fica guardado.
- Técnico casa pelo apelido, depois nome completo, primeiro nome com iniciais e, por último, nome do meio. Empate se resolve pelo único ativo e depois pela mesma equipe dos outros técnicos do RP.
- `parseRp` exige data, fábrica, problema e status válido.

### Status
- `analysis`, `monitoring`, `corrected`, `producing` e `stopped` ("parado, aguardando qualificação", desde 2026-11-19).

### Gravação
- Duplicado só avisa, não bloqueia: mesma ordem normalizada, ou mesmo problema no mesmo dia e na mesma linha (ou mesma TAG, sem linha) (`checkDuplicate`).
- Desde 2026-10-29 o RP não cria Problema em Registros. Excluir um RP antigo apaga o espelho dele ([legacy-notes.md](../legacy-notes.md)).
- Um chamado tem no máximo um RP (`assertChamado`, `chamadoId @unique`).
- Fábrica, linha, técnicos, máquina e subconjunto são conferidos com o cadastro (`assertRefs`, `assertMachineSpot`).
- Uma decisão apaga as outras: aprovado, recusado e revisão pedida nunca convivem (`decisionPatch`).

## Relacionados

- [RP público](rp-publico.md) (lançamento e avaliação pelo link)
- [Pós-preventiva](pos-preventiva.md) (ficha ligada a um RP)
- [MCP](mcp.md) (`ler_rp` e `salvar_rp`)
