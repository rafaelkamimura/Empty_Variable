ALTER TABLE replay ADD COLUMN download_publico BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE replay_arquivo (
 replay_id UUID PRIMARY KEY REFERENCES replay(id) ON DELETE CASCADE,
 conteudo BYTEA NOT NULL,
 tamanho INTEGER NOT NULL CHECK (tamanho BETWEEN 1 AND 33554432 AND tamanho = octet_length(conteudo))
);
