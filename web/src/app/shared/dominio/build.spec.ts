// D57: a ficha mostra refino, grau, cartas e encantamentos.
import {
  atributoDaBuild,
  type AtributosBuild,
  detalhesDoEquipamento,
  type ItemEquipamento,
  refinoEGrau,
  resumoDosAtributos,
} from "./build";

const ARMA: ItemEquipamento = {
  id: 600020,
  nome: "Espada de Duas Mãos",
  refino: 12,
  grau: "A",
  cartas: [
    { id: 4608, nome: "Carta Cavaleiro Branco" },
    { id: 4625, nome: null },
  ],
  encantamentos: [{ id: 4700, nome: "FOR+1" }],
};

const ATRIBUTOS: AtributosBuild = {
  nivelClasse: 55,
  base: { str: 130, agi: 90, dex: 60, luk: 50 },
  bonusClasse: { str: 12, dex: 6 },
  talentos: { pow: 100, con: 50, crt: 0 },
  habilidade: { nome: "Dragonic Breath", nivel: 10 },
  elementoAtaque: "FOGO",
};

describe("Build da ficha (D57)", () => {
  it("descreve refino, grau, cartas e encantamentos; ficha antiga não tem detalhes", () => {
    expect(refinoEGrau(ARMA)).toBe("+12 · Grau A");
    expect(detalhesDoEquipamento(ARMA)).toEqual([
      "+12 · Grau A",
      "Cartas: Carta Cavaleiro Branco, Item 4625",
      "Encantamentos: FOR+1",
    ]);
    expect(detalhesDoEquipamento({ id: 5011, nome: "Antena", refino: 0 })).toEqual([]);
    expect(detalhesDoEquipamento({ id: 5011, nome: "Antena" })).toEqual([]);
    expect(detalhesDoEquipamento("Faca")).toEqual([]);
    expect(detalhesDoEquipamento(undefined)).toEqual([]);
  });

  it("resume os atributos e soma base com bônus de classe", () => {
    expect(resumoDosAtributos(ATRIBUTOS)).toEqual([
      "Nível de classe 55 · FOR 130+12 · AGI 90 · DES 60+6 · SOR 50",
      "POD 100 · CON 50",
      "Habilidade: Dragonic Breath nv. 10",
    ]);
    expect(resumoDosAtributos(undefined)).toEqual([]);
    expect(resumoDosAtributos({})).toEqual([]);
    expect(atributoDaBuild(ATRIBUTOS, "str")).toBe(142);
    expect(atributoDaBuild(ATRIBUTOS, "int")).toBe(0);
    expect(atributoDaBuild(undefined, "str")).toBe(0);
  });
});
