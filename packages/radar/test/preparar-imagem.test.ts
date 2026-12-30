// O caminho com os dados (exportar, conferir e servir) roda no CI, na montagem da imagem da API.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../scripts/preparar-imagem.mjs", import.meta.url));

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "radar-imagem-"));
  mkdirSync(join(pasta, "radar"));
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const saida = () => join(pasta, "saida");
const prepara = (commit = "") =>
  spawnSync(process.execPath, [SCRIPT, join(pasta, "radar"), saida()], {
    encoding: "utf8",
    env: { ...process.env, RADAR_COMMIT: commit },
  });

describe("preparar-imagem", () => {
  it("sem o submodule, a pasta sai vazia", () => {
    expect(prepara().status).toBe(0);
    expect(readdirSync(saida())).toEqual([]);
  });

  it("com o commit pedido pelo deploy, faltar o submodule é erro", () => {
    const r = prepara("a".repeat(40));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("o submodule não está baixado");
    expect(existsSync(saida())).toBe(false);
  });

  it("exportação que falha derruba a montagem, com ou sem commit", () => {
    const grafo = join(pasta, "radar", "conteudo-futuro", "grafo");
    mkdirSync(grafo, { recursive: true });
    writeFileSync(
      join(grafo, "exportar.mjs"),
      'console.error("erro de exemplo", process.argv.slice(3).join(" ")); process.exit(1);',
    );
    const r = prepara("b".repeat(40));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(`erro de exemplo --commit ${"b".repeat(40)}`);
    expect(prepara().status).toBe(1);
  });
});
