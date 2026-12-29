ALTER TABLE "replay"
 ADD COLUMN "titulo" TEXT NOT NULL DEFAULT '',
 ADD COLUMN "descricao" TEXT NOT NULL DEFAULT '',
 ADD COLUMN "instancia" TEXT NOT NULL DEFAULT '',
 ADD COLUMN "resultado" TEXT NOT NULL DEFAULT '',
 ADD COLUMN "abatido" BOOLEAN NOT NULL DEFAULT false,
 ADD COLUMN "busca" TEXT NOT NULL DEFAULT '';
UPDATE "replay" r SET
 instancia=COALESCE((SELECT min(i.nome) FROM chefe_instancia c JOIN instancia i ON i.id=c.instancia_id WHERE c.id_monstro=r.chefe AND c.ativo HAVING count(*)=1),CASE WHEN chefe IN (20994,20996) THEN 'Torre da Constelação' ELSE '' END),
 abatido=chefe>1 AND EXISTS (SELECT 1 FROM jsonb_array_elements(eventos) e WHERE e->>1='2' AND e->>2=(-chefe)::text),
 busca=concat_ws(' ',identidade->'nomes',identidade->'chefes',CASE WHEN chefe=20994 THEN 'Betelgeuse' END);
CREATE TABLE replay_preferencia (
 usuario_id UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
 replay_id UUID NOT NULL REFERENCES replay(id) ON DELETE CASCADE,
 favorito BOOLEAN NOT NULL DEFAULT false,
 marcadores JSONB NOT NULL DEFAULT '[]',
 PRIMARY KEY(usuario_id,replay_id)
);
CREATE INDEX replay_preferencia_replay_id_idx ON replay_preferencia(replay_id);
CREATE INDEX replay_gravado_idx ON replay(gravado);
