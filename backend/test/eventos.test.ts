// Eventos: páginas montadas pelo gestor (CMS simples) e lidas pelos membros quando publicadas.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { lerConteudo, slugDoTitulo } from "../src/eventos/conteudo-evento.js";
import { ADMIN_DISCORD_ID, type Contexto, criarApp, ORIGEM } from "./suporte/app-de-teste.js";

const conteudo = (titulo = "Torneio de Verão") => ({
  titulo,
  chamada: "Clã Empty Variable",
  resumo: "Um torneio curto.",
  rodape: "",
  destaques: [{ valor: "12", rotulo: "jogadores" }],
  secoes: [
    {
      tipo: "passos",
      titulo: "Como funciona",
      atalho: "Formato",
      introducao: "",
      itens: [{ titulo: "Sorteio", texto: "Os inscritos são sorteados." }],
      notas: ["  Uma nota.  ", ""],
    },
  ],
});

describe("Conteúdo do evento", () => {
  it("o campeonato semeado na migration passa na validação do editor", () => {
    const sql = readFileSync(
      resolve(__dirname, "../../database/prisma/migrations/20261208000000_eventos/migration.sql"),
      "utf8",
    );
    const json = (marca: string) =>
      JSON.parse(sql.split(`$${marca}$`)[1] ?? "null") as Record<string, unknown>[];
    const semeado = { titulo: "Campeonato de PvP", destaques: json("destaques"), secoes: json("secoes") };
    const lido = lerConteudo(semeado);
    expect(lido.destaques).toEqual(semeado.destaques);
    expect(lido.secoes).toEqual(semeado.secoes);
    expect(lido.secoes.map((secao) => secao.tipo)).toContain("chave");
  });

  it("gera o endereço a partir do título", () => {
    expect(slugDoTitulo("  Campeonato de PvP — Edição 2! ")).toBe("campeonato-de-pvp-edicao-2");
    expect(slugDoTitulo("???")).toBe("evento");
  });

  it("recusa bloco sem os campos que ele exige", () => {
    const secao = (extra: object) => ({ ...conteudo(), secoes: [{ ...conteudo().secoes[0], ...extra }] });
    expect(() => lerConteudo(secao({ tipo: "video" }))).toThrow("tipo inválido");
    expect(() => lerConteudo(secao({ itens: [] }))).toThrow("pelo menos um item");
    expect(() => lerConteudo(secao({ tipo: "placar" }))).toThrow("destaque é obrigatório");
    expect(() => lerConteudo(secao({ tipo: "chave" }))).toThrow("exatamente 4 times");
    expect(() => lerConteudo({ ...conteudo(), titulo: "x".repeat(81) })).toThrow("no máximo 80");
  });
});

describe("Eventos (API)", () => {
  let ctx: Contexto;
  let gestor: string;
  let membro: string;

  const get = (url: string, cookie: string) => ctx.http().get(url).set("Cookie", cookie);
  const enviar = (metodo: "post" | "patch" | "delete", url: string, corpo: object, cookie: string) =>
    ctx.http()[metodo](url).set("Cookie", cookie).set("Origin", ORIGEM).send(corpo);

  beforeAll(async () => {
    ctx = await criarApp();
  });
  afterAll(async () => {
    await ctx.fechar();
  });
  beforeEach(async () => {
    await ctx.limparBanco();
    const admin = await ctx.login(ADMIN_DISCORD_ID, "admin");
    gestor = await ctx.login("8101", "gestora");
    membro = await ctx.login("8102", "membro");
    const { id } = await ctx.prisma.usuario.findUniqueOrThrow({ where: { discordId: "8101" } });
    await enviar("patch", `/api/usuarios/${id}`, { papel: "GESTOR" }, admin).expect(200);
  });

  it("só o gestor cria, edita e exclui", async () => {
    await enviar("post", "/api/gestao/eventos", conteudo(), membro).expect(403);
    const { body: evento } = await enviar("post", "/api/gestao/eventos", conteudo(), gestor).expect(201);
    const corpo = { ...conteudo(), versao: evento.atualizadoEm };
    await enviar("patch", `/api/gestao/eventos/${evento.id}`, corpo, membro).expect(403);
    await get(`/api/gestao/eventos/${evento.id}`, membro).expect(403);
    await enviar("delete", `/api/gestao/eventos/${evento.id}`, {}, membro).expect(403);
    expect(await ctx.prisma.evento.count()).toBe(1);
  });

  it("o rascunho só aparece para o gestor; publicado, aparece para o membro", async () => {
    const { body: evento } = await enviar("post", "/api/gestao/eventos", conteudo(), gestor).expect(201);
    expect(evento).toMatchObject({ slug: "torneio-de-verao", publicadoEm: null });
    expect(evento.secoes[0].notas).toEqual(["Uma nota."]);
    expect(evento.secoes[0].itens[0]).toEqual({
      titulo: "Sorteio",
      texto: "Os inscritos são sorteados.",
      lista: [],
      destaque: "",
      tom: "",
    });

    expect((await get("/api/eventos", membro).expect(200)).body).toEqual([]);
    await get("/api/eventos/torneio-de-verao", membro).expect(404);
    expect((await get("/api/eventos", gestor).expect(200)).body).toHaveLength(1);
    await get("/api/eventos/torneio-de-verao", gestor).expect(200);

    const corpo = { ...conteudo(), resumo: "Agora vai.", publicado: true, versao: evento.atualizadoEm };
    const { body: publicado } = await enviar(
      "patch",
      `/api/gestao/eventos/${evento.id}`,
      corpo,
      gestor,
    ).expect(200);
    expect(publicado.publicadoEm).not.toBeNull();

    const lista = (await get("/api/eventos", membro).expect(200)).body;
    expect(lista).toMatchObject([{ slug: "torneio-de-verao", resumo: "Agora vai." }]);
    expect(lista[0]).not.toHaveProperty("secoes");
    const pagina = (await get("/api/eventos/torneio-de-verao", membro).expect(200)).body;
    expect(pagina.secoes[0].titulo).toBe("Como funciona");
  });

  it("salvar mantém o endereço e a data de publicação; despublicar esconde do membro", async () => {
    const novo = { ...conteudo(), publicado: true };
    const { body: evento } = await enviar("post", "/api/gestao/eventos", novo, gestor).expect(201);
    const corpo = { ...conteudo("Outro nome"), versao: evento.atualizadoEm };
    const { body: salvo } = await enviar("patch", `/api/gestao/eventos/${evento.id}`, corpo, gestor).expect(
      200,
    );
    expect(salvo).toMatchObject({ slug: evento.slug, titulo: "Outro nome", publicadoEm: evento.publicadoEm });

    const rascunho = { ...conteudo(), publicado: false, versao: salvo.atualizadoEm };
    await enviar("patch", `/api/gestao/eventos/${evento.id}`, rascunho, gestor).expect(200);
    await get(`/api/eventos/${evento.slug}`, membro).expect(404);
  });

  it("recusa salvar por cima da alteração de outra pessoa", async () => {
    const { body: evento } = await enviar("post", "/api/gestao/eventos", conteudo(), gestor).expect(201);
    const corpo = { ...conteudo("Primeira"), versao: evento.atualizadoEm };
    await enviar("patch", `/api/gestao/eventos/${evento.id}`, corpo, gestor).expect(200);
    const atrasado = { ...conteudo("Segunda"), versao: evento.atualizadoEm };
    await enviar("patch", `/api/gestao/eventos/${evento.id}`, atrasado, gestor).expect(409);
    expect((await ctx.prisma.evento.findUniqueOrThrow({ where: { id: evento.id } })).titulo).toBe("Primeira");
  });

  it("títulos repetidos ganham endereços diferentes", async () => {
    const slugs = [];
    for (let i = 0; i < 3; i++) {
      slugs.push((await enviar("post", "/api/gestao/eventos", conteudo(), gestor).expect(201)).body.slug);
    }
    expect(slugs).toEqual(["torneio-de-verao", "torneio-de-verao-2", "torneio-de-verao-3"]);
  });

  it("recusa conteúdo inválido e exclui com registro na auditoria", async () => {
    const invalido = { ...conteudo(), secoes: [{ tipo: "passos", titulo: "", itens: [{ titulo: "x" }] }] };
    const resposta = await enviar("post", "/api/gestao/eventos", invalido, gestor).expect(400);
    expect(resposta.body.message).toBe("Seção 1: título é obrigatório.");

    const { body: evento } = await enviar("post", "/api/gestao/eventos", conteudo(), gestor).expect(201);
    await enviar("delete", `/api/gestao/eventos/${evento.id}`, {}, gestor).expect(204);
    await get(`/api/eventos/${evento.slug}`, gestor).expect(404);
    const acoes = await ctx.prisma.auditoria.findMany({
      where: { entidade: "evento" },
      select: { acao: true },
    });
    expect(acoes.map((a) => a.acao).sort()).toEqual(["EVENTO_CRIADO", "EVENTO_EXCLUIDO"]);
  });
});
