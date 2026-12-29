// Confere uma exportação do Radar com o contrato deste site e o motor dela com a cópia em `vendor/`.
// Precisa do pacote compilado (`pnpm --filter @betel/radar build`).
//
// Uso (a partir de packages/radar): node scripts/conferir.mjs <pasta exportada>
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { hashDoMotor, lerExportacao } from "../dist/node.js";

const pasta = process.argv[2];
if (!pasta) {
  console.error("Uso: node scripts/conferir.mjs <pasta exportada>");
  process.exit(2);
}
try {
  const { manifesto } = lerExportacao(resolve(pasta)).dados;
  const copia = hashDoMotor(readFileSync(new URL("../vendor/motor.mjs", import.meta.url), "utf8"));
  if (manifesto.motor !== copia)
    throw new Error("O motor da exportação é outro. Rode scripts/sincronizar.mjs e leve a cópia nova junto.");
  const n = manifesto.contagens;
  console.log(
    `ok: ${n.conteudos} conteúdos, ${n.guias} guias, ${n.pesquisas} pesquisas, ${n.sistemas} sistemas; conferido em ${manifesto.gerado}`,
  );
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
