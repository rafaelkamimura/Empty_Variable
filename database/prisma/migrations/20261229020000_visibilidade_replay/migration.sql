-- O histórico anterior foi salvo como privado.
ALTER TABLE "replay" ADD COLUMN "publico" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "replay" ALTER COLUMN "publico" SET DEFAULT true;
CREATE INDEX "replay_publico_criado_em_idx" ON "replay"("publico","criado_em");
