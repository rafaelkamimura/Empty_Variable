import { acoesRecentes, combate, contagens, serie, tempo, type Replay } from "./analise";
describe("Análise de replays", () => {
  const r: Replay = {
    hash: "x",
    versao: 1,
    gravado: "",
    personagens: 2,
    duracao: 220797,
    chefe: 20994,
    eventos: [
      [100, 1, 2, 1, 74, 0],
      [76478, 0, -20994, 1, 0, 30],
      [77200, 0, 1, -20994, 19, 100],
      [77378, 1, 2, -20994, 78, 0],
      [129202, 2, 1, 0, 0, 0],
      [129207, 2, 2, 0, 0, 0],
      [216784, 2, -20994, 0, 0, 0],
    ],
  };
  it("associa os golpes ao segundo correto, inclusive no intervalo final parcial", () => {
    const s = serie(
      [
        [500, 0, 1, -2, 0, 12],
        [1499, 0, 1, -2, 7, 8],
        [1500, 0, -2, 1, 0, 9],
        [1550, 1, 1, 1, 74, 0],
        [1600, 0, 1, -2, 0, 0],
        [1700, 0, 1, -2, 0, 1],
      ],
      500,
      1700,
    );
    expect(s.ponto(0).causado).toBe(20);
    expect(s.ponto(0).eventos.length).toBe(2);
    expect(s.ponto(1)).toEqual(jasmine.objectContaining({ de: 1500, ate: 1700, causado: 1, recebido: 9 }));
    expect(s.ponto(1).eventos.map((e) => e[0])).toEqual([1500, 1700]);
    expect(s.ponto(1).x).toBeCloseTo((100 * 1100) / 1200);
  });
  it("mostra apenas ações já ocorridas e inclui suporte dado ou recebido", () => {
    expect(acoesRecentes(r.eventos, 129207, null, 3000)).toEqual([r.eventos[5], r.eventos[4]]);
    expect(acoesRecentes(r.eventos, 129207, 1, 3000)).toEqual([r.eventos[4]]);
    expect(acoesRecentes(r.eventos, 216784, null, 3000)).toEqual([]);
    expect(acoesRecentes(r.eventos, 100, 1, 3000)).toEqual([r.eventos[0]]);
    expect(acoesRecentes(r.eventos, 3100, 1, 3000)).toEqual([]);
    expect(acoesRecentes(r.eventos, 77200, null, 3000)).toEqual([r.eventos[2], r.eventos[1]]);
    expect(acoesRecentes(r.eventos, 77378, 2, 3000)).toEqual([r.eventos[3]]);
    expect(acoesRecentes(r.eventos, 77378, 1, 3000)).toEqual([r.eventos[2], r.eventos[1]]);
  });
  it("separa preparação, mortes e abate", () => {
    expect(combate(r)).toEqual({ inicio: 76478, fim: 216784 });
    expect(tempo(129202, true)).toBe("02:09,202");
    expect(contagens(r.eventos).map((s) => s.n)).toEqual([1, 1]);
  });
  it("filtra o intervalo e mantém os totais ao isolar uma série", () => {
    expect(serie(r.eventos, 76478, 77200, 2)).toEqual(
      jasmine.objectContaining({ max: 30, causado: 100, recebido: 30 }),
    );
    expect(serie(r.eventos, 0, 70000).max).toBe(0);
  });
});
