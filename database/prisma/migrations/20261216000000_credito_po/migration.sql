-- D64: créditos de troca dos Pós de Meteorito por run.
ALTER TYPE "TipoLancamento" ADD VALUE 'CREDITO_PO';

-- Nulo = run registrada antes da regra: ela e as correções dela não geram crédito de pós.
ALTER TABLE "run" ADD COLUMN "total_po" INTEGER;
ALTER TABLE "run" ADD CONSTRAINT "run_total_po_check" CHECK ("total_po" >= 0);

ALTER TABLE "participacao" ADD COLUMN "credito_po" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "participacao" ADD CONSTRAINT "participacao_credito_po_check" CHECK ("credito_po" >= 0);

-- Preço usado na divisão, para mudanças futuras de preço não recalcularem o histórico.
ALTER TABLE "drop_run" ADD COLUMN "preco_unitario" INTEGER;
ALTER TABLE "drop_run" ADD CONSTRAINT "drop_run_preco_unitario_check" CHECK ("preco_unitario" >= 0);
