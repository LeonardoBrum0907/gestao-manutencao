# Página pública de RP e avaliação do supervisor (`rp-publico`)

Página sem login para a equipe lançar RPs e para cada supervisor avaliar, por links secretos.

## Onde fica

- `apps/api/src/rp-publico/domain/{link-code,write-limiter,supervisor-holder,public-rp-view,public-rp-manifest}.ts`
- `apps/api/src/rp-publico/application/{public-rps,public-links,supervisor-links,rp-reviews,parse-public-rp,parse-bulk-review}.ts` (com specs)
- `apps/api/src/rp-publico/http/public-rp.controller.ts` (marcado `@Public()`)

## Regras

### Links
- Código com 18 bytes aleatórios (24 caracteres base64url); formato inválido é filtrado antes do banco (`link-code.ts`).
- Só um link de equipe ativo: gerar outro desliga o anterior.
- Um link por supervisor; trocar gera outro código.
- O link de supervisor só vale enquanto a pessoa existe, está ativa e tem cargo de supervisor. Férias e afastamento não derrubam (`holdsSupervisorLink`, PR #152).
- Só o link de supervisor aprova, recusa ou pede revisão; o histórico guarda o nome de quem avaliou.

### O que a página vê e grava
- Só os RPs de origem `public`. RP colado no app não abre pelo link.
- Campos do coordenador (subconjunto, chamado, texto colado) ficam fora (`publicFieldsOf`).
- Criar pela página exige técnico, só dos liberados. O RP nasce com origem `public`, sem chamado nem texto colado.
- Campo-isca anti-robô e limites de tamanho: 120 caracteres nos campos curtos, 2000 nos longos, 1000 no pedido de revisão.

### Edição pelo link
- Guarda o "antes" no histórico (`RpRevision`) e volta o RP para não conferido e não recusado.
- Trocar a máquina limpa o subconjunto. Técnico que saiu da lista continua valendo no RP que já o tinha.

### Limites e lote
- Limite global em memória: 30 criações e 120 alterações por hora (`PUBLIC_WRITE_RULES`). Não é por IP porque, atrás da Vercel e do proxy, o IP é sempre o do proxy.
- Avaliação em lote: de 1 a 100 RPs; um RP fora da página pública barra o lote inteiro. Pedir revisão exige texto; recusar aceita motivo vazio.
- Conferir pelo app do gestor equivale a aprovar e limpa recusa e pedido de revisão.
- Cada link tem um manifesto de app instalável próprio (`start_url /rp/abrir/<código>`), que some quando o link é trocado.

## Relacionados

- [ADR 0008: acesso público por link secreto](../adr/0008-rp-publico-por-link-secreto.md)
- [RP](rp.md)
- [Identidade](identidade.md) (`@Public()`)
