// PATCH /api/gestao/grupos/:id: a escala e, depois da criação, a composição (tipo, classe e importância).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_DISCORD_ID, type Contexto, criarApp, ORIGEM } from "./suporte/app-de-teste.js";

const HORA = 60 * 60 * 1000;

type VagaTeste = {
  tipo: "OBRIGATORIA" | "SECUNDARIA" | "LIVRE";
  classeId: string | null;
  importancia: number | null;
  personagemId: string | null;
};

const livre = (): VagaTeste => ({ tipo: "LIVRE", classeId: null, importancia: null, personagemId: null });

function vagasCom(primeira: VagaTeste): VagaTeste[] {
  return [primeira, ...Array.from({ length: 11 }, livre)];
}

const composicao = (vagas: VagaTeste[]) =>
  vagas.map(({ tipo, classeId, importancia }) => ({ tipo, classeId, importancia }));
const ocupacao = (vagas: VagaTeste[]) => vagas.map((vaga) => vaga.personagemId);

describe("Gestão: composição de um grupo agendado", () => {
  let ctx: Contexto;
  let admin: string;
  let ninjaId: string;
  let magusId: string;
  let personagemNinjaId: string;
  let grupoId: string;
  let salvas: VagaTeste[];

  const salvar = (corpo: object, id = grupoId) =>
    ctx.http().patch(`/api/gestao/grupos/${id}`).set("Cookie", admin).set("Origin", ORIGEM).send(corpo);
  const vagasNoBanco = async () =>
    (await ctx.prisma.grupoInstancia.findUniqueOrThrow({ where: { id: grupoId } })).vagas as VagaTeste[];

  beforeAll(async () => {
    ctx = await criarApp();
  });
  afterAll(async () => {
    await ctx.fechar();
  });
  beforeEach(async () => {
    await ctx.limparBanco();
    admin = await ctx.login(ADMIN_DISCORD_ID, "admin");
    const usuario = await ctx.prisma.usuario.findUniqueOrThrow({ where: { discordId: ADMIN_DISCORD_ID } });
    ninjaId = (await ctx.prisma.classe.create({ data: { nomeOficial: "Ninja" } })).id;
    magusId = (await ctx.prisma.classe.create({ data: { nomeOficial: "Magus" } })).id;
    const instancia = await ctx.prisma.instancia.create({ data: { nome: "Torre sem Fim", ativa: true } });
    const jogador = await ctx.prisma.jogador.create({ data: { apelido: "Admin", usuarioId: usuario.id } });
    personagemNinjaId = (
      await ctx.prisma.personagem.create({
        data: { nome: "Admin-Ninja", jogadorId: jogador.id, classeId: ninjaId },
      })
    ).id;
    salvas = vagasCom({ tipo: "OBRIGATORIA", classeId: ninjaId, importancia: 1, personagemId: null });
    grupoId = (
      await ctx.prisma.grupoInstancia.create({
        data: {
          instanciaId: instancia.id,
          agendadoEm: new Date(Date.now() + 2 * HORA),
          criadoPorId: usuario.id,
          vagas: salvas,
        },
      })
    ).id;
  });

  it("troca a classe, o tipo e a importância de uma vaga depois da criação", async () => {
    const novas = vagasCom({ tipo: "SECUNDARIA", classeId: magusId, importancia: 4, personagemId: null });
    novas[1] = { tipo: "OBRIGATORIA", classeId: ninjaId, importancia: 5, personagemId: null };

    await salvar({
      vagas: novas,
      fechar: false,
      ocupacaoAnterior: ocupacao(salvas),
      composicaoAnterior: composicao(salvas),
    }).expect(200);

    expect(await vagasNoBanco()).toEqual(novas);
  });

  it("recusa a troca quando a tela partiu de uma composição que já não é a salva", async () => {
    const vistas = vagasCom({ tipo: "OBRIGATORIA", classeId: magusId, importancia: 1, personagemId: null });
    const novas = vagasCom(livre());

    const res = await salvar({
      vagas: novas,
      fechar: false,
      ocupacaoAnterior: ocupacao(salvas),
      composicaoAnterior: composicao(vistas),
    }).expect(409);

    expect((res.body as { message: string }).message).toContain("composição do grupo mudou");
    expect(await vagasNoBanco()).toEqual(salvas);
  });

  it("sem composicaoAnterior, a escala ainda salva e a composição não muda", async () => {
    const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
    await salvar({ vagas: escaladas, fechar: false, ocupacaoAnterior: ocupacao(salvas) }).expect(200);
    expect(await vagasNoBanco()).toEqual(escaladas);

    const trocadas = vagasCom({ tipo: "LIVRE", classeId: null, importancia: null, personagemId: null });
    await salvar({ vagas: trocadas, fechar: false, ocupacaoAnterior: ocupacao(escaladas) }).expect(409);
    expect(await vagasNoBanco()).toEqual(escaladas);
  });

  it("recusa trocar a classe de uma vaga ocupada por um personagem de outra classe", async () => {
    const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
    await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { vagas: escaladas } });

    await salvar({
      vagas: vagasCom({ ...escaladas[0]!, classeId: magusId }),
      fechar: false,
      ocupacaoAnterior: ocupacao(escaladas),
      composicaoAnterior: composicao(escaladas),
    }).expect(400);

    expect(await vagasNoBanco()).toEqual(escaladas);
  });

  it("vaga que passa a ser livre mantém quem já estava nela", async () => {
    const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
    await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { vagas: escaladas } });
    const novas = vagasCom({ ...livre(), personagemId: personagemNinjaId });

    await salvar({
      vagas: novas,
      fechar: false,
      ocupacaoAnterior: ocupacao(escaladas),
      composicaoAnterior: composicao(escaladas),
    }).expect(200);

    expect(await vagasNoBanco()).toEqual(novas);
  });

  it("grupo fechado não aceita mais mudança na composição", async () => {
    await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { fechadoEm: new Date() } });

    await salvar({
      vagas: vagasCom(livre()),
      fechar: false,
      ocupacaoAnterior: ocupacao(salvas),
      composicaoAnterior: composicao(salvas),
    }).expect(409);

    expect(await vagasNoBanco()).toEqual(salvas);
  });
});
