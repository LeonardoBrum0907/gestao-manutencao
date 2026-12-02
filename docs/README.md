# Documentação do Gestão de Manutenção

Índice da documentação. A pasta `docs/` é um cofre do Obsidian e também é lida pelo GitHub e por agentes de IA: tudo em Markdown, com links Markdown comuns. Como abrir no Obsidian: [obsidian.md](obsidian.md).

## Comece por aqui

- [Norte da solução](project-context.md): a dor do gestor e os três tipos de registro.
- [Arquitetura](arquitetura.md): módulos, camadas, fluxo e hospedagem.
- [Decisões de arquitetura (ADRs)](adr/README.md): por que as coisas são como são.
- [Notas do código legado](legacy-notes.md): refatorações em andamento e armadilhas conhecidas.

## Regras de negócio por módulo

Um arquivo por módulo da API (`apps/api/src/<módulo>`): para que serve, onde fica e as regras que não podem quebrar. O que foi deduzido, e não visto escrito no código ou nos testes, está marcado como *(inferido)*.

| Módulo | Arquivo |
|---|---|
| Login e sessão do gestor (`identity`) | [identidade.md](regras/identidade.md) |
| Fábricas, linhas, máquinas, subconjuntos, funções, graus, colaboradores e equipes (`cadastro`) | [cadastro.md](regras/cadastro.md) |
| Registros e pendências: tarefa, observação, problema (`registro`) | [registro.md](regras/registro.md) |
| Chamado e ocorrência do turno (`turno`) | [turno.md](regras/turno.md) |
| RP, o Relatório Padrão do WhatsApp (`rp`) | [rp.md](regras/rp.md) |
| Página pública de RP e avaliação do supervisor (`rp-publico`) | [rp-publico.md](regras/rp-publico.md) |
| Pós-preventiva (`pos-preventiva`) | [pos-preventiva.md](regras/pos-preventiva.md) |
| Matriz de competências (`competencia`) | [matriz-de-competencias.md](regras/matriz-de-competencias.md) |
| Comportamento, desempenho e PDI (`avaliacao`) | [avaliacao.md](regras/avaliacao.md) |
| Dashboard (`dashboard`) | [dashboard.md](regras/dashboard.md) |
| Documentação técnica dos manuais (`documentacao`) | [documentacao-tecnica.md](regras/documentacao-tecnica.md) |
| Lembretes e avisos no celular (`lembrete`, `aviso`) | [lembretes-e-avisos.md](regras/lembretes-e-avisos.md) |
| Servidor MCP para IA (`mcp`) | [mcp.md](regras/mcp.md) |
| Ambiente de demonstração (`demo`) | [demonstracao.md](regras/demonstracao.md) |

## Planejamento e referência

Documentos que guiaram a v1. São registro histórico: o código e os arquivos de regras acima valem mais quando divergirem.

- [Lista do MVP](lista-mvp-sigem.md): o corte do MVP, item a item do SIGEM.
- [Plano de execução v1](plano-execucao-v1.md): arquitetura, fatias de construção e critério de pronto.
- [Melhorias de UX v1](melhorias-ux-v1.md): checklist de UX/UI sobre as telas da v1.
- [Análise do SIGEM](analise-sigem.md) e [SIGEM não mapeado](sigem-nao-mapeado.md): levantamento usado como referência de domínio.
- [Todoist como entrada](todoist-como-entrada.md): estudo de canal de captura (fora do MVP).

## Como manter

A regra está no [AGENTS.md](../AGENTS.md), que o `CLAUDE.md` carrega: mudou o comportamento de um módulo, atualize o arquivo de regras dele no mesmo pull request. Decisão nova de arquitetura vira um ADR novo a partir do [modelo](adr/0000-modelo.md).
