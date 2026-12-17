// D64: divisão dos créditos de Pó de Meteorito por run, com o rank como peso.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  destinarDiferenca,
  dividirCreditosPo,
  type ParticipantePo,
  precoDoPo,
  totalDosPos,
} from "../src/index.js";

/** Um participante por rank da lista, com fração completa. */
const party = (...ranks: number[]): ParticipantePo[] =>
  ranks.map((rank, i) => ({ id: `p${i}`, rank, fracaoCentesimos: 100 }));
const porRank = (total: number, ranks: number[]) =>
  Object.fromEntries(dividirCreditosPo(total, party(...ranks)).porRank.map((r) => [r.rank, r.credito]));
const soma = (valores: Iterable<number>) => [...valores].reduce((a, b) => a + b, 0);

const DROPS = [
  { idJogo: 1000402, quantidade: 9 },
  { idJogo: 1000398, quantidade: 6 },
  { idJogo: 1000401, quantidade: 12 },
  { idJogo: 1000400, quantidade: 11 },
  { idJogo: 1000403, quantidade: 11 },
  { idJogo: 1000399, quantidade: 5 },
];

describe("preço e total dos pós", () => {
  it("54 pós da run de aceitação valem 144.600", () => {
    const pos = DROPS.map((d) => ({ ...d, precoUnitario: precoDoPo(d.idJogo, null)! }));
    expect(soma(pos.map((p) => p.quantidade))).toBe(54);
    expect(totalDosPos(pos)).toBe(144_600);
  });

  it("o preço configurado vale mais que o de referência", () => {
    expect(precoDoPo(1000402, 9_000)).toBe(9_000);
    expect(precoDoPo(1000402, null)).toBe(8_000);
  });

  it("fragmento, pó comum e item sem ID não são pó de crédito, mesmo com preço na loja", () => {
    expect([1000373, 1000372, 1000396, null].map((id) => precoDoPo(id, 500))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it("recusa um total acima do máximo do ledger", () => {
    expect(() => totalDosPos([{ quantidade: 1_000_000, precoUnitario: 8_000 }])).toThrow(/máximo/);
  });
});

describe("divisão por rank", () => {
  it("aceitação: 144.600 com soma de ranks 36", () => {
    const d = dividirCreditosPo(144_600, party(5, 5, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2));
    expect(d).toMatchObject({ somaRanks: 36, escala: 100, diferenca: 0 });
    expect(d.porRank).toEqual([
      { rank: 2, quantidade: 5, credito: 8_000 },
      { rank: 3, quantidade: 4, credito: 12_100 },
      { rank: 4, quantidade: 1, credito: 16_000 },
      { rank: 5, quantidade: 2, credito: 20_100 },
    ]);
    expect(soma(d.creditos.values())).toBe(144_600);
  });

  it("os mesmos drops com outros ranks (soma 34) dão outra divisão", () => {
    expect(porRank(144_600, [5, 5, 4, 3, 3, 3, 2, 2, 2, 2, 2, 1])).toEqual({
      1: 4_300,
      2: 8_500,
      3: 12_800,
      4: 17_000,
      5: 21_200,
    });
  });

  it("sem valor, todos ficam com zero, mesmo sem ninguém elegível", () => {
    expect([...dividirCreditosPo(0, party(5, 2)).creditos.values()]).toEqual([0, 0]);
    expect(dividirCreditosPo(0, []).creditos.size).toBe(0);
  });

  it("com valor e sem ninguém elegível, recusa", () => {
    const fora = party(5, 3).map((p) => ({ ...p, fracaoCentesimos: 0 }));
    expect(() => dividirCreditosPo(1_000, fora)).toThrow(/nenhum personagem com participação/);
  });

  it("fração 0 fica de fora; fração parcial pesa o rank inteiro", () => {
    const [a, b, c] = party(3, 3, 5) as [ParticipantePo, ParticipantePo, ParticipantePo];
    const d = dividirCreditosPo(2_000, [a, { ...b, fracaoCentesimos: 50 }, { ...c, fracaoCentesimos: 0 }]);
    expect([...d.creditos.values()]).toEqual([1_000, 1_000, 0]);
  });

  it("recusa o mesmo personagem duas vezes", () => {
    const [a] = party(3) as [ParticipantePo];
    expect(() => dividirCreditosPo(1_000, [a, a])).toThrow(/duas vezes/);
  });

  it("todos com o mesmo rank recebem o mesmo crédito", () => {
    expect(porRank(1_200, [3, 3, 3])).toEqual({ 3: 400 });
  });

  it("soma impossível em centenas passa para dezenas e depois unidades", () => {
    expect(dividirCreditosPo(500, party(3, 3))).toMatchObject({ escala: 10, diferenca: 0 });
    expect(porRank(500, [3, 3])).toEqual({ 3: 250 });
    expect(dividirCreditosPo(100, party(3, 3, 3, 3, 3, 3, 3, 3))).toMatchObject({ escala: 1, diferenca: 4 });
    expect(dividirCreditosPo(1_000, party(3, 3, 3, 3, 3, 3, 3, 3))).toMatchObject({
      escala: 1,
      diferenca: 0,
      porRank: [{ rank: 3, quantidade: 8, credito: 125 }],
    });
  });

  it("no empate, fica a menor sequência em ordem crescente de rank", () => {
    // T = 400, S = 8: (0, 200) e (100, 100) têm o mesmo custo, 640.000.
    expect(porRank(400, [1, 1, 3, 3])).toEqual({ 1: 0, 3: 200 });
  });
});

describe("diferença que nem em unidades fecha", () => {
  const sete = party(3, 3, 3, 3, 3, 3, 3);

  it("sinaliza o resto e só fecha depois que alguém é escolhido", () => {
    const d = dividirCreditosPo(1_000, sete);
    expect(d).toMatchObject({ escala: 1, diferenca: 6, porRank: [{ credito: 142 }] });
    expect(soma(d.creditos.values()) + d.diferenca).toBe(1_000);
    expect(() => destinarDiferenca(d, sete, null)).toThrow(/6 ponto\(s\) de diferença/);
    expect(() => destinarDiferenca(d, sete, "outro")).toThrow(/Escolha quem recebe/);
    const fechada = destinarDiferenca(d, sete, "p2");
    expect(fechada.diferenca).toBe(0);
    expect(fechada.creditos.get("p2")).toBe(148);
    expect(soma(fechada.creditos.values())).toBe(1_000);
  });

  it("quem tem fração 0 não pode receber a diferença", () => {
    const lista = sete.concat({ id: "fora", rank: 5, fracaoCentesimos: 0 });
    expect(() => destinarDiferenca(dividirCreditosPo(1_000, lista), lista, "fora")).toThrow(/Escolha/);
  });

  it("sem diferença, a escolha não muda nada", () => {
    const d = dividirCreditosPo(1_200, party(3, 3, 3));
    expect(destinarDiferenca(d, party(3, 3, 3), "p1")).toBe(d);
  });
});

/** Referência lenta e direta: testa todas as combinações de créditos por rank. */
function forcaBruta(total: number, lista: number[], escala: number): Record<number, number> | null {
  const ranks = [...new Set(lista)].sort((a, b) => a - b);
  const n = ranks.map((r) => lista.filter((x) => x === r).length);
  const S = soma(lista);
  let melhor: { custo: number; c: number[] } | null = null;
  const ir = (i: number, c: number[], resto: number): void => {
    if (i === ranks.length) {
      if (resto !== 0) return;
      const custo = soma(ranks.map((r, k) => n[k]! * (S * c[k]! - total * r) ** 2));
      // A varredura já é em ordem crescente: no empate, a primeira é a menor sequência.
      if (melhor === null || custo < melhor.custo) melhor = { custo, c };
      return;
    }
    for (let v = c[i - 1] ?? 0; v * n[i]! <= resto; v += escala) ir(i + 1, [...c, v], resto - v * n[i]!);
  };
  ir(0, [], total);
  const achada = melhor as { custo: number; c: number[] } | null;
  return achada === null ? null : Object.fromEntries(ranks.map((r, k) => [r, achada.c[k]!]));
}

describe("propriedades", () => {
  const arbRanks = fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 12 });

  it("bate com a força bruta, inclusive escala, empate e impossibilidade", () => {
    fc.assert(
      fc.property(arbRanks, fc.integer({ min: 1, max: 40 }), (ranks, unidades) => {
        const total = unidades;
        const d = dividirCreditosPo(total, party(...ranks));
        const exato = forcaBruta(total, ranks, 1);
        if (total % 10 !== 0 || forcaBruta(total, ranks, 10) === null) {
          if (exato === null) expect(d.diferenca).toBeGreaterThan(0);
          else expect(Object.fromEntries(d.porRank.map((r) => [r.rank, r.credito]))).toEqual(exato);
        }
        const centenas = dividirCreditosPo(total * 100, party(...ranks));
        const bruta = forcaBruta(total * 100, ranks, 100);
        if (bruta === null) expect(centenas.escala).toBeLessThan(100);
        else {
          expect(centenas.escala).toBe(100);
          expect(Object.fromEntries(centenas.porRank.map((r) => [r.rank, r.credito]))).toEqual(bruta);
        }
      }),
      { numRuns: 400 },
    );
  });

  it("soma exata, mesmo rank mesmo crédito, rank maior nunca recebe menos e a ordem não importa", () => {
    const arbParty = fc.array(
      fc.record({ rank: fc.integer({ min: 1, max: 5 }), fracaoCentesimos: fc.constantFrom(0, 50, 100) }),
      { minLength: 1, maxLength: 50 },
    );
    fc.assert(
      fc.property(arbParty, fc.integer({ min: 0, max: 2_000_000_000 }), fc.nat(), (lista, total, giro) => {
        const ps = lista.map((p, i) => ({ ...p, id: `p${i}` }));
        fc.pre(ps.some((p) => p.fracaoCentesimos > 0));
        const d = dividirCreditosPo(total, ps);
        expect(soma(d.creditos.values()) + d.diferenca).toBe(total);
        d.porRank.forEach((r, i) => {
          expect(r.credito).toBeGreaterThanOrEqual(d.porRank[i - 1]?.credito ?? 0);
          expect(r.credito % d.escala).toBe(0);
        });
        const k = giro % ps.length;
        const outra = dividirCreditosPo(total, [...ps.slice(k), ...ps.slice(0, k)].reverse());
        for (const p of ps) expect(outra.creditos.get(p.id)).toBe(d.creditos.get(p.id));
      }),
      { numRuns: 500 },
    );
  });
});
