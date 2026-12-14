// Gestão dos grupos: PATCH /api/gestao/grupos/:id (a escala e, depois da criação, a composição: tipo,
// classe e importância), POST /api/gestao/grupos/:id/cancelar, POST /api/gestao/grupos/:id/reagendar e
// GET /api/gestao/grupos/:id/escalados. GET /api/gestao/grupos/modelo monta um grupo novo a partir de
// um grupo que já aconteceu (a partir de uma run, o teste está em runs.test.ts).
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

describe("Gestão: composição e cancelamento de um grupo agendado", () => {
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

  it("cancelar: o grupo fica na lista da gestão como cancelado e sai da agenda dos membros", async () => {
    const cancelar = () =>
      ctx.http().post(`/api/gestao/grupos/${grupoId}/cancelar`).set("Cookie", admin).set("Origin", ORIGEM);
    const agenda = async () =>
      (await ctx.http().get("/api/instancias-programadas").set("Cookie", admin).expect(200)).body as {
        grupos: { id: string }[];
      };
    expect((await agenda()).grupos.map((g) => g.id)).toEqual([grupoId]);

    const res = await cancelar().expect(201);

    expect((res.body as { canceladoEm: string | null }).canceladoEm).not.toBeNull();
    expect((await agenda()).grupos).toEqual([]);
    const lista = (await ctx.http().get("/api/gestao/grupos").set("Cookie", admin).expect(200)).body as {
      id: string;
      canceladoEm: string | null;
    }[];
    expect(lista.map((g) => [g.id, g.canceladoEm !== null])).toEqual([[grupoId, true]]);
    expect(await vagasNoBanco()).toEqual(salvas);
    // Cancelar de novo, escalar ou se inscrever: nada disso passa.
    await cancelar().expect(409);
    await salvar({ vagas: salvas, fechar: false, ocupacaoAnterior: ocupacao(salvas) }).expect(409);
    await ctx
      .http()
      .post(`/api/instancias-programadas/${grupoId}/participar`)
      .set("Cookie", admin)
      .set("Origin", ORIGEM)
      .send({ vaga: 2, personagemId: personagemNinjaId })
      .expect(409);
  });

  it("cancelar: vale para grupo já fechado, só para a gestão, e 404 para grupo que não existe", async () => {
    await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { fechadoEm: new Date() } });
    const membro = await ctx.login("700000000000000202", "membro");
    const rota = `/api/gestao/grupos/${grupoId}/cancelar`;

    await ctx.http().post(rota).set("Cookie", membro).set("Origin", ORIGEM).expect(403);
    await ctx
      .http()
      .post("/api/gestao/grupos/0b8e6a1c-0000-4000-8000-000000000000/cancelar")
      .set("Cookie", admin)
      .set("Origin", ORIGEM)
      .expect(404);
    await ctx.http().post(rota).set("Cookie", admin).set("Origin", ORIGEM).expect(201);
  });

  it("a gestão escala dois personagens do mesmo jogador; o membro não entra com o segundo", async () => {
    const jogador = await ctx.prisma.jogador.findFirstOrThrow({ where: { apelido: "Admin" } });
    const personagemMagusId = (
      await ctx.prisma.personagem.create({
        data: { nome: "Admin-Magus", jogadorId: jogador.id, classeId: magusId },
      })
    ).id;
    const participar = (vaga: number, personagemId: string) =>
      ctx
        .http()
        .post(`/api/instancias-programadas/${grupoId}/participar`)
        .set("Cookie", admin)
        .set("Origin", ORIGEM)
        .send({ vaga, personagemId });

    await participar(1, personagemNinjaId).expect(201);
    await participar(2, personagemMagusId).expect(409);
    const comUm = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
    expect(await vagasNoBanco()).toEqual(comUm);

    const comDois = [...comUm];
    comDois[1] = { ...livre(), personagemId: personagemMagusId };
    await salvar({ vagas: comDois, fechar: true, ocupacaoAnterior: ocupacao(comUm) }).expect(200);

    expect(await vagasNoBanco()).toEqual(comDois);
  });

  it("recusa o mesmo personagem em duas vagas", async () => {
    const repetidas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
    repetidas[1] = { ...livre(), personagemId: personagemNinjaId };

    const res = await salvar({ vagas: repetidas, fechar: false, ocupacaoAnterior: ocupacao(salvas) }).expect(
      400,
    );

    expect((res.body as { message: string }).message).toContain("mesmo personagem");
    expect(await vagasNoBanco()).toEqual(salvas);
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

  it("escalados: devolve instância, horário e quem está nas vagas com a classe do personagem", async () => {
    const escaladas = vagasCom({ ...livre(), personagemId: personagemNinjaId });
    await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { vagas: escaladas } });
    const membro = await ctx.login("700000000000000204", "membro");
    const rota = `/api/gestao/grupos/${grupoId}/escalados`;

    const res = await ctx.http().get(rota).set("Cookie", admin).expect(200);

    const corpo = res.body as {
      id: string;
      instancia: { nome: string };
      fechadoEm: string | null;
      escalados: { personagemId: string; classeId: string | null }[];
    };
    expect(corpo.id).toBe(grupoId);
    expect(corpo.instancia.nome).toBe("Torre sem Fim");
    expect(corpo.fechadoEm).toBeNull();
    expect(corpo.escalados).toEqual([{ personagemId: personagemNinjaId, classeId: ninjaId }]);
    await ctx.http().get(rota).set("Cookie", membro).expect(403);
    await ctx
      .http()
      .get("/api/gestao/grupos/0b8e6a1c-0000-4000-8000-000000000000/escalados")
      .set("Cookie", admin)
      .expect(404);
  });

  describe("modelo a partir de um grupo", () => {
    type Modelo = {
      origem: { tipo: string; id: string; data: string };
      instancia: { nome: string; ativa: boolean };
      vagas: (VagaTeste & { classe: string | null; personagem: { nome: string; jogador: string } | null })[];
      fora: { nome: string; motivo: string }[];
    };
    const modelo = (consulta: string, cookie = admin) =>
      ctx.http().get(`/api/gestao/grupos/modelo?${consulta}`).set("Cookie", cookie);
    const simples = (vagas: Modelo["vagas"]): VagaTeste[] =>
      vagas.map(({ tipo, classeId, importancia, personagemId }) => ({
        tipo,
        classeId,
        importancia,
        personagemId,
      }));

    it("traz a composição e os escalados de um grupo passado, fechado ou cancelado, prontos para criar outro", async () => {
      const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
      escaladas[1] = { tipo: "SECUNDARIA", classeId: magusId, importancia: 3, personagemId: null };
      await ctx.prisma.grupoInstancia.update({
        where: { id: grupoId },
        data: {
          vagas: escaladas,
          agendadoEm: new Date(Date.now() - HORA),
          fechadoEm: new Date(),
          canceladoEm: new Date(),
        },
      });

      const corpo = (await modelo(`grupo=${grupoId}`).expect(200)).body as Modelo;

      expect(corpo.origem).toEqual(expect.objectContaining({ tipo: "GRUPO", id: grupoId }));
      expect(corpo.instancia).toEqual(expect.objectContaining({ nome: "Torre sem Fim", ativa: true }));
      expect(simples(corpo.vagas)).toEqual(escaladas);
      expect(corpo.vagas[0]).toEqual(
        expect.objectContaining({ classe: "Ninja", personagem: { nome: "Admin-Ninja", jogador: "Admin" } }),
      );
      expect(corpo.vagas[1]).toEqual(expect.objectContaining({ classe: "Magus", personagem: null }));
      expect(corpo.fora).toEqual([]);

      const criado = await ctx
        .http()
        .post("/api/gestao/grupos")
        .set("Cookie", admin)
        .set("Origin", ORIGEM)
        .send({
          instanciaId: (await ctx.prisma.instancia.findFirstOrThrow()).id,
          agendadoEm: new Date(Date.now() + 4 * HORA).toISOString(),
          vagas: simples(corpo.vagas),
        })
        .expect(201);
      expect((criado.body as { id: string; vagas: VagaTeste[] }).vagas).toEqual(escaladas);
      expect((criado.body as { id: string }).id).not.toBe(grupoId);
    });

    it("deixa de fora quem não pode mais ser escalado e solta a reserva de classe desativada", async () => {
      const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
      escaladas[1] = { tipo: "SECUNDARIA", classeId: magusId, importancia: 3, personagemId: null };
      await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { vagas: escaladas } });
      await ctx.prisma.personagem.update({ where: { id: personagemNinjaId }, data: { ativo: false } });
      await ctx.prisma.classe.update({ where: { id: magusId }, data: { ativa: false } });

      const corpo = (await modelo(`grupo=${grupoId}`).expect(200)).body as Modelo;

      expect(corpo.fora).toEqual([{ nome: "Admin-Ninja", motivo: "o personagem está inativo" }]);
      expect(simples(corpo.vagas)[0]).toEqual({ ...salvas[0]!, personagemId: null });
      expect(simples(corpo.vagas)[1]).toEqual(livre());

      await ctx.prisma.personagem.update({
        where: { id: personagemNinjaId },
        data: { ativo: true, classeId: magusId },
      });
      const outra = (await modelo(`grupo=${grupoId}`).expect(200)).body as Modelo;
      expect(outra.fora).toEqual([{ nome: "Admin-Ninja", motivo: "mudou de classe" }]);
    });

    it("só a gestão consulta; pede uma origem só; 404 para grupo que não existe", async () => {
      const membro = await ctx.login("700000000000000205", "membro");

      await modelo(`grupo=${grupoId}`, membro).expect(403);
      await modelo("").expect(400);
      await modelo(`grupo=${grupoId}&run=${grupoId}`).expect(400);
      await modelo("grupo=abc").expect(400);
      await modelo("grupo=0b8e6a1c-0000-4000-8000-000000000000").expect(404);
      await modelo("run=0b8e6a1c-0000-4000-8000-000000000000").expect(404);
    });
  });

  describe("reagendar", () => {
    const reagendar = (agendadoEm: unknown, cookie = admin, id = grupoId) =>
      ctx
        .http()
        .post(`/api/gestao/grupos/${id}/reagendar`)
        .set("Cookie", cookie)
        .set("Origin", ORIGEM)
        .send({ agendadoEm });
    const horarioNoBanco = async () =>
      (await ctx.prisma.grupoInstancia.findUniqueOrThrow({ where: { id: grupoId } })).agendadoEm;

    it("muda a data e hora, mantém as vagas e o grupo segue aberto na agenda dos membros", async () => {
      const escaladas = vagasCom({ ...salvas[0]!, personagemId: personagemNinjaId });
      await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { vagas: escaladas } });
      const novo = new Date(Date.now() + 4 * HORA);
      novo.setMilliseconds(0);

      const res = await reagendar(novo.toISOString()).expect(201);

      expect((res.body as { agendadoEm: string }).agendadoEm).toBe(novo.toISOString());
      expect(await horarioNoBanco()).toEqual(novo);
      expect(await vagasNoBanco()).toEqual(escaladas);
      const agenda = (await ctx.http().get("/api/instancias-programadas").set("Cookie", admin).expect(200))
        .body as { grupos: { id: string; agendadoEm: string }[] };
      expect(agenda.grupos.map((g) => [g.id, g.agendadoEm])).toEqual([[grupoId, novo.toISOString()]]);
    });

    it("aceita o horário com fuso de São Paulo e vale para grupo já fechado", async () => {
      await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { fechadoEm: new Date() } });

      await reagendar("2099-12-06T22:00:00-03:00").expect(201);

      expect((await horarioNoBanco()).toISOString()).toBe("2099-12-07T01:00:00.000Z");
    });

    it("recusa horário passado, sem fuso ou inválido, e o grupo fica como estava", async () => {
      const antes = await horarioNoBanco();

      await reagendar(new Date(Date.now() - HORA).toISOString()).expect(400);
      await reagendar("2099-12-06T22:00").expect(400);
      await reagendar("amanhã-03:00").expect(400);
      await reagendar(undefined).expect(400);

      expect(await horarioNoBanco()).toEqual(antes);
    });

    it("grupo cancelado não é reagendado; só a gestão reagenda; 404 para grupo que não existe", async () => {
      const novo = new Date(Date.now() + 4 * HORA).toISOString();
      const antes = await horarioNoBanco();
      const membro = await ctx.login("700000000000000203", "membro");

      await reagendar(novo, membro).expect(403);
      await reagendar(novo, admin, "0b8e6a1c-0000-4000-8000-000000000000").expect(404);
      await ctx.prisma.grupoInstancia.update({ where: { id: grupoId }, data: { canceladoEm: new Date() } });
      await reagendar(novo).expect(409);

      expect(await horarioNoBanco()).toEqual(antes);
    });
  });
});
