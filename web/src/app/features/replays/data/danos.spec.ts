import { danosPorAlvo, ordenarDanos, porHabilidade } from "./danos";
import type { Replay } from "./analise";
describe("Dano por chefe e personagem", () => {
  const r: Replay = {
    hash: "x",
    versao: 1,
    gravado: "",
    personagens: 2,
    duracao: 100,
    chefe: 10,
    identidade: {
      nomes: ["Ana", "Bia"],
      gravador: 1,
      arquivo: "teste.rrf",
      chefes: [
        { id: 10, nome: "Chefe" },
        { id: 11, nome: "Alma" },
      ],
    },
    eventos: [
      [1, 0, 2, -10, 0, 100],
      [2, 0, 1, -11, 0, 20],
      [3, 0, -10, 1, 0, 45],
      [4, 0, -11, 1, 0, 15],
      [5, 0, -1, -10, 0, 7],
      [6, 0, -10, -1, 0, 8],
    ],
  };
  it("preserva o nome, separa invocações e distingue as duas direções", () => {
    const d = danosPorAlvo(r, r.eventos, 10);
    expect(d.total).toEqual({ id: 10, nome: "Chefe", causado: 107, recebido: 45 });
    expect(d.jogadores[0]).toEqual({ id: 1, nome: "Ana", causado: 0, recebido: 45 });
    expect(d.jogadores[1].causado).toBe(100);
    expect(d.jogadores[2].causado).toBe(7);
    expect(danosPorAlvo(r, r.eventos, 0).total.recebido).toBe(60);
  });
  it("ordena nos dois sentidos sem misturar as invocações ou alterar a lista original", () => {
    const { jogadores } = danosPorAlvo(r, r.eventos, 10);
    expect(ordenarDanos(jogadores, "causado", true).map((j) => j.id)).toEqual([2, 1, -1]);
    expect(ordenarDanos(jogadores, "recebido", true).map((j) => j.id)).toEqual([1, 2, -1]);
    expect(ordenarDanos(jogadores, "causado", false).map((j) => j.id)).toEqual([1, 2, -1]);
    expect(ordenarDanos(jogadores, "recebido", false).map((j) => j.id)).toEqual([2, 1, -1]);
    expect(jogadores[0].id).toBe(1);
  });
  it("agrupa dano positivo do atacante por habilidade, sem contar conjurações nem outros alvos", () => {
    const eventos: Replay["eventos"] = [
      ...r.eventos,
      [7, 0, 2, -10, 5289, 90],
      [8, 0, 2, -10, 5289, 30],
      [9, 1, 2, -10, 5289, 0],
      [10, 0, 2, -11, 5289, 70],
    ];
    expect(porHabilidade(eventos, 10, 2).map((h) => [h.nome, h.dano])).toEqual([
      ["Talho Eterno", 120],
      ["Ataque básico", 100],
    ]);
    expect(porHabilidade(eventos, 10, 1)).toEqual([]);
    expect(porHabilidade(eventos, 0, 2)[0].dano).toBe(190);
  });
  it("funciona sem metadados antigos e respeita a janela", () => {
    const d = danosPorAlvo({ ...r, identidade: null }, r.eventos.slice(0, 1), 10);
    expect(d.jogadores[0].nome).toBe("Personagem 01");
    expect(d.total.causado).toBe(100);
  });
});
