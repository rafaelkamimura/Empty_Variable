import { CONFIG_V1 } from "@betel/scoring";
import type { Classe, ItemCatalogo } from "../../../shared/dominio/cadastros";
import { contasDaRun } from "./contas-run";
import type { DetalheRun } from "./detalhe-run.modelos";
import { calcularPrevia, montarCorpo } from "./previa-run";
import { regraPoDaCorrecao } from "./previa-po";
import { type Catalogos, novoParticipante, novoRascunho, type RascunhoRun } from "./runs.modelos";
import { torre } from "./runs.modelos.spec";

const item = (id: string, nome: string, idJogo: number, precoVigente: number | null = null) =>
  ({ id, nome, idJogo, precoVigente, ativo: true }) as ItemCatalogo;

/** Personagem, conta e rank da run de aceitação (Betelgeuse 50, 16/12/2026). */
const PARTY: readonly [string, string, number][] = [
  ["iSherlott", "rule44", 2],
  ["Alicia Dominica", "npviepi", 5],
  ["nag_wa", "nagawa", 5],
  ["MamameubruxoXD", "feehz", 4],
  ["HalJorda", "haljordan", 3],
  ["Jack the Ripper", "jack", 3],
  ["Nanatty", "mesugaki_uohhh", 3],
  ["Maria Magia", "gabismon", 3],
  ["Amilyn", "mesugaki_uohhh", 2],
  ["Hibern", "kurolho", 2],
  ["Buddha Quimico", "doomz", 2],
  ["Mimi Pearlbaton ~", "bellf1r3", 2],
];

/** Uma classe por rank, com a função padrão nesse rank. */
const classes = [1, 2, 3, 4, 5].map((rank): Classe => ({
  id: `c-${rank}`,
  nomeOficial: `Classe ${rank}`,
  apelidoGrupo: null,
  ativa: true,
  funcoes: [{ id: `f-${rank}`, nome: "Padrão", rank, padrao: true }],
}));

export const catPo: Catalogos = {
  classes,
  instancias: [torre],
  jogadores: [...new Set(PARTY.map(([, conta]) => conta))].map((apelido) => ({
    id: `j-${apelido}`,
    apelido,
    personagens: PARTY.filter((p) => p[1] === apelido).map(([nome]) => ({
      id: `p-${nome}`,
      nome,
      ativo: true,
    })),
  })),
  itens: [
    item("fei", "Pó de Meteorito do Feitiço", 1000402, 8_000),
    item("pod", "Pó de Meteorito do Poder", 1000398, 5_000),
    item("crv", "Pó de Meteorito da Criatividade", 1000401, 2_500),
    item("con", "Pó de Meteorito da Concentração", 1000400, 800),
    item("sab", "Pó de Meteorito da Sabedoria", 1000403, 300),
    item("sta", "Pó de Meteorito da Estâmina", 1000399),
    item("frag", "Fragmento de Meteorito", 1000373, 50),
  ],
};

const drop = (itemId: string, quantidade: number) => ({ chave: itemId, itemId, quantidade });

export function runDeAceitacao(parcial: Partial<RascunhoRun> = {}): RascunhoRun {
  return {
    ...novoRascunho("i-torre", "e-b50"),
    data: "2026-12-16",
    participantes: PARTY.map(([nome, , rank]) => ({
      ...novoParticipante(),
      personagemId: `p-${nome}`,
      classeId: `c-${rank}`,
    })),
    drops: [
      drop("fei", 9),
      drop("pod", 6),
      drop("crv", 12),
      drop("con", 11),
      drop("sab", 11),
      drop("sta", 5),
    ],
    ...parcial,
  };
}
const previa = (r: RascunhoRun) => calcularPrevia(r, CONFIG_V1, catPo);

describe("Prévia dos créditos dos pós (D64)", () => {
  it("aceitação: pontos da Torre e créditos por personagem e por conta, na ordem pedida", () => {
    const pv = previa(runDeAceitacao());
    expect([pv.total, pv.po.total, pv.linhas.length, pv.contas.length]).toEqual([3_600, 144_600, 12, 11]);
    const porRank = new Map(pv.linhas.map((l) => [l.rank, [l.pontos, l.creditoPo]]));
    expect([5, 4, 3, 2].map((r) => porRank.get(r))).toEqual([
      [450, 20_100],
      [375, 16_000],
      [300, 12_100],
      [225, 8_000],
    ]);
    expect(pv.contas.map((c) => [c.jogador, c.participacao, c.creditoPo])).toEqual([
      ["mesugaki_uohhh", 525, 20_100],
      ["nagawa", 450, 20_100],
      ["npviepi", 450, 20_100],
      ["feehz", 375, 16_000],
      ["gabismon", 300, 12_100],
      ["haljordan", 300, 12_100],
      ["jack", 300, 12_100],
      ["bellf1r3", 225, 8_000],
      ["doomz", 225, 8_000],
      ["kurolho", 225, 8_000],
      ["rule44", 225, 8_000],
    ]);
    expect(pv.contas[0]?.personagens).toEqual(["Nanatty", "Amilyn"]);
  });

  it("sem drops ou só com fragmentos não há pó nem crédito", () => {
    for (const drops of [[], [drop("frag", 300)]]) {
      const pv = previa(runDeAceitacao({ drops }));
      expect([pv.total, pv.po.total, pv.po.pos.length, pv.contas[0]?.creditoPo]).toEqual([3_600, 0, 0, 0]);
    }
  });

  it("ninguém elegível vira erro da prévia", () => {
    const r = runDeAceitacao();
    const pv = previa({ ...r, participantes: r.participantes.map((p) => ({ ...p, fracaoCentesimos: 0 })) });
    expect(pv.po.erro).toContain("nenhum personagem com participação");
  });

  it("diferença: pede a decisão e, com ela, fecha a soma e vai no corpo", () => {
    const r = runDeAceitacao({
      participantes: runDeAceitacao()
        .participantes.slice(0, 7)
        .map((p) => ({ ...p, classeId: "c-3" })),
      drops: [drop("sta", 10)],
    });
    const aberta = previa(r).po;
    expect([aberta.diferenca, aberta.pedeDecisao, aberta.candidatos.length]).toEqual([6, true, 7]);
    const decidida = { ...r, destinoDiferencaPo: "p-nag_wa" };
    const po = previa(decidida).po;
    expect([po.diferenca, po.creditos.get("p-nag_wa"), po.creditos.get("p-Nanatty")]).toEqual([0, 148, 142]);
    expect(montarCorpo(decidida, catPo, po)).toEqual(
      jasmine.objectContaining({ totalPoPrevisto: 1_000, destinoDiferencaPo: "p-nag_wa" }),
    );
  });

  it("correção: mantém o preço gravado; run de antes da regra só gera crédito quando pedido", () => {
    const gravada = { item: { id: "sta", nome: "" }, precoUnitario: 300 } as DetalheRun["drops"][number];
    const r = runDeAceitacao({ drops: [drop("sta", 12)] });
    const com = regraPoDaCorrecao({ totalPo: 3_600, drops: [gravada] });
    expect(calcularPrevia(r, CONFIG_V1, catPo, com).po.total).toBe(3_600);

    const antiga = regraPoDaCorrecao({ totalPo: null, drops: [{ ...gravada, precoUnitario: null }] });
    const semPedir = calcularPrevia(r, CONFIG_V1, catPo, antiga).po;
    expect([semPedir.antesDaRegra, semPedir.total]).toEqual([true, 0]);
    const pedindo = { ...r, gerarCreditoPo: true };
    const po = calcularPrevia(pedindo, CONFIG_V1, catPo, antiga).po;
    expect(po.total).toBe(1_200);
    expect(montarCorpo(pedindo, catPo, po).gerarCreditoPo).toBeTrue();
  });

  it("detalhe: agrupa o que foi gravado do mesmo jeito que a revisão, com as parcelas", () => {
    const p = (id: string, jogador: string, pontosGerados: number, creditoPo: number, emprestado = 0) =>
      ({
        personagem: { id, nome: id },
        jogador: { id: jogador, apelido: jogador },
        pontosGerados,
        creditoPo,
        emprestimos: emprestado === 0 ? [] : [{ credor: { id: "x", apelido: "x" }, pontos: emprestado }],
      }) as unknown as DetalheRun["participacoes"][number];
    expect(contasDaRun([p("A1", "a", 300, 100), p("B1", "b", 400, 200, 40), p("A2", "a", 225, 100)])).toEqual(
      [
        { jogadorId: "a", jogador: "a", personagens: ["A1", "A2"], participacao: 525, creditoPo: 200 },
        { jogadorId: "b", jogador: "b", personagens: ["B1"], participacao: 360, creditoPo: 200 },
        { jogadorId: "x", jogador: "x", personagens: [], participacao: 40, creditoPo: 0 },
      ],
    );
  });
});
