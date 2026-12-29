import { describe, expect, it } from "vitest";
import { linksDeGuia, validarExportacao, type Bloco, type Exportacao } from "../src/index.js";
import { exemplo } from "./exemplo.js";

/** Problemas depois de estragar uma cópia do exemplo. */
function depoisDe(muda: (e: Exportacao) => void): string[] {
  const e = exemplo();
  muda(e);
  return validarExportacao(e);
}
/** Troca um valor por outro que o tipo não permite. */
const forca = (alvo: object, campo: string, valor: unknown): void => {
  (alvo as Record<string, unknown>)[campo] = valor;
};
const slot = (e: Exportacao) => e.simulador.sistemas[0]!.variantes[0]!.slots[0]!;

describe("validarExportacao", () => {
  it("aceita o exemplo", () => {
    expect(validarExportacao(exemplo())).toEqual([]);
  });

  it("aceita campo que este site não conhece", () => {
    const erros = depoisDe((e) => {
      forca(e.indice, "novidade", 1);
      forca(e.indice.conteudos[0]!, "novidade", { a: 1 });
      forca(e.guias["arma-de-exemplo"]!.blocos[0]!, "novidade", true);
    });
    expect(erros).toEqual([]);
  });

  it.each<[string, (e: Exportacao) => void, RegExp]>([
    [
      "campo que sumiu",
      (e) => forca(e.indice.conteudos[0]!, "resumo", undefined),
      /conteudos\[0\]\.resumo: esperava texto, veio nada/,
    ],
    ["situação desconhecida", (e) => forca(e.indice.conteudos[0]!, "status_latam", "talvez"), /status_latam/],
    [
      "confiança desconhecida",
      (e) => forca(e.pesquisas[0]!, "confianca", "boato"),
      /confianca: esperava oficial ou/,
    ],
    [
      "servidor que faltou nas datas",
      (e) => forca(e.indice.conteudos[0]!.datas, "thRO", undefined),
      /datas\.thRO/,
    ],
    ["data mal escrita", (e) => forca(e.indice.conteudos[0]!.datas, "kRO", "15/01/2020"), /datas\.kRO/],
    [
      "endereço que não é http",
      (e) => (e.pesquisas[0]!.fontes[0]!.u = "javascript:alert(1)"),
      /fontes\[0\]\.u: esperava endereço/,
    ],
    [
      "bloco desconhecido",
      (e) => forca(e.guias["arma-de-exemplo"]!.blocos[0]!, "tipo", "video"),
      /blocos\[0\]: tipo desconhecido/,
    ],
    [
      "marcação desconhecida",
      (e) => forca(e.guias["arma-de-exemplo"]!.blocos[1]!, "filhos", [{ tipo: "html", filhos: [] }]),
      /filhos\[0\]: tipo desconhecido/,
    ],
    [
      "link perigoso dentro do guia",
      (e) =>
        forca(e.guias["arma-de-exemplo"]!.blocos[1]!, "filhos", [
          { tipo: "link", url: "data:text/html,x", filhos: ["x"] },
        ]),
      /filhos\[0\]\.url/,
    ],
    ["chance acima de 100%", (e) => (slot(e).entrar[0]!.tab![0]![2] = 120), /tab\[0\]\[2\]/],
    ["reset que nunca funciona", (e) => (e.simulador.sistemas[0]!.variantes[0]!.reset!.p = 0), /reset\.p/],
  ])("recusa %s", (_, muda, esperado) => {
    const erros = depoisDe(muda);
    expect(erros).toHaveLength(1);
    expect(erros[0]).toMatch(esperado);
  });

  it.each<[string, (e: Exportacao) => void, RegExp]>([
    [
      "dependência",
      (e) => e.indice.conteudos[0]!.depende_de.push("nao-existe"),
      /masmorra-de-exemplo: conteúdo desconhecido nao-existe/,
    ],
    [
      "trimestre",
      (e) => (e.indice.conteudos[2]!.previsao_latam = "2031-T1"),
      /trimestre desconhecido 2031-T1/,
    ],
    [
      "seção de guia",
      (e) => (e.simulador.grau.guia = ["arma-de-exemplo", "sumiu"]),
      /grau: seção desconhecida arma-de-exemplo#sumiu/,
    ],
    [
      "link entre guias",
      (e) =>
        e.guias["arma-de-exemplo"]!.blocos.push({
          tipo: "paragrafo",
          filhos: [{ tipo: "guia", guia: "sumiu", filhos: ["x"] }],
        }),
      /link para guia desconhecido sumiu/,
    ],
    ["seção da busca", (e) => (e.busca[1]!.secao = "sumiu"), /busca: seção desconhecida/],
    ["linha do sorteio", (e) => (slot(e).entrar[0]!.tab![0]![0] = "vento"), /sorteio leva a vento nível 1/],
    ["nível da subida", (e) => (slot(e).subir[1]!.res[0]![1] = 4), /subida leva a fogo nível 4/],
    [
      "peça da reforma",
      (e) => (e.simulador.sistemas[0]!.variantes[0]!.fabricar[0]!.vira![1] = 1),
      /reforma para peça desconhecida/,
    ],
    [
      "contagem",
      (e) => (e.manifesto.contagens.pesquisas = 9),
      /contagem de pesquisas: o manifesto diz 9, vieram 4/,
    ],
    [
      "id repetido",
      (e) => forca(e.indice.conteudos[5]!, "id", "plano-de-exemplo"),
      /conteúdos: id repetido plano-de-exemplo/,
    ],
    ["linha torta", (e) => e.indice.conteudos[2]!.tabelas![0]!.linhas[0]!.pop(), /tabela torta/],
  ])("recusa referência quebrada: %s", (_, muda, esperado) => {
    expect(depoisDe(muda).join("\n")).toMatch(esperado);
  });

  it("recusa guia do índice sem arquivo e sorteio sem tabela", () => {
    expect(depoisDe((e) => delete e.guias["aneis-de-exemplo"]).join("\n")).toMatch(/falta o arquivo do guia/);
    expect(depoisDe((e) => delete slot(e).entrar[0]!.tab).join("\n")).toMatch(/sorteio sem tabela/);
  });

  it("não quebra com qualquer coisa no lugar dos dados", () => {
    for (const v of [null, 1, "x", [], {}]) {
      const tudo = { manifesto: v, indice: v, pesquisas: v, guias: v, busca: v, simulador: v };
      expect(validarExportacao(tudo).length).toBeGreaterThan(0);
    }
  });
});

describe("linksDeGuia", () => {
  it("acha links em lista, citação e tabela", () => {
    const l = (guia: string) => ({ tipo: "guia" as const, guia, filhos: ["x"] });
    const blocos: Bloco[] = [
      {
        tipo: "lista",
        ordenada: false,
        itens: [{ filhos: [], lista: { tipo: "lista", ordenada: true, itens: [{ filhos: [l("a")] }] } }],
      },
      { tipo: "citacao", paragrafos: [[{ tipo: "negrito", filhos: [l("b")] }]] },
      { tipo: "tabela", cabecalho: [[l("c")]], linhas: [[{ filhos: [l("d")] }]] },
      { tipo: "pre", texto: "nada" },
    ];
    expect([...linksDeGuia(blocos)]).toEqual(["a", "b", "c", "d"]);
  });
});
