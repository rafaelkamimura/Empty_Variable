// Copia o motor do simulador do Radar para `vendor/motor.mjs`, sem alteração, e refaz o exemplo, cujo
// manifesto guarda o hash do motor. Rode quando `crafts/motor.mjs` mudar lá.
//
// Uso (a partir de packages/radar): node scripts/sincronizar.mjs [pasta do repositório do Radar]
// Sem a pasta, usa o submodule em `radar/`.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarExemplo } from "./gerar-exemplo.mjs";

const PACOTE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RADAR = resolve(process.argv[2] ?? join(PACOTE, "..", "..", "radar"));

const motor = readFileSync(join(RADAR, "conteudo-futuro", "grafo", "crafts", "motor.mjs"), "utf8");
writeFileSync(join(PACOTE, "vendor", "motor.mjs"), motor.replace(/\r\n/g, "\n"));
gerarExemplo();
console.log("Motor copiado e exemplo refeito.");
