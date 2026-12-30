// Faz as vezes do `exportar.mjs` do Radar onde não há acesso a ele: grava o exemplo, com dados
// inventados. O CI copia este arquivo para dentro de `radar/` e monta a imagem pelo mesmo caminho do deploy.
//
// Uso, a partir da raiz: node radar/conteudo-futuro/grafo/exportar.mjs <pasta de saída> [--commit <sha>]
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [saida, opcao, commit] = process.argv.slice(2);
cpSync(join("packages", "radar", "exemplo"), saida, { recursive: true });
if (opcao === "--commit") {
  const manifesto = join(saida, "manifesto.json");
  writeFileSync(manifesto, JSON.stringify({ ...JSON.parse(readFileSync(manifesto, "utf8")), commit }));
}
