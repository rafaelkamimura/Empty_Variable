// O motor é testado a fundo no Radar (295 contas conferidas com as notas). Aqui se confere que a cópia
// responde aos tipos deste pacote, com contas que dá para refazer à mão no sistema de exemplo.
import { describe, expect, it } from "vitest";
import * as motor from "../src/motor.js";
import type { Receita } from "../src/index.js";
import { exemplo } from "./exemplo.js";

const { simulador } = exemplo();
const aneis = simulador.sistemas[0]!.variantes[0]!;
const arma = simulador.sistemas[1]!.variantes[0]!;
const PO = "900001";
const PEDRA = "900002";
const GEMA = "900003";
const BENCAO = "900004";
const RARO = "900005";
/** Sorteador previsível para as funções que recebem um. */
const semente = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

describe("cópia do motor", () => {
  it("exporta todas as funções tipadas", () => {
    for (const [nome, f] of Object.entries(motor)) expect(f, nome).toBeTypeOf("function");
    expect(Object.keys(motor)).toHaveLength(16);
  });
});

describe("custoMeta", () => {
  it("cobra reset e sorteio de novo dos dois slots", () => {
    const r = motor.custoMeta(aneis, [
      { n: 2, linhas: ["fogo"] },
      { n: 1, linhas: ["FOR"] },
    ]);
    if (r.erro !== undefined) throw new Error(r.erro);
    // 60% × 20% = 12% por volta; o slot 1 só é tentado quando o 2 serve; o reset funciona 50% das vezes.
    expect(r.ciclos).toBeCloseTo(1 / 0.12, 9);
    expect(r.resets).toBeCloseTo(1 / 0.12 - 1, 9);
    const resets = (1 / 0.12 - 1) / 0.5;
    expect(r.total[PO]).toBeCloseTo(2 / 0.12, 9);
    expect(r.total[PEDRA]).toBeCloseTo(0.6 / 0.12 + resets, 9);
    expect(r.total.z).toBeCloseTo(500 / 0.12 + 1000 * resets, 6);
    expect(r.sorte).toBe(true);
    expect(r.etapas.map((e) => e.tipo)).toEqual(["entrar", "entrar", "reset"]);
  });

  it("chega à linha que só se alcança subindo", () => {
    const r = motor.custoMeta(arma, [{ n: 4, linhas: ["nobre"] }]);
    if (r.erro !== undefined) throw new Error(r.erro);
    expect(r.total).toEqual({ z: 0, [PO]: 3, [RARO]: 1 });
    expect(r.sorte).toBe(false);
  });

  it("soma o custo de fabricar e avisa quando a meta não existe", () => {
    const base = aneis.fabricar.map((f) => ({ ...f, vezes: 2 }));
    const r = motor.custoMeta(aneis, [{ n: 2, linhas: ["fogo", "gelo"] }], { base });
    if (r.erro !== undefined) throw new Error(r.erro);
    expect(r.total).toEqual({ z: 2500, [PEDRA]: 6, [PO]: 2 });
    expect(motor.custoMeta(aneis, [{ n: 1, linhas: ["FOR"], min: 2 }]).erro).toMatch(/slot 1/);
  });
});

describe("subida", () => {
  it("conta as tentativas quando a falha volta ao nível 1", () => {
    const slot = motor.slotDe(aneis, 2)!;
    const r = motor.subida(slot, "fogo", 1, 3)!;
    // Visitas: a = 1 + a/2 + 3b/4 e b = a/2, então a = 8 e b = 4.
    expect(r.tentativas).toBeCloseTo(12, 9);
    expect(r.custo[PO]).toBeCloseTo(12, 9);
    expect(r.custo.z).toBeCloseTo(8 * 100 + 4 * 200, 6);
    expect(motor.linhaDe(slot, "gelo")?.en).toBe("Ice");
    expect(motor.acoes(slot, "fogo", 3)).toEqual([]);
  });
});

describe("rodadas", () => {
  it("a média das rodadas fica perto do custo calculado", () => {
    const meta = [
      { n: 2, linhas: ["fogo"], alvo: 3 },
      { n: 1, linhas: ["FOR"] },
    ];
    const r = motor.custoMeta(aneis, meta);
    if (r.erro !== undefined) throw new Error(r.erro);
    const lista = motor.rodadas(aneis, meta, { n: 4000, rnd: semente(7) })!;
    const media = lista.reduce((s, c) => s + (c[PO] ?? 0), 0) / lista.length;
    expect(lista).toHaveLength(4000);
    expect(Math.abs(media / (r.total[PO] ?? 0) - 1)).toBeLessThan(0.05);
    expect(motor.percentil(lista, PO, 0.9)).toBeGreaterThan(motor.percentil(lista, PO, 0.5));
  });

  it("repetir até sair: o slot anterior começa pronto e toda falha pede reset", () => {
    for (let s = 1; s <= 50; s++) {
      const { tent, resets } = motor.repeteAte([0.6, 0.2], 0.5, semente(s * 1000));
      const [anterior = -1, pedido = -1] = tent;
      expect(pedido).toBeGreaterThanOrEqual(1);
      // Cada falha do slot pedido obriga a acertar o anterior de novo.
      expect(anterior).toBeGreaterThanOrEqual(pedido - 1);
      expect(resets).toBeGreaterThanOrEqual(anterior);
    }
  });
});

describe("sorteios", () => {
  it("escolhe pela faixa em que o número cai", () => {
    const { tab } = motor.slotDe(aneis, 2)!.entrar[0]!;
    expect(motor.sorteia(tab!, () => 0.59)[0]).toBe("fogo");
    expect(motor.sorteia(tab!, () => 0.61)[0]).toBe("gelo");
    const acao = motor.slotDe(aneis, 2)!.subir[1]!;
    expect(motor.tenta(acao, () => 0.24)).toEqual([0.25, 3]);
    expect(motor.tenta(acao, () => 0.26)).toEqual([0.75, 1]);
  });
});

describe("abre", () => {
  it("abre só o que a pessoa fabrica e gasta antes o que ela já tem", () => {
    const receitas: Record<string, Receita> = {};
    for (const g of simulador.receitas) for (const i of g.itens) receitas[i.p] = i;
    const r = motor.abre({ z: 10, [GEMA]: 3 }, receitas, new Set([900002, 900003]), { [PEDRA]: 1 });
    // 3 gemas pedem 6 pedras; uma já existe; 5 pedras pedem 50 pós.
    expect(r).toEqual({
      falta: { [PO]: 50 },
      fabrica: { [GEMA]: 3, [PEDRA]: 5 },
      usado: { [PEDRA]: 1 },
      z: 10 + 3 * 50 + 5 * 100,
      zenyDeCraft: 650,
    });
  });
});

describe("grau", () => {
  it("no modo seguro repete até conseguir; no comum a peça pode quebrar", () => {
    const seguro = motor.grau(simulador.grau, { de: 0, para: 2, refino: "11", modo: "segura" });
    if (seguro.erro !== undefined) throw new Error(seguro.erro);
    expect(seguro.tentativas).toBeCloseTo(1 / 0.5 + 1 / 0.4, 9);
    expect(seguro.total[GEMA]).toBeCloseTo(5 * 2 + 5 * 2.5, 9);
    expect(seguro.sobrevive).toBe(1);

    const comum = motor.grau(simulador.grau, { de: 0, para: 2, refino: "11", modo: "comum", bencao: 10 });
    if (comum.erro !== undefined) throw new Error(comum.erro);
    expect(comum.sobrevive).toBeCloseTo(0.6 * 0.5, 9);
    expect(comum.total[BENCAO]).toBe(10 * 1 + 10 * 2);
  });

  it("avisa quando o refino não alcança o grau", () => {
    expect(motor.grau(simulador.grau, { de: 3, para: 4, refino: "11", modo: "comum" }).erro).toMatch(
      /grau A/,
    );
  });
});
