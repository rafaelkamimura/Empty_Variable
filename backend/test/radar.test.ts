// D65/D66: dados do Radar RO LATAM servidos aos membros. Os testes usam a exportação de exemplo de
// @betel/radar, com dados inventados.
import { PASTA_DO_EXEMPLO } from "@betel/radar/node";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarConfiguracao } from "../src/configuracao.js";
import { buscarNosGuias, prepararBusca } from "../src/radar/busca.js";
import { type Contexto, criarApp } from "./suporte/app-de-teste.js";

const doExemplo = (nome: string) => readFileSync(join(PASTA_DO_EXEMPLO, nome));
const ROTAS = ["manifesto", "indice", "pesquisas", "guias/aneis-de-exemplo", "simulador", "icones"];

describe("Radar (D65/D66)", () => {
  let ctx: Contexto;
  let cookie: string;
  const get = (url: string) => ctx.http().get(`/api/radar/${url}`).set("Cookie", cookie);

  beforeAll(async () => {
    ctx = await criarApp();
    await ctx.limparBanco();
    cookie = await ctx.login("9200", "ana");
  });
  afterAll(async () => {
    await ctx.fechar();
  });

  it("sem sessão, nenhuma rota responde, nem com o ETag certo", async () => {
    for (const rota of [...ROTAS, "busca?q=exemplo"]) await ctx.http().get(`/api/radar/${rota}`).expect(401);
    const { headers } = await get("indice").expect(200);
    await ctx.http().get("/api/radar/indice").set("If-None-Match", headers["etag"]!).expect(401);
  });

  it("o manifesto diz de quando são os dados, sem a lista de arquivos", async () => {
    const r = await get("manifesto").expect(200);
    const { commit, gerado, pesquisa_outros, contagens } = JSON.parse(String(doExemplo("manifesto.json")));
    expect(r.body).toEqual({ commit, gerado, pesquisa_outros, contagens });
    expect(r.headers["cache-control"]).toBe("private, no-cache");
  });

  it.each([
    ["indice", "indice.json"],
    ["pesquisas", "pesquisas.json"],
    ["simulador", "simulador.json"],
    ["guias/aneis-de-exemplo", "guias/aneis-de-exemplo.json"],
  ])("%s devolve o arquivo exportado, comprimido quando o navegador aceita", async (rota, arquivo) => {
    const esperado = JSON.parse(String(doExemplo(arquivo)));
    const comprimido = await get(rota).set("Accept-Encoding", "br, gzip").expect(200);
    expect(comprimido.headers["content-encoding"]).toBe("gzip");
    expect(comprimido.headers["content-type"]).toBe("application/json; charset=utf-8");
    expect(comprimido.headers["vary"]).toBe("Accept-Encoding");
    expect(comprimido.body).toEqual(esperado);

    const direto = await get(rota).set("Accept-Encoding", "identity").expect(200);
    expect(direto.headers["content-encoding"]).toBeUndefined();
    expect(direto.text).toBe(String(doExemplo(arquivo)));
    expect(direto.headers["etag"]).toBe(comprimido.headers["etag"]);
  });

  it("a folha de ícones sai como PNG, sem gzip", async () => {
    const r = await get("icones").set("Accept-Encoding", "gzip").expect(200);
    expect(r.headers["content-type"]).toBe("image/png");
    expect(r.headers["content-encoding"]).toBeUndefined();
    expect(r.body).toEqual(doExemplo("icones.png"));
  });

  it("quem já tem a versão atual recebe 304 sem corpo; com outra versão, recebe os dados", async () => {
    for (const rota of ROTAS) {
      const { headers } = await get(rota).expect(200);
      expect(headers["etag"]).toMatch(/^W\//);
      const r = await get(rota).set("If-None-Match", headers["etag"]!).expect(304);
      expect(r.text ?? "").toBe("");
      expect(r.headers["cache-control"]).toBe("private, no-cache");
      await get(rota).set("If-None-Match", 'W/"outra"').expect(200);
    }
  });

  it("guia que não existe dá 404 e id fora do formato dá 400", async () => {
    await get("guias/nao-existe").expect(404);
    await get("guias/..%2Fmanifesto").expect(400);
    await get("guias/Aneis").expect(400);
  });

  it("busca nos guias sem diferenciar acento nem maiúscula", async () => {
    const r = await get(`busca?q=${encodeURIComponent("PÓS exemplo")}`).expect(200);
    expect(r.body.total).toBe(1);
    expect(r.body.itens[0]).toEqual({
      guia: "aneis-de-exemplo",
      secao: "como-conseguir",
      titulo: "Como conseguir",
      trecho: expect.stringContaining("Leve 2 Pós de Exemplo."),
    });
    expect((await get("busca?q=inexistente").expect(200)).body).toEqual({ total: 0, itens: [] });
  });

  it("recusa busca vazia, curta, longa demais ou repetida", async () => {
    for (const q of ["", "?q=", "?q=%20a%20", `?q=${"a".repeat(101)}`, "?q=aa&q=bb"])
      await get(`busca${q}`).expect(400);
  });
});

describe("Radar sem dados", () => {
  const pastas: string[] = [];
  const copia = () => {
    const pasta = mkdtempSync(join(tmpdir(), "radar-api-"));
    pastas.push(pasta);
    cpSync(PASTA_DO_EXEMPLO, pasta, { recursive: true });
    return pasta;
  };
  afterAll(() => {
    for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true });
  });

  it("sem a pasta, ou com dados que não passam na conferência, só o Radar para", async () => {
    const estragada = copia();
    writeFileSync(join(estragada, "pesquisas.json"), "[]");
    const vazia = mkdtempSync(join(tmpdir(), "radar-api-"));
    pastas.push(vazia);
    for (const radarDir of [null, vazia, estragada]) {
      const ctx = await criarApp({ radarDir });
      try {
        await ctx.http().get("/api/saude").expect(200);
        await ctx.http().get("/api/radar/indice").expect(401);
        const cookie = await ctx.login("9201", "bia");
        for (const rota of [...ROTAS, "busca?q=exemplo"]) {
          const r = await ctx.http().get(`/api/radar/${rota}`).set("Cookie", cookie).expect(503);
          expect(r.body.message).toBe("O Radar não está disponível neste servidor.");
        }
      } finally {
        await ctx.fechar();
      }
    }
  });

  it("RADAR_DIR escolhe a pasta; sem ele vale o exemplo, menos em produção", () => {
    const base = { APP_ORIGIN: "https://betel.exemplo.com", SESSION_SECRET: "x".repeat(48) };
    const pasta = copia();
    expect(carregarConfiguracao(base).radarDir).toBe(PASTA_DO_EXEMPLO);
    expect(carregarConfiguracao({ ...base, NODE_ENV: "production" }).radarDir).toBeNull();
    expect(carregarConfiguracao({ ...base, NODE_ENV: "production", RADAR_DIR: pasta }).radarDir).toBe(pasta);
  });
});

describe("busca nos guias", () => {
  const secao = (titulo: string, texto: string) => ({ guia: "g", secao: titulo, titulo, texto });

  it("traz antes as seções com todas as palavras no título", () => {
    const secoes = prepararBusca([
      secao("Outra", "fala de refino e de grau"),
      secao("Refino e grau", "nada"),
      secao("Refino", "aqui aparece o grau"),
      secao("Refino", "só isso"),
    ]);
    const r = buscarNosGuias(secoes, "grau refino");
    expect(r.itens.map((i) => i.titulo)).toEqual(["Refino e grau", "Outra", "Refino"]);
  });

  it("recorta em volta do termo, em palavras inteiras, e avisa que há mais texto", () => {
    const antes = "começo ".repeat(30);
    const [achado] = buscarNosGuias(
      prepararBusca([secao("T", `${antes}Bênção do Ferreiro ${"depois ".repeat(60)}`)]),
      "bencao",
    ).itens;
    expect(achado!.trecho).toMatch(/^…começo .*Bênção do Ferreiro depois.*…$/);
    expect(achado!.trecho.length).toBeLessThanOrEqual(232);
  });

  it("acha a posição certa também em texto com acento separado da letra", () => {
    const decomposto = `${"ação ".repeat(40)}alvo`.normalize("NFD");
    const [achado] = buscarNosGuias(prepararBusca([secao("T", decomposto)]), "alvo").itens;
    expect(achado!.trecho.endsWith("alvo")).toBe(true);
  });

  it("mostra no máximo 80 trechos, mas conta todos", () => {
    const r = buscarNosGuias(prepararBusca(Array.from({ length: 95 }, () => secao("T", "alvo"))), "alvo");
    expect([r.total, r.itens.length]).toEqual([95, 80]);
  });
});
