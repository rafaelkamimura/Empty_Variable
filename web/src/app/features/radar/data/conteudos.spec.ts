import type { Conteudo } from "@betel/radar";
import {
  colunasNumericas,
  type ConteudoDoRadar,
  fraseDaConferencia,
  montarRadar,
  ordenarPorEstreia,
  porGrupo,
  rotuloDaCategoria,
  situacaoDe,
  textoDaEspera,
} from "./conteudos";
import { indiceDeExemplo, manifestoDeExemplo } from "./radar.exemplo";

const radar = () => montarRadar(indiceDeExemplo(), manifestoDeExemplo());
const conteudo = (id: string): ConteudoDoRadar => {
  const c = radar().conteudos.find((x) => x.id === id);
  if (!c) throw new Error(`Sem ${id} no exemplo`);
  return c;
};
const chegada = (id: string, servidor: string) => conteudo(id).chegadas.find((c) => c.servidor === servidor);

describe("Conteúdos do Radar", () => {
  it("diz a situação de cada conteúdo", () => {
    expect(radar().conteudos.map((c) => [c.id, c.situacao])).toEqual([
      ["masmorra-de-exemplo", "latam"],
      ["episodio-de-exemplo", "parcial"],
      ["aneis-de-exemplo", "roadmap"],
      ["arma-de-exemplo", "roadmap"],
      ["plano-de-exemplo", "anunciado"],
      ["classe-de-exemplo", "kro"],
    ]);
  });

  it("conta em quantos servidores, além do kRO, o conteúdo já saiu", () => {
    const base = indiceDeExemplo().conteudos.find((c) => c.id === "classe-de-exemplo") as Conteudo;
    const com = (datas: Partial<Conteudo["datas"]>) =>
      situacaoDe({ ...base, datas: { ...base.datas, ...datas } });
    expect(com({ jRO: "2026-01" })).toBe("poucos");
    expect(com({ jRO: "2026-01", twRO: "2026-02" })).toBe("poucos");
    expect(com({ jRO: "2026-01", twRO: "2026-02", iRO: "2026-03" })).toBe("varios");
  });

  it("resume a situação no LATAM sem prometer o que não tem data", () => {
    expect(conteudo("masmorra-de-exemplo").fraseLatam).toBe("Desde 08/03/2022");
    expect(conteudo("episodio-de-exemplo").fraseLatam).toBe("Em parte, desde 10/2023");
    expect(conteudo("aneis-de-exemplo").fraseLatam).toBe("Previsto para o 1º tri/2027");
    expect(conteudo("classe-de-exemplo").fraseLatam).toBe("Sem previsão");
  });

  it("mostra a chegada em cada servidor e a espera desde o kRO", () => {
    expect(chegada("masmorra-de-exemplo", "kRO")).toEqual(
      jasmine.objectContaining({ texto: "15/01/2020", meses: null, espera: 0 }),
    );
    expect(chegada("masmorra-de-exemplo", "LATAM")).toEqual(
      jasmine.objectContaining({ texto: "08/03/2022", meses: 26, parte: false, prevista: false }),
    );
    expect(chegada("masmorra-de-exemplo", "thRO")?.texto).toBeNull();
    expect(chegada("episodio-de-exemplo", "LATAM")?.parte).toBeTrue();
  });

  it("separa a previsão do roadmap de uma data de verdade", () => {
    expect(chegada("aneis-de-exemplo", "LATAM")).toEqual(
      jasmine.objectContaining({ texto: "1º tri/2027", prevista: true, meses: null, espera: 0 }),
    );
  });

  it("usa o anúncio quando o kRO ainda não tem data", () => {
    expect(chegada("plano-de-exemplo", "kRO")?.texto).toBe("2027");
  });

  it("escreve a espera por extenso", () => {
    expect([29, 1, 0, -3, null].map(textoDaEspera)).toEqual([
      "29 meses depois do kRO",
      "1 mês depois do kRO",
      "no mesmo mês do kRO",
      "antes da data de referência do kRO",
      "",
    ]);
  });

  it("liga o que vem antes, o que vem depois e as mudanças", () => {
    const episodio = conteudo("episodio-de-exemplo");
    expect(episodio.antes.map((l) => l.id)).toEqual(["masmorra-de-exemplo"]);
    expect(episodio.depois.map((l) => l.id)).toEqual(["aneis-de-exemplo"]);
    expect(conteudo("arma-de-exemplo").mudancas.map((m) => m.titulo)).toEqual([
      "Atualização de cliente de exemplo",
      "Roadmap de exemplo publicado",
    ]);
  });

  it("ignora vínculo com um conteúdo que não existe", () => {
    const indice = indiceDeExemplo();
    indice.divergencias[0]?.nos.push("sumiu");
    indice.roadmap.fora.push({ id: "sumiu", nota: "x" });
    const r = montarRadar(indice, manifestoDeExemplo());
    expect(r.divergencias[0]?.conteudos.map((l) => l.id)).toEqual(["aneis-de-exemplo"]);
    expect(r.roadmap.fora.map((f) => f.conteudo.id)).toEqual(["classe-de-exemplo"]);
  });

  it("ordena pela estreia no kRO e usa a data de referência quando ela falta", () => {
    expect(ordenarPorEstreia(radar().conteudos).map((c) => c.id)).toEqual([
      "masmorra-de-exemplo",
      "episodio-de-exemplo",
      "aneis-de-exemplo",
      "arma-de-exemplo",
      "classe-de-exemplo",
      "plano-de-exemplo",
    ]);
  });

  it("diz de quando são os dados, uma data para o LATAM e outra para os demais", () => {
    const r = manifestoDeExemplo();
    expect(fraseDaConferencia(r)).toBe("LATAM conferido em 20/12/2026; os outros servidores, em 15/12/2026.");
    expect(fraseDaConferencia({ ...r, pesquisa_outros: r.gerado })).toBe("Conferido em 20/12/2026.");
  });

  it("alinha à direita só as colunas de números", () => {
    const linhas = [
      ["Pó", "2", "—", "60%"],
      ["Pedra", "1.500", "—", "4 a 6 horas por dia"],
    ];
    expect(colunasNumericas(linhas, 4)).toEqual([false, true, false, false]);
    expect(colunasNumericas([], 2)).toEqual([false, false]);
  });

  it("trata a categoria que não conhece como sistema", () => {
    expect([rotuloDaCategoria("qol"), rotuloDaCategoria("nova")]).toEqual(["Qualidade de vida", "Sistema"]);
  });

  it("junta as divergências do mesmo assunto", () => {
    const d = (grupo: string, texto: string) => ({ grupo, texto, conteudos: [] });
    expect(porGrupo([d("A", "1"), d("B", "2"), d("A", "3")]).map((g) => [g.grupo, g.itens.length])).toEqual([
      ["A", 2],
      ["B", 1],
    ]);
  });
});
