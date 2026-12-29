import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ErroDaExportacao, hashDoMotor, lerExportacao } from "../src/node.js";
import type { Manifesto } from "../src/index.js";
import { PASTA_DO_EXEMPLO } from "./exemplo.js";

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "radar-"));
  cpSync(PASTA_DO_EXEMPLO, pasta, { recursive: true });
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const manifesto = () => JSON.parse(readFileSync(join(pasta, "manifesto.json"), "utf8")) as Manifesto;
const grava = (nome: string, v: unknown) => writeFileSync(join(pasta, nome), JSON.stringify(v));
const problemas = (): string[] => {
  try {
    lerExportacao(pasta);
  } catch (e) {
    if (e instanceof ErroDaExportacao) return e.problemas;
    throw e;
  }
  return [];
};

describe("lerExportacao", () => {
  it("lê o exemplo e guarda os arquivos como estão no disco", () => {
    const { dados, arquivos } = lerExportacao(pasta);
    expect(Object.keys(dados.guias)).toEqual(["aneis-de-exemplo", "arma-de-exemplo"]);
    expect([...arquivos.keys()]).toEqual(Object.keys(dados.manifesto.arquivos));
    expect(arquivos.get("icones.png")).toEqual(readFileSync(join(pasta, "icones.png")));
  });

  it("o exemplo foi gerado com o motor que está em vendor", () => {
    const motor = readFileSync(new URL("../vendor/motor.mjs", import.meta.url), "utf8");
    expect(manifesto().motor).toBe(hashDoMotor(motor));
    expect(hashDoMotor("a\r\nb")).toBe(hashDoMotor("a\nb"));
  });

  it("recusa outro formato sem reclamar do resto", () => {
    grava("manifesto.json", { formato: 2 });
    expect(problemas()).toEqual(["formato 2; este site lê o formato 1"]);
  });

  it("recusa arquivo alterado depois da exportação", () => {
    grava("pesquisas.json", []);
    expect(problemas()).toEqual(["pesquisas.json: o conteúdo não bate com o manifesto"]);
  });

  it("recusa arquivo que falta no disco ou no manifesto", () => {
    const m = manifesto();
    delete m.arquivos["icones.png"];
    grava("manifesto.json", m);
    expect(problemas()).toEqual(["icones.png: falta no manifesto"]);
    rmSync(join(pasta, "indice.json"));
    expect(problemas()[0]).toMatch(/^indice\.json: não foi possível ler/);
  });

  it("não lê fora da pasta por um nome do manifesto", () => {
    const m = manifesto();
    m.arquivos["../fora.json"] = { bytes: 1, sha256: "0".repeat(64) };
    grava("manifesto.json", m);
    expect(problemas().join()).toMatch(/chave inesperada/);
  });

  it("pasta vazia e JSON inválido viram mensagem, não erro solto", () => {
    writeFileSync(join(pasta, "manifesto.json"), "{");
    expect(problemas()).toEqual(["manifesto.json: não é JSON válido"]);
    rmSync(join(pasta, "manifesto.json"));
    expect(() => lerExportacao(pasta)).toThrow(/Exportação do Radar recusada/);
  });
});
