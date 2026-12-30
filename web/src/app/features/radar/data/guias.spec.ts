import { montarRadar } from "./conteudos";
import { agruparGuias, idDaSecao, marcarTermos, nomearTabelas, textoSimples } from "./guias";
import { indiceDeExemplo, manifestoDeExemplo } from "./radar.exemplo";

describe("Guias do Radar", () => {
  it("agrupa pela época de chegada: trimestres, sem previsão e, no fim, o que já está no LATAM", () => {
    const indice = indiceDeExemplo();
    const [t1, t2] = indice.roadmap.trimestres;
    const [a, b, c, d] = indice.conteudos;
    if (!t1 || !t2 || !a || !b || !c || !d) throw new Error("exemplo pequeno demais");
    const guia = (id: string, no = id) => ({ id, no, titulo: id, curto: id });
    const base = montarRadar(
      { ...indice, guias: [guia(a.id), guia("extra", a.id), guia(b.id), guia(c.id), guia(d.id)] },
      manifestoDeExemplo(),
    );
    const situacoes = {
      [a.id]: { situacao: "roadmap", previsao_latam: t2.id },
      [b.id]: { situacao: "roadmap", previsao_latam: t1.id },
      [c.id]: { situacao: "fora", previsao_latam: null },
      [d.id]: { situacao: "parcial", previsao_latam: t1.id },
    } as const;
    const radar = {
      ...base,
      conteudos: base.conteudos.map((x) => ({ ...x, ...situacoes[x.id] })),
    } as typeof base;
    const grupos = agruparGuias(radar);
    expect(grupos.map((g) => g.id)).toEqual([t1.id, t2.id, "sem-previsao", "latam"]);
    expect(grupos.map((g) => g.conteudos.map((x) => x.id))).toEqual([[b.id], [a.id], [c.id], [d.id]]);
    expect(grupos[1]?.conteudos[0]?.guias.map((g) => g.id)).toEqual([a.id, "extra"]);
  });

  it("marca as palavras da busca sem ligar para acento nem maiúscula", () => {
    expect(marcarTermos("A Bênção e o Grau", "bencao GRAU")).toEqual([
      { texto: "A ", marca: false },
      { texto: "Bênção", marca: true },
      { texto: " e o ", marca: false },
      { texto: "Grau", marca: true },
    ]);
    expect(marcarTermos("nada aqui", "zzz")).toEqual([{ texto: "nada aqui", marca: false }]);
    expect(marcarTermos("", "grau")).toEqual([]);
  });

  it("aceita texto em coreano e busca com símbolos", () => {
    expect(marcarTermos("Druida (드루이드)", "드루이드").filter((p) => p.marca)).toEqual([
      { texto: "드루이드", marca: true },
    ]);
    expect(marcarTermos("+11 (raro)", "(raro").filter((p) => p.marca)).toEqual([
      { texto: "(raro", marca: true },
    ]);
  });

  it("dá à tabela o nome da seção, ou o do guia quando não há seção antes", () => {
    const tabela = { tipo: "tabela", cabecalho: [["A"]], linhas: [] } as const;
    const nomes = nomearTabelas(
      [
        structuredClone(tabela) as never,
        { tipo: "titulo", nivel: 2, id: "x", filhos: ["Custo ", { tipo: "negrito", filhos: ["total"] }] },
        structuredClone(tabela) as never,
      ],
      "Guia",
    ).flatMap((b) => (b.tipo === "tabela" ? [b.rotulo] : []));
    expect(nomes).toEqual(["Guia", "Custo total"]);
  });

  it("reconhece a célula que é só texto", () => {
    expect(textoSimples(["a", "b"])).toBe("ab");
    expect(textoSimples(["a", { tipo: "quebra" }])).toBeNull();
    expect(idDaSecao("chances")).toBe("secao-chances");
  });
});
