import {
  CAMPO_HORARIO_MODELO,
  corpoDoModelo,
  type ModeloGrupo,
  origemDoEndereco,
  pedidoDaVaga,
  pendenciasModelo,
  type VagaModelo,
} from "./modelo-grupo.modelos";

const livre: VagaModelo = {
  tipo: "LIVRE",
  classeId: null,
  importancia: null,
  personagemId: null,
  classe: null,
  personagem: null,
};
const mtk: VagaModelo = {
  tipo: "OBRIGATORIA",
  classeId: "c-mtk",
  importancia: 5,
  personagemId: "p-ana",
  classe: "Mestre Celestial",
  personagem: { nome: "Ana-MTK", jogador: "Ana" },
};

export const modeloDeGrupo: ModeloGrupo = {
  origem: { tipo: "GRUPO", id: "g-1", data: "2026-12-13T23:30:00.000Z" },
  instancia: { id: "i-torre", nome: "Torre da Constelação", ativa: true },
  vagas: [mtk, ...Array.from({ length: 11 }, () => livre)],
  fora: [{ nome: "Beto-GX", motivo: "o personagem está inativo" }],
};

describe("modelo de grupo", () => {
  it("a origem vem de um parâmetro só", () => {
    expect(origemDoEndereco("g-1", undefined)).toEqual({ grupo: "g-1" });
    expect(origemDoEndereco(undefined, "r-1")).toEqual({ run: "r-1" });
    expect(origemDoEndereco(undefined, undefined)).toBeNull();
    expect(origemDoEndereco("g-1", "r-1")).toBeNull();
  });

  it("a data nova precisa existir e estar no futuro", () => {
    const agora = Date.parse("2026-12-13T23:00:00-03:00");
    expect(pendenciasModelo("", agora)).toEqual([
      { campo: CAMPO_HORARIO_MODELO, mensagem: "Informe a data e a hora." },
    ]);
    expect(pendenciasModelo("2026-12-13T22:00", agora)).toEqual([
      { campo: CAMPO_HORARIO_MODELO, mensagem: "Escolha uma data e hora no futuro." },
    ]);
    expect(pendenciasModelo("2026-12-16T21:00", agora)).toEqual([]);
  });

  it("descreve o que a vaga pede", () => {
    expect(pedidoDaVaga(mtk)).toBe("Obrigatória · Mestre Celestial (importância 5)");
    expect(pedidoDaVaga(livre)).toBe("Livre");
    expect(pedidoDaVaga({ ...mtk, tipo: "SECUNDARIA", classe: null })).toBe(
      "Secundária · Classe indisponível (importância 5)",
    );
  });

  it("o corpo leva as vagas sem os nomes, na data nova", () => {
    const corpo = corpoDoModelo(modeloDeGrupo, "2026-12-16T21:00:00-03:00");
    expect(corpo.instanciaId).toBe("i-torre");
    expect(corpo.agendadoEm).toBe("2026-12-16T21:00:00-03:00");
    expect(corpo.vagas.length).toBe(12);
    expect(corpo.vagas[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 5,
      personagemId: "p-ana",
    });
  });
});
