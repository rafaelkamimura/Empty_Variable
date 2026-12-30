// Põe os dados do Radar na pasta que vai na imagem da API (backend/Dockerfile).
// - Com o submodule baixado: exporta, confere com o contrato e compara o motor com a cópia deste pacote.
// - Sem ele: deixa a pasta vazia, e a API responde que o Radar não está disponível.
// - Com RADAR_COMMIT, que o deploy define, faltar o submodule é erro em vez de imagem sem Radar.
// Precisa do pacote compilado quando o submodule está baixado.
//
// Uso: node scripts/preparar-imagem.mjs <pasta do Radar> <pasta de saída>
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [radar, saida] = process.argv.slice(2);
if (!radar || !saida) {
  console.error("Uso: node scripts/preparar-imagem.mjs <pasta do Radar> <pasta de saída>");
  process.exit(2);
}
const commit = process.env.RADAR_COMMIT ?? "";
const exportar = join(resolve(radar), "conteudo-futuro", "grafo", "exportar.mjs");
const roda = (...args) => execFileSync(process.execPath, args, { stdio: "inherit" });

if (existsSync(exportar)) {
  try {
    roda(exportar, resolve(saida), ...(commit ? ["--commit", commit] : []));
    roda(fileURLToPath(new URL("conferir.mjs", import.meta.url)), resolve(saida));
  } catch {
    // O motivo já foi impresso pelo script que falhou.
    console.error("Os dados do Radar não foram aceitos.");
    process.exit(1);
  }
} else if (commit) {
  console.error(`O commit ${commit} do Radar foi pedido, mas o submodule não está baixado em ${radar}.`);
  process.exit(1);
} else {
  mkdirSync(saida, { recursive: true });
  console.log("Submodule do Radar não baixado: a imagem sai sem os dados dele.");
}
