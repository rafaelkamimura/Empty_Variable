// D64: créditos de Pó de Meteorito por run, do registro ao extrato.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SeedService } from "../src/cadastros/seed.service.js";
import { ADMIN_DISCORD_ID, type Contexto, criarApp, ORIGEM } from "./suporte/app-de-teste.js";

/** Personagem, conta e rank da run de aceitação (Betelgeuse 50, 16/12/2026). */
const PARTY = [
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
  ["iSherlott", "rule44", 2],
] as const;

const DROPS = {
  "Pó de Meteorito do Feitiço": 9,
  "Pó de Meteorito do Poder": 6,
  "Pó de Meteorito da Criatividade": 12,
  "Pó de Meteorito da Concentração": 11,
  "Pó de Meteorito da Sabedoria": 11,
  "Pó de Meteorito da Estâmina": 5,
};

interface Detalhe {
  status: string;
  totalPo: number | null;
  corrigidaPorRunId: string | null;
  participacoes: {
    rank: number;
    pontosGerados: number;
    creditoPo: number;
    personagem: { nome: string };
    jogador: { apelido: string };
  }[];
  drops: { precoUnitario: number | null; quantidade: number; item: { nome: string } }[];
  lancamentos: { tipo: string; valor: number; jogador: { apelido: string } }[];
}

const soma = (valores: number[]) => valores.reduce((a, b) => a + b, 0);

describe("Créditos dos pós por run (D64)", () => {
  let ctx: Contexto;
  let admin: string;
  let item: Record<string, string>;
  let funcaoDoRank: Map<number, string>;
  const personagem: Record<string, string> = {};
  const jogador: Record<string, string> = {};

  const post = (url: string, corpo: object) =>
    ctx.http().post(url).set("Cookie", admin).set("Origin", ORIGEM).send(corpo);
  const detalhe = async (id: string) =>
    (await ctx.http().get(`/api/runs/${id}`).set("Cookie", admin).expect(200)).body as Detalhe;
  const extrato = async (apelido: string) =>
    (await ctx.http().get(`/api/extrato/${jogador[apelido]!}`).set("Cookie", admin).expect(200)).body as {
      saldo: number;
      lancamentos: { tipo: string; valor: number; run: { id: string } | null }[];
    };
  const drops = (d: Record<string, number>) =>
    Object.entries(d).map(([nome, quantidade]) => ({ itemId: item[nome]!, quantidade }));
  const parte = (nome: string, rank: number, fracaoCentesimos = 100) => ({
    personagemId: personagem[nome]!,
    funcaoId: funcaoDoRank.get(rank)!,
    fracaoCentesimos,
  });
  const run = (extra: object = {}) => ({
    data: "2026-12-16",
    chefe: "BETELGEUSE_50",
    status: "CONCLUIDA",
    participantes: PARTY.map(([nome, , rank]) => parte(nome, rank)),
    drops: drops(DROPS),
    ...extra,
  });
  const registrar = async (corpo: object) =>
    ((await post("/api/runs", corpo).expect(201)).body as { runId: string }).runId;
  const semGravar = async () => {
    expect(await ctx.prisma.run.count()).toBe(0);
    expect(await ctx.prisma.lancamentoPontos.count()).toBe(0);
  };

  beforeAll(async () => {
    ctx = await criarApp();
  });
  afterAll(async () => {
    await ctx.fechar();
  });
  beforeEach(async () => {
    await ctx.limparBanco();
    await ctx.app.get(SeedService).aplicar();
    admin = await ctx.login(ADMIN_DISCORD_ID, "admin");
    for (const apelido of new Set(PARTY.map(([, conta]) => conta))) {
      const j = await ctx.prisma.jogador.create({
        data: {
          apelido,
          personagens: { create: PARTY.filter((p) => p[1] === apelido).map(([nome]) => ({ nome })) },
        },
        include: { personagens: true },
      });
      jogador[apelido] = j.id;
      for (const p of j.personagens) personagem[p.nome] = p.id;
    }
    item = Object.fromEntries((await ctx.prisma.itemCatalogo.findMany()).map((i) => [i.nome, i.id]));
    funcaoDoRank = new Map((await ctx.prisma.funcaoClasse.findMany()).map((f) => [f.rank, f.id]));
  });

  it("aceitação: 12 personagens, 11 contas, 3.600 pontos da Torre e 144.600 créditos", async () => {
    const id = await registrar(run({ totalPoPrevisto: 144_600 }));
    const d = await detalhe(id);

    expect(d.totalPo).toBe(144_600);
    expect(soma(d.drops.map((x) => x.quantidade))).toBe(54);
    expect(d.participacoes).toHaveLength(12);
    expect(new Set(d.participacoes.map((p) => p.jogador.apelido)).size).toBe(11);
    expect(soma(d.participacoes.map((p) => p.rank))).toBe(36);
    expect(soma(d.participacoes.map((p) => p.pontosGerados))).toBe(3_600);
    expect(soma(d.participacoes.map((p) => p.creditoPo))).toBe(144_600);
    const esperado: Record<number, [number, number]> = {
      5: [450, 20_100],
      4: [375, 16_000],
      3: [300, 12_100],
      2: [225, 8_000],
    };
    for (const p of d.participacoes) expect([p.pontosGerados, p.creditoPo]).toEqual(esperado[p.rank]);

    const conta = await extrato("mesugaki_uohhh");
    const porTipo = (tipo: string) =>
      soma(conta.lancamentos.filter((l) => l.tipo === tipo).map((l) => l.valor));
    expect([porTipo("PARTICIPACAO"), porTipo("CREDITO_PO"), conta.saldo]).toEqual([525, 20_100, 20_625]);

    // Registro, lançamentos e extratos dizem o mesmo número.
    const saldos = await Promise.all(Object.keys(jogador).map(async (a) => (await extrato(a)).saldo));
    expect(soma(saldos)).toBe(148_200);
    expect(soma(d.lancamentos.map((l) => l.valor))).toBe(148_200);
  });

  it("a ordem dos participantes não muda os créditos", async () => {
    const corpo = run();
    const d = await detalhe(await registrar({ ...corpo, participantes: [...corpo.participantes].reverse() }));
    expect(Object.fromEntries(d.participacoes.map((p) => [p.rank, p.creditoPo]))).toEqual({
      2: 8_000,
      3: 12_100,
      4: 16_000,
      5: 20_100,
    });
  });

  it("sem drops, ou só com fragmentos e pó comum, não há crédito e os pontos da Torre não mudam", async () => {
    const semDrops = await detalhe(await registrar(run({ drops: [] })));
    const fragmentos = await detalhe(
      await registrar(run({ drops: drops({ "Fragmento de Meteorito": 300, "Pó de Meteorito": 40 }) })),
    );
    for (const d of [semDrops, fragmentos]) {
      expect(d.totalPo).toBe(0);
      expect(soma(d.participacoes.map((p) => p.pontosGerados))).toBe(3_600);
      expect(d.lancamentos.some((l) => l.tipo === "CREDITO_PO")).toBe(false);
    }
    expect(fragmentos.drops.every((x) => x.precoUnitario === null)).toBe(true);
  });

  it("os empréstimos dividem só os pontos da Torre", async () => {
    const [primeiro, ...resto] = run().participantes;
    const emprestimos = [
      { credorJogadorId: jogador["nagawa"], categoria: "ESSENCIAL", itemDescricao: "Arma" },
    ];
    await registrar(run({ participantes: [{ ...primeiro, emprestimos }, ...resto] }));
    expect((await extrato("npviepi")).saldo).toBe(360 + 20_100);
    expect((await extrato("nagawa")).saldo).toBe(540 + 20_100);
  });

  it("registrar a mesma run de novo é recusado, também em outra ordem e em envios simultâneos", async () => {
    const corpo = run();
    const simultaneos = await Promise.all([post("/api/runs", corpo), post("/api/runs", corpo)]);
    expect(simultaneos.map((r) => r.status).sort()).toEqual([201, 409]);
    const outra = await post("/api/runs", {
      ...corpo,
      participantes: [...corpo.participantes].reverse(),
    }).expect(409);
    expect((outra.body as { message: string }).message).toContain("já foi registrada");
    expect(await ctx.prisma.run.count()).toBe(1);
    expect((await extrato("nagawa")).saldo).toBe(20_550);
  });

  it("outro dia, outro encontro ou outra party não são a mesma run", async () => {
    await registrar(run());
    await registrar(run({ data: "2026-12-19" }));
    await registrar(run({ chefe: "BETELGEUSE_75" }));
    await registrar(run({ participantes: run().participantes.slice(1) }));
    expect(await ctx.prisma.run.count()).toBe(4);
  });

  it("o banco recusa um segundo crédito para a mesma participação", async () => {
    const id = await registrar(run());
    const l = await ctx.prisma.lancamentoPontos.findFirstOrThrow({
      where: { runId: id, tipo: "CREDITO_PO" },
    });
    await expect(
      ctx.prisma.lancamentoPontos.create({
        data: {
          jogadorId: l.jogadorId,
          valor: l.valor,
          tipo: "CREDITO_PO",
          criadoPorId: l.criadoPorId,
          runId: id,
          participacaoId: l.participacaoId,
        },
      }),
    ).rejects.toThrow(/Unique constraint/);
  });

  describe("preços", () => {
    const definirPreco = (nome: string, precoPontos: number | null) =>
      post("/api/loja/precos", { itemId: item[nome], precoPontos }).expect(201);

    it("usa o preço do catálogo, grava-o no drop e não recalcula quando ele muda; a correção o mantém", async () => {
      await definirPreco("Pó de Meteorito da Estâmina", 300);
      const corpo = run({ drops: drops({ "Pó de Meteorito da Estâmina": 12 }) });
      const id = await registrar(corpo);
      await definirPreco("Pó de Meteorito da Estâmina", 900);
      expect(await detalhe(id)).toMatchObject({ totalPo: 3_600, drops: [{ precoUnitario: 300 }] });

      const r = await post(`/api/runs/${id}/corrigir`, {
        motivo: "Eram 24",
        run: { ...corpo, drops: drops({ "Pó de Meteorito da Estâmina": 24 }) },
      }).expect(201);
      const nova = await detalhe((r.body as { runId: string }).runId);
      expect(nova).toMatchObject({ totalPo: 7_200, drops: [{ precoUnitario: 300 }] });
    });

    it("fora da loja (preço nulo), vale o preço de referência", async () => {
      await definirPreco("Pó de Meteorito do Feitiço", 9_000);
      await definirPreco("Pó de Meteorito do Feitiço", null);
      const d = await detalhe(await registrar(run({ drops: drops({ "Pó de Meteorito do Feitiço": 9 }) })));
      expect(d.totalPo).toBe(72_000);
    });

    it("se o preço mudou depois da revisão, recusa em vez de gravar outro valor", async () => {
      await definirPreco("Pó de Meteorito do Feitiço", 9_000);
      const r = await post("/api/runs", run({ totalPoPrevisto: 144_600 })).expect(409);
      expect((r.body as { message: string }).message).toContain("mudou desde a revisão");
      await semGravar();
    });
  });

  describe("bloqueios", () => {
    it("pós sem ninguém elegível: 422 e nada gravado", async () => {
      const participantes = PARTY.map(([nome, , rank]) => parte(nome, rank, 0));
      const r = await post("/api/runs", run({ participantes })).expect(422);
      expect((r.body as { codigo: string }).codigo).toBe("PO_SEM_PARTICIPANTE");
      await semGravar();
    });

    it("soma que nem em unidades fecha: pede decisão, e a escolhida recebe a diferença", async () => {
      // Sete do rank 3 e 1.000 pontos: 7 × 142 = 994, sobram 6.
      const participantes = PARTY.slice(0, 7).map(([nome]) => parte(nome, 3));
      const corpo = run({ participantes, drops: drops({ "Pó de Meteorito da Estâmina": 10 }) });
      const r = await post("/api/runs", corpo).expect(422);
      expect(r.body).toMatchObject({ codigo: "DIFERENCA_PO_SEM_DESTINO" });
      await post("/api/runs", { ...corpo, destinoDiferencaPo: personagem["iSherlott"] }).expect(422);
      await semGravar();

      const d = await detalhe(await registrar({ ...corpo, destinoDiferencaPo: personagem["nag_wa"] }));
      const creditos = Object.fromEntries(d.participacoes.map((p) => [p.personagem.nome, p.creditoPo]));
      expect(creditos["nag_wa"]).toBe(148);
      expect(creditos["Nanatty"]).toBe(142);
      expect(soma(Object.values(creditos))).toBe(1_000);
    });
  });

  describe("correção (US-07)", () => {
    const corrigir = async (id: string, corpo: object) =>
      (
        (await post(`/api/runs/${id}/corrigir`, { motivo: "Teste", run: corpo }).expect(201)).body as {
          runId: string;
        }
      ).runId;

    it("estorna o crédito anterior e lança o novo; quem saiu fica com zero", async () => {
      const id = await registrar(run());
      const nova = await corrigir(id, run({ participantes: run().participantes.slice(1) }));
      const original = await detalhe(id);
      expect(original.status).toBe("ESTORNADA");
      expect(soma(original.lancamentos.map((l) => l.valor))).toBe(0);
      expect((await extrato("npviepi")).saldo).toBe(0);
      expect((await detalhe(nova)).totalPo).toBe(144_600);
      const creditos = await ctx.prisma.lancamentoPontos.aggregate({
        where: { participacao: { runId: { in: [id, nova] } } },
        _sum: { valor: true },
      });
      expect(creditos._sum.valor).toBe(144_600 + 3_150);
    });

    it("tirar os pós na correção devolve todo o crédito", async () => {
      const id = await registrar(run());
      await corrigir(id, run({ drops: [] }));
      expect((await extrato("nagawa")).saldo).toBe(450);
    });

    it("run de antes da regra só ganha créditos na correção quando o gestor pede", async () => {
      const id = await registrar(run({ drops: [] }));
      await ctx.prisma.run.update({ where: { id }, data: { totalPo: null } });
      const semPedir = await corrigir(id, run());
      expect((await detalhe(semPedir)).totalPo).toBeNull();
      expect((await extrato("nagawa")).saldo).toBe(450);
      const pedindo = await corrigir(semPedir, run({ gerarCreditoPo: true }));
      expect((await detalhe(pedindo)).totalPo).toBe(144_600);
      expect((await extrato("nagawa")).saldo).toBe(20_550);
    });
  });
});
