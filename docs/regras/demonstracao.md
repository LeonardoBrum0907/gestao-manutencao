# Ambiente de demonstração (`demo`)

Carga de dados genéricos ("Fábrica 1", "Máquina 1") para apresentar o app sem mostrar nada da produção.

## Onde fica

- `apps/api/src/demo/seed-demo.ts`, `demo/application/demo-seed.ts` e `seed-*.ts`
- `apps/api/src/demo/domain/demo-*.ts` (com specs), `demo/infra/demo-database.ts`
- `docker-compose.coolify-demo.yml` (e o antigo `docker-compose.demo.yml`)

## Regras

- A carga só roda com a variável `DEMO_SEED` no valor de liberação (`DEMO_SEED_ALLOWED` em `demo-guard.ts`) e num banco sem fábricas, colaboradores, registros nem RPs (`assertDemoSeedAllowed`). A produção nunca tem essa variável.
- A carga usa os casos de uso reais (obtidos do contexto Nest), então os dados passam pelas mesmas regras das telas.
- Sorteio com semente fixa (repetível). Datas relativas ao dia da carga, no fuso de Brasília.
- Os testes garantem que os dados não trazem nome real de fabricante nem de linha.
- O ambiente tem banco, anexos e segredos próprios e os avisos no celular desligados.

## Relacionados

- [Arquitetura](../arquitetura.md) (hospedagem)
