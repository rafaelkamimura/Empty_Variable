import { CONFIG_V1 } from "@betel/scoring";
import { paraCentesimos, paraConfigMotor, type VersaoParametros } from "./cadastros";

const V1: VersaoParametros = {
  id: "c1",
  versao: 1,
  base: 100,
  alphaCentesimos: 50,
  sConcluidaCentesimos: 100,
  sFalhaCentesimos: 50,
  sAbortadaCentesimos: 0,
  pctEssencialBp: 2000,
  pctImportanteBp: 1000,
  pctComplementarBp: 500,
  tetoCredoresBp: 5000,
  vigenteDesde: "2026-11-14T12:00:00.000Z",
  criadaPorId: null,
};

describe("conversões de parâmetros", () => {
  it("decimais com até 2 casas viram centésimos; mais casas ou negativos são recusados", () => {
    expect(paraCentesimos(1.5)).toBe(150);
    expect(paraCentesimos(0.07)).toBe(7);
    expect(paraCentesimos(20)).toBe(2000);
    expect(paraCentesimos(0.555)).toBeNull();
    expect(paraCentesimos(-1)).toBeNull();
    expect(paraCentesimos(Number.NaN)).toBeNull();
  });

  it("a v1 corresponde à config do motor", () => {
    expect(paraConfigMotor(V1)).toEqual(CONFIG_V1);
  });
});
