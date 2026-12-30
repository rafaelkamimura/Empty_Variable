import { montarRadar, type ConteudoDoRadar } from "./conteudos";
import { epocasDoLatam } from "./epocas";
import { separarNomes, tracar } from "./geometria-grafo";
import { cadeiaDe, disporGrafo, MODOS_DO_GRAFO, raiaDe } from "./grafo";
import { indiceDeExemplo, manifestoDeExemplo } from "./radar.exemplo";

const radar = () => montarRadar(indiceDeExemplo(), manifestoDeExemplo());
const conteudo = (id: string): ConteudoDoRadar => radar().conteudos.find((c) => c.id === id)!;

describe("grafo do Radar", () => {
  for (const modo of MODOS_DO_GRAFO) {
    it(`${modo}: todo conteúdo e toda ligação aparecem, dentro do quadro e sem nome em cima de outro`, () => {
      const d = disporGrafo(radar(), modo);
      expect(d.nos.map((n) => n.conteudo.id)).toEqual(radar().conteudos.map((c) => c.id));
      expect(d.arestas.map((a) => `${a.de} > ${a.para}`).sort()).toEqual([
        "arma-de-exemplo > classe-de-exemplo",
        "episodio-de-exemplo > aneis-de-exemplo",
        "masmorra-de-exemplo > episodio-de-exemplo",
      ]);
      for (const n of d.nos) {
        expect(n.x).toBeGreaterThan(0);
        expect(n.y).toBeGreaterThan(0);
        expect(n.x + n.largura).toBeLessThanOrEqual(d.largura);
        expect(n.y).toBeLessThan(d.altura);
      }
      for (const [i, a] of d.nos.entries()) {
        for (const b of d.nos.slice(i + 1)) {
          const encostam = a.x < b.x + b.largura && b.x < a.x + a.largura && Math.abs(a.y - b.y) < 36;
          expect(encostam).withContext(`${a.conteudo.id} e ${b.conteudo.id}`).toBeFalse();
        }
      }
    });
  }

  it("pela estreia: cada raia na sua faixa e o tempo da esquerda para a direita", () => {
    const d = disporGrafo(radar(), "kro");
    const x = (id: string) => d.nos.find((n) => n.conteudo.id === id)!.x;
    expect(x("masmorra-de-exemplo")).toBeLessThan(x("episodio-de-exemplo"));
    expect(x("episodio-de-exemplo")).toBeLessThan(x("arma-de-exemplo"));
    expect(x("arma-de-exemplo")).toBeLessThan(x("classe-de-exemplo"));
    expect(d.faixas.map((f) => f.nome)).toEqual(["Episódios", "Sistemas, classes e qualidade de vida"]);
    const episodio = d.nos.find((n) => n.conteudo.id === "episodio-de-exemplo")!;
    expect(episodio.y).toBeGreaterThan(d.faixas[0]!.y);
    expect(episodio.y).toBeLessThan(d.faixas[1]!.y);
  });

  it("pela estreia: marca os anos e o dia da conferência, sem um texto em cima do outro", () => {
    const { marcas } = disporGrafo(radar(), "kro");
    expect(marcas.map((m) => m.texto)).toEqual([
      "2020",
      "2021",
      "2022",
      "2023",
      "2024",
      "2025",
      "2026",
      "Conferido em 20/12/2026",
    ]);
    expect(marcas.filter((m) => m.conferencia).length).toBe(1);
  });

  it("pela chegada: uma coluna por época, com o que não tem previsão no fim", () => {
    const d = disporGrafo(radar(), "latam");
    expect(d.faixas.map((f) => f.nome)).toEqual([
      "Já no LATAM",
      "1º tri/2027",
      "2º tri/2027",
      "Sem previsão",
    ]);
    const coluna = (id: string) =>
      Math.floor(d.nos.find((n) => n.conteudo.id === id)!.x / d.faixas[0]!.largura);
    expect(coluna("masmorra-de-exemplo")).toBe(0);
    expect(coluna("episodio-de-exemplo")).toBe(0);
    expect(coluna("aneis-de-exemplo")).toBe(1);
    expect(coluna("arma-de-exemplo")).toBe(2);
    expect(coluna("plano-de-exemplo")).toBe(3);
  });

  it("rede: a mesma entrada dá sempre o mesmo desenho", () => {
    expect(disporGrafo(radar(), "rede").arestas).toEqual(disporGrafo(radar(), "rede").arestas);
  });

  it("diz quando cada conteúdo chega ao LATAM, e nada quando não há o que dizer", () => {
    const quando = Object.fromEntries(disporGrafo(radar(), "kro").nos.map((n) => [n.conteudo.id, n.quando]));
    expect(quando["masmorra-de-exemplo"]).toBe("08/03/2022");
    expect(quando["aneis-de-exemplo"]).toBe("1º tri/2027");
    expect(quando["classe-de-exemplo"]).toBeNull();
  });

  it("a raia vem do conteúdo, quando ele conta outra história, ou da categoria", () => {
    const base = conteudo("classe-de-exemplo");
    expect(raiaDe(base)).toBe("sistema");
    expect(raiaDe({ ...base, categoria: "balanceamento" })).toBe("nivel");
    expect(raiaDe({ ...base, id: "celula-zero", categoria: "episodio" })).toBe("capitulo");
  });

  it("a cadeia tem tudo o que vem antes e tudo o que depende, e mais nada", () => {
    const { conteudos } = radar();
    const cadeia = ["masmorra-de-exemplo", "episodio-de-exemplo", "aneis-de-exemplo"];
    for (const id of cadeia) expect([...cadeiaDe(conteudos, id)].sort()).toEqual([...cadeia].sort());
    expect([...cadeiaDe(conteudos, "plano-de-exemplo")]).toEqual(["plano-de-exemplo"]);
  });

  it("a cadeia termina mesmo se os dados derem a volta", () => {
    const a = conteudo("arma-de-exemplo");
    const b = conteudo("classe-de-exemplo");
    const link = (c: ConteudoDoRadar) => ({ id: c.id, titulo: c.titulo, curto: c.titulo_curto });
    const volta = [
      { ...a, antes: [link(b)], depois: [link(b)] },
      { ...b, antes: [link(a)], depois: [link(a)] },
    ];
    expect(cadeiaDe(volta, a.id).size).toBe(2);
  });

  it("a seta sai depois do nome quando há espaço, e por baixo do nó quando não há", () => {
    expect(tracar({ x: 10, y: 50 }, 100, { x: 300, y: 50 })).toMatch(/^M110,50 .* 300,50$/);
    expect(tracar({ x: 10, y: 50 }, 100, { x: 120, y: 200 })).toMatch(/^M10,50 C10,150 80,200 120,200$/);
    // Na mesma coluna, pela esquerda.
    expect(tracar({ x: 50, y: 50 }, 100, { x: 50, y: 200 })).toBe("M50,50 C10,50 10,200 50,200");
  });

  it("separa na vertical só os nomes que se sobrepõem", () => {
    const [a, b, c] = separarNomes([
      { id: "a", x: 0, y: 100, largura: 120 },
      { id: "b", x: 60, y: 110, largura: 120 },
      { id: "c", x: 400, y: 105, largura: 120 },
    ]);
    expect(b!.y - a!.y).toBeGreaterThanOrEqual(41);
    expect(c!.y).toBe(105);
  });
});

describe("épocas do LATAM", () => {
  it("separam o que chegou, os trimestres e o que não tem previsão, só com os conteúdos recebidos", () => {
    const r = radar();
    const ids = (e: ReturnType<typeof epocasDoLatam>) => e.map((x) => x.conteudos.map((c) => c.id));
    expect(ids(epocasDoLatam(r, r.conteudos))).toEqual([
      ["masmorra-de-exemplo", "episodio-de-exemplo"],
      ["aneis-de-exemplo"],
      ["arma-de-exemplo"],
      ["classe-de-exemplo", "plano-de-exemplo"],
    ]);
    expect(ids(epocasDoLatam(r, [conteudo("arma-de-exemplo")]))).toEqual([[], [], ["arma-de-exemplo"], []]);
  });
});
