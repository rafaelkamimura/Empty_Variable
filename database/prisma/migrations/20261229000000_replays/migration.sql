CREATE TABLE "replay" (
"id" UUID PRIMARY KEY,
"usuario_id" UUID NOT NULL REFERENCES "usuario"("id") ON DELETE CASCADE,
"hash" TEXT NOT NULL,
"duracao" INTEGER NOT NULL,
"gravado" TIMESTAMPTZ(3) NOT NULL,
"personagens" INTEGER NOT NULL,
"chefe" INTEGER NOT NULL,
"eventos" JSONB NOT NULL,
"versao" INTEGER NOT NULL DEFAULT 1,
"criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "replay_usuario_id_hash_key" ON "replay"("usuario_id","hash");
CREATE INDEX "replay_usuario_id_criado_em_idx" ON "replay"("usuario_id","criado_em");
