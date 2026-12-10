// Anúncios do admin no Discord: entram na fila de notificações como aviso de canal (ANUNCIO) e o
// nag4eyes os publica no canal de anúncios.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ADMIN_DISCORD_ID,
  type Contexto,
  criarApp,
  ORIGEM,
  TOKEN_INTEGRACAO,
} from "./suporte/app-de-teste.js";

const ANUNCIO = { titulo: "Pontos zerados", mensagem: "Os pontos foram refeitos.", mencionarTodos: true };

describe("Anúncios no Discord", () => {
  let ctx: Contexto;
  let admin: string;

  const publicar = (corpo: object, cookie = admin) =>
    ctx.http().post("/api/admin/anuncios").set("Cookie", cookie).set("Origin", ORIGEM).send(corpo);
  const listar = (cookie = admin) => ctx.http().get("/api/admin/anuncios").set("Cookie", cookie);
  const integracao = (url: string, corpo?: object) =>
    ctx
      .http()
      .post(`/api/integracao/notificacoes/${url}`)
      .set("Authorization", `Bearer ${TOKEN_INTEGRACAO}`)
      .send(corpo);

  beforeAll(async () => {
    ctx = await criarApp({ tokenIntegracao: TOKEN_INTEGRACAO });
  });
  afterAll(async () => {
    await ctx.fechar();
  });
  beforeEach(async () => {
    await ctx.limparBanco();
    admin = await ctx.login(ADMIN_DISCORD_ID, "admin");
  });

  it("publicar grava o aviso de canal, com o autor, e registra na auditoria", async () => {
    const mensagem = "Primeira linha.  \r\n\r\n\r\n\r\n**Segunda** linha.\n";
    const r = await publicar({ ...ANUNCIO, titulo: "  Pontos   zerados ", mensagem }).expect(201);

    const gravadas = await ctx.prisma.notificacao.findMany();
    expect(gravadas).toHaveLength(1);
    expect(gravadas[0]).toEqual(expect.objectContaining({ id: r.body.id, discordId: null, tipo: "ANUNCIO" }));
    expect(gravadas[0]?.dados).toEqual({
      titulo: "Pontos zerados",
      mensagem: "Primeira linha.\n\n**Segunda** linha.",
      mencionarTodos: true,
      autor: "admin",
      autorDiscordId: ADMIN_DISCORD_ID,
    });

    const auditoria = await ctx.prisma.auditoria.findMany({ where: { acao: "ANUNCIO_PUBLICADO" } });
    expect(auditoria).toHaveLength(1);
    expect(auditoria[0]).toEqual(expect.objectContaining({ entidade: "notificacao", entidadeId: r.body.id }));
  });

  it("o nag4eyes recebe o anúncio no lote e a lista mostra o desfecho confirmado", async () => {
    const { body } = await publicar({ ...ANUNCIO, mencionarTodos: false }).expect(201);
    expect((await listar().expect(200)).body).toEqual([
      expect.objectContaining({
        id: body.id,
        titulo: ANUNCIO.titulo,
        mensagem: ANUNCIO.mensagem,
        mencionarTodos: false,
        autor: "admin",
        status: "PENDENTE",
        motivoFalha: null,
        confirmadaEm: null,
      }),
    ]);

    expect((await listar().expect(200)).body[0]).not.toHaveProperty("autorDiscordId");

    const lote = await integracao("reservar").expect(200);
    expect(lote.body.notificacoes).toEqual([
      expect.objectContaining({ id: body.id, discordId: null, tipo: "ANUNCIO", tentativa: 1 }),
    ]);
    await integracao("confirmar", {
      resultados: [{ id: body.id, status: "FALHOU", motivo: "canal não encontrado" }],
    }).expect(200);

    const [anuncio] = (await listar().expect(200)).body;
    expect(anuncio).toEqual(
      expect.objectContaining({ status: "FALHOU", motivoFalha: "canal não encontrado" }),
    );
    expect(anuncio.confirmadaEm).toEqual(expect.any(String));
  });

  it("a lista traz os mais recentes primeiro e só anúncios", async () => {
    await ctx.prisma.notificacao.create({ data: { discordId: null, tipo: "PATCH_CLIENTE", dados: {} } });
    await publicar({ ...ANUNCIO, titulo: "Primeiro" }).expect(201);
    await publicar({ ...ANUNCIO, titulo: "Segundo" }).expect(201);
    const { body } = await listar().expect(200);
    expect(body.map((a: { titulo: string }) => a.titulo)).toEqual(["Segundo", "Primeiro"]);
  });

  it("recusa título ou mensagem fora do limite e mencionarTodos que não é booleano", async () => {
    await publicar({ ...ANUNCIO, titulo: "ab" }).expect(400);
    await publicar({ ...ANUNCIO, titulo: "x".repeat(101) }).expect(400);
    await publicar({ ...ANUNCIO, mensagem: " \n " }).expect(400);
    await publicar({ ...ANUNCIO, mensagem: "x".repeat(2001) }).expect(400);
    await publicar({ ...ANUNCIO, mencionarTodos: "sim" }).expect(400);
    await publicar({ titulo: ANUNCIO.titulo, mensagem: ANUNCIO.mensagem }).expect(400);
    expect(await ctx.prisma.notificacao.count()).toBe(0);
  });

  it("só o admin publica e lista", async () => {
    const membro = await ctx.login("9001", "ana");
    await publicar(ANUNCIO, membro).expect(403);
    await listar(membro).expect(403);
    const gestor = await ctx.login("9002", "gil");
    await ctx.prisma.usuario.update({ where: { discordId: "9002" }, data: { papel: "GESTOR" } });
    await publicar(ANUNCIO, gestor).expect(403);
    await ctx.http().get("/api/admin/anuncios").expect(401);
    expect(await ctx.prisma.notificacao.count()).toBe(0);
  });
});

describe("Anúncios com a integração desligada", () => {
  let ctx: Contexto;

  beforeAll(async () => {
    ctx = await criarApp();
  });
  afterAll(async () => {
    await ctx.fechar();
  });

  it("recusa publicar, porque ninguém buscaria o anúncio", async () => {
    await ctx.limparBanco();
    const admin = await ctx.login(ADMIN_DISCORD_ID, "admin");
    const r = await ctx
      .http()
      .post("/api/admin/anuncios")
      .set("Cookie", admin)
      .set("Origin", ORIGEM)
      .send(ANUNCIO)
      .expect(409);
    expect(r.body.message).toContain("integração com o bot");
    expect(await ctx.prisma.notificacao.count()).toBe(0);
    expect(await ctx.prisma.auditoria.count({ where: { acao: "ANUNCIO_PUBLICADO" } })).toBe(0);
  });
});
