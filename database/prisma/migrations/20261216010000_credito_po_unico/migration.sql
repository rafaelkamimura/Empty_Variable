-- D64: no máximo um crédito de pós por participação. Em migration própria porque o Postgres não deixa usar
-- um valor novo de enum na mesma transação que o criou.
CREATE UNIQUE INDEX "lancamento_pontos_credito_po_unico" ON "lancamento_pontos"("participacao_id")
  WHERE "tipo" = 'CREDITO_PO';
