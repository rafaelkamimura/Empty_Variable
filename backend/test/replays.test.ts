import { createHash } from "node:crypto";
import { it, expect } from "vitest";
import { criarApp, ORIGEM } from "./suporte/app-de-teste.js";
it("publica por padrão, protege análises privadas e evita duplicatas", async () => {
  const ctx = await criarApp();
  try {
    await ctx.limparBanco();
    const a = await ctx.login("9100"),
      b = await ctx.login("9101");
    const original = Buffer.concat([
      Buffer.from("<< Ragnarok Replay File Version 0.05 >>"),
      Buffer.alloc(1120000, 157),
    ]);
    const dados = {
      versao: 1,
      hash: createHash("sha256").update(original).digest("hex"),
      gravado: new Date().toISOString(),
      chefe: 20994,
      personagens: 2,
      duracao: 5000,
      eventos: Array(6000).fill([42, 0, 1, -20994, 0, 32]),
    };
    const salvar = (body: object) =>
      ctx.http().post("/api/replays").set("Cookie", a).set("Origin", ORIGEM).send(body);
    await salvar({ ...dados, eventos: [[5001, 2, 1, 0, 0, 0]] }).expect(400);
    const {
      body: { id },
    } = await salvar(dados).expect(201);
    expect((await salvar(dados)).body.id).toBe(id);
    const identidade = {
      nomes: ["Alice", "Bia"],
      chefes: [{ id: 20994, nome: "Betelgeuse" }],
      gravador: 2,
      arquivo: "grupo.rrf",
    };
    await salvar({ ...dados, identidade: { ...identidade, nomes: [] } }).expect(400);
    expect((await salvar({ ...dados, identidade })).body.id).toBe(id);
    await salvar({ ...dados, identidade: { ...identidade, classes: [4254] } }).expect(400);
    await salvar({ ...dados, identidade: { ...identidade, classes: [-1, null] } }).expect(400);
    const url = "/api/replays/" + id;
    expect((await ctx.http().get(url).set("Cookie", a)).body.identidade).toEqual(identidade);
    const alterar = (cookie: string, publico: unknown) =>
      ctx.http().patch(url).set("Cookie", cookie).set("Origin", ORIGEM).send({ publico });
    const listar = async () => (await ctx.http().get("/api/replays").set("Cookie", b)).body;
    expect(await listar()).toMatchObject([{ id, publico: true, meu: false, identidade: { arquivo: "" } }]);
    expect((await ctx.http().get("/api/replays?meus=true").set("Cookie", b)).body).toEqual([]);
    const publico = (await ctx.http().get(url).set("Cookie", b).expect(200)).body;
    expect(publico).not.toHaveProperty("usuarioId");
    expect(publico).not.toHaveProperty("hash");
    expect(publico.identidade.arquivo).toBe("");
    const mudar = (conta: string, parte: string, dados: object) =>
      ctx
        .http()
        .patch(url + "/" + parte)
        .set("Cookie", conta)
        .set("Origin", ORIGEM)
        .send(dados);
    const detalhes = { titulo: "Teste", descricao: "rodada", instancia: "Torre", resultado: "Vitória" };
    await mudar(b, "detalhes", detalhes).expect(404);
    await mudar(a, "detalhes", detalhes).expect(200);
    await mudar(b, "preferencias", { favorito: true }).expect(200);
    await mudar(b, "preferencias", { marcadores: [{ tempo: 5001, nome: "fora" }] }).expect(400);
    await mudar(b, "preferencias", { marcadores: [{ tempo: 42, nome: "pico" }] }).expect(200);
    expect((await ctx.http().get(url).set("Cookie", a)).body.marcadores).toEqual([]);
    expect((await ctx.http().get(url).set("Cookie", b)).body.marcadores).toHaveLength(1);
    const filtrar = async (conta: string, q: string) =>
      (
        await ctx
          .http()
          .get("/api/replays?" + q)
          .set("Cookie", conta)
          .expect(200)
      ).body;
    expect(await filtrar(b, "favoritos=true&instancia=torre&q=alice")).toHaveLength(1);
    expect(await filtrar(a, "favoritos=true")).toEqual([]);
    expect(await filtrar(a, "q=GRUPO.rrf")).toHaveLength(1);
    expect(await filtrar(b, "q=grupo.rrf")).toEqual([]);
    expect(await filtrar(b, "data=2000-01-01")).toEqual([]);
    const amostra = async (letra: string, duracao: number, dia: number, abate: boolean) => {
      const res = await salvar({
        ...dados,
        hash: letra.repeat(64),
        duracao,
        gravado: new Date(2025, 1, dia).toISOString(),
        eventos: abate ? [[500, 2, -20994, 0, 0, 0]] : [[20, 0, 1, -20994, 0, 32]],
      }).expect(201);
      return String(res.body.id);
    };
    const perdida = await amostra("c", 2000, 3, true),
      ganha = await amostra("d", 3000, 1, true),
      indefinida = await amostra("e", 1000, 2, false);
    await ctx
      .http()
      .patch("/api/replays/" + perdida + "/detalhes")
      .set("Cookie", a)
      .set("Origin", ORIGEM)
      .send({ ...detalhes, resultado: "Derrota" })
      .expect(200);
    const ids = async (ordem: string) =>
      (await filtrar(b, "ordem=" + ordem)).map((r: { id: string }) => r.id);
    expect(await ids("vitorias")).toEqual([id, ganha, perdida, indefinida]);
    expect(await ids("derrotas")).toEqual([perdida, id, ganha, indefinida]);
    expect(await ids("curtos")).toEqual([indefinida, perdida, ganha, id]);
    expect(await ids("longos")).toEqual([id, ganha, perdida, indefinida]);
    expect(await ids("antigos")).toEqual([ganha, indefinida, perdida, id]);
    expect(await ids("recentes")).toEqual([id, perdida, indefinida, ganha]);
    for (const amostraId of [perdida, ganha, indefinida])
      await ctx
        .http()
        .delete("/api/replays/" + amostraId)
        .set("Cookie", a)
        .set("Origin", ORIGEM)
        .expect(200);
    const anexo = url + "/arquivo";
    const baixar = (conta: string) => ctx.http().get(anexo).set("Cookie", conta);
    const enviar = (conta: string, bytes: Buffer) =>
      ctx
        .http()
        .post(anexo)
        .set("Origin", ORIGEM)
        .set("Cookie", conta)
        .type("application/octet-stream")
        .send(bytes);
    const remover = (conta: string) => ctx.http().delete(anexo).set("Origin", ORIGEM).set("Cookie", conta);
    await baixar(a).expect(404);
    await enviar(b, original).expect(404);
    await enviar(a, original.subarray(0, 500)).expect(400);
    await enviar(a, original).expect(201);
    expect((await listar())[0].original).toEqual({ tamanho: original.length });
    await mudar(b, "arquivo", { downloadPublico: true }).expect(404);
    await remover(b).expect(404);
    const copia = await baixar(b).expect(200);
    expect(copia.headers["content-disposition"]).toContain(".rrf");
    expect(Buffer.from(copia.body).equals(original)).toBe(true);
    await mudar(a, "arquivo", { downloadPublico: false }).expect(200);
    expect((await salvar({ ...dados, downloadPublico: true })).body.downloadPublico).toBe(false);
    expect((await listar())[0].original).toBeNull();
    await baixar(b).expect(404);
    await mudar(a, "arquivo", { downloadPublico: true }).expect(200);
    await alterar(b, false).expect(404);
    await ctx.http().delete(url).set("Cookie", b).set("Origin", ORIGEM).expect(404);
    await alterar(a, "false").expect(400);
    await alterar(a, false).expect(200);
    expect((await salvar({ ...dados, publico: true })).body.publico).toBe(false);
    expect(await listar()).toEqual([]);
    await ctx.http().get(url).set("Cookie", b).expect(404);
    await baixar(b).expect(404);
    await baixar(a).expect(200);
    await alterar(a, true).expect(200);
    await baixar(b).expect(404);
    await remover(a).expect(200);
    await baixar(a).expect(404);
    await ctx.http().get(url).set("Cookie", b).expect(200);
    await salvar({ ...dados, publico: false });
    expect(
      (await salvar({ ...dados, hash: "b".repeat(64), publico: false, downloadPublico: true }).expect(201))
        .body.downloadPublico,
    ).toBe(false);
    expect(await listar()).toEqual([]);
    await ctx.http().get(url).set("Cookie", b).expect(404);
    expect((await ctx.http().get(url).set("Cookie", a)).body.eventos).toHaveLength(6000);
    for (const [cookie, status] of [
      [b, 404],
      [a, 200],
    ] as const)
      await ctx.http().delete(url).set("Cookie", cookie).set("Origin", ORIGEM).expect(status);
  } finally {
    await ctx.fechar();
  }
});
