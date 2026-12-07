import {
  campoVaga,
  candidatos,
  type ClasseGrupo,
  comComposicao,
  comVaga,
  corpoEscala,
  faltamObrigatorias,
  type Grupo,
  horarioDe,
  partidaDe,
  pendenciasComposicao,
  pendenciasReagendamento,
  type PersonagemGrupo,
  preenchidas,
  resumoReservas,
  situacaoGrupo,
  type Vaga,
  vagasIniciais,
} from "./grupos.modelos";

export const classesGrupo: ClasseGrupo[] = [
  { id: "c-mtk", nomeOficial: "Mestre Celestial", grupo: "1-1" },
  { id: "c-ani", nomeOficial: "Animista", grupo: "2-2" },
];

export const personagensGrupo: PersonagemGrupo[] = [
  { id: "p-ana", nome: "Ana-MTK", classeId: "c-mtk", jogadorId: "j-ana", jogador: { apelido: "Ana" } },
  { id: "p-ana2", nome: "Ana-Ani", classeId: "c-ani", jogadorId: "j-ana", jogador: { apelido: "Ana" } },
  { id: "p-beto", nome: "Beto-MTK", classeId: "c-mtk", jogadorId: "j-beto", jogador: { apelido: "Beto" } },
];

/** As 12 vagas com uma obrigatória na vaga `i` (sem classe nem importância). */
const comObrigatoria = (vagas: readonly Vaga[], i: number) => comVaga(vagas, i, { tipo: "OBRIGATORIA" });

describe("Regras dos grupos de instância", () => {
  it("candidatos: classe da reserva, sem repetir personagem, e outro personagem do mesmo jogador serve", () => {
    let vagas = comVaga(comObrigatoria(vagasIniciais(), 0), 0, { classeId: "c-mtk", importancia: 5 });
    expect(candidatos(vagas, 0, personagensGrupo).map((p) => p.id)).toEqual(["p-ana", "p-beto"]);
    vagas = comVaga(vagas, 1, { personagemId: "p-ana2" });
    // Ana já está na vaga 2 com outro personagem: a Ana-MTK ainda serve na obrigatória.
    expect(candidatos(vagas, 0, personagensGrupo).map((p) => p.id)).toEqual(["p-ana", "p-beto"]);
    // Na vaga livre da Ana: qualquer personagem que não esteja em outra vaga.
    expect(candidatos(vagas, 1, personagensGrupo).map((p) => p.id)).toEqual(["p-ana", "p-ana2", "p-beto"]);
    vagas = comVaga(vagas, 0, { personagemId: "p-ana" });
    expect(candidatos(vagas, 1, personagensGrupo).map((p) => p.id)).toEqual(["p-ana2", "p-beto"]);
    expect(candidatos(vagas, 2, personagensGrupo).map((p) => p.id)).toEqual(["p-beto"]);
    expect(candidatos(vagas, 99, personagensGrupo)).toEqual([]);
  });

  it("conta preenchidas e obrigatórias faltando", () => {
    const vagas = comVaga(comObrigatoria(comObrigatoria(vagasIniciais(), 0), 1), 0, {
      personagemId: "p-ana",
    });
    expect(preenchidas(vagas)).toBe(1);
    expect(faltamObrigatorias(vagas)).toBe(1);
  });

  it("resumo das reservas e partida com o fuso de São Paulo", () => {
    const vagas = comVaga(comObrigatoria(vagasIniciais(), 0), 0, {
      classeId: "c-mtk",
      importancia: 5,
    });
    expect(resumoReservas(vagas, "OBRIGATORIA", classesGrupo)).toBe("Mestre Celestial (importância 5)");
    expect(resumoReservas(vagas, "SECUNDARIA", classesGrupo)).toBe("Nenhuma");
    expect(partidaDe("2026-11-24T20:30")).toBe("2026-11-24T20:30:00-03:00");
    expect(partidaDe("")).toBeNull();
  });

  it("horário do grupo no campo: ISO com fuso vira datetime-local de São Paulo, ida e volta", () => {
    expect(horarioDe("2026-12-06T23:00:00.000Z")).toBe("2026-12-06T20:00");
    expect(horarioDe("2026-12-07T01:00:00.000Z")).toBe("2026-12-06T22:00");
    expect(Date.parse(partidaDe(horarioDe("2026-12-07T01:00:00.000Z"))!)).toBe(
      Date.parse("2026-12-07T01:00:00.000Z"),
    );
    expect(horarioDe("")).toBe("");
  });

  it("reagendar: pede data futura e diferente da atual", () => {
    const atual = "2026-12-06T23:00:00.000Z";
    const agora = Date.parse("2026-12-06T19:00:00.000Z");
    const mensagem = (horario: string) => pendenciasReagendamento(horario, atual, agora)[0]?.mensagem;
    expect(mensagem("")).toBe("Informe a data e a hora.");
    expect(mensagem("2026-13-40T99:99")).toBe("Informe a data e a hora.");
    expect(mensagem("2026-12-06T15:00")).toBe("Escolha uma data e hora no futuro.");
    expect(mensagem("2026-12-06T20:00")).toBe("Escolha um horário diferente do atual.");
    expect(pendenciasReagendamento("2026-12-06T22:00", atual, agora)).toEqual([]);
  });

  it("corpo da escala leva a ocupação que a tela viu", () => {
    const g: Grupo = {
      id: "g1",
      instancia: { id: "i", nome: "Torre" },
      agendadoEm: "",
      fechadoEm: null,
      canceladoEm: null,
      vagas: comVaga(vagasIniciais(), 0, { personagemId: "p-ana" }),
    };
    const novas = comVaga(g.vagas, 1, { personagemId: "p-beto" });
    const corpo = corpoEscala(g, novas, true);
    expect(corpo.fechar).toBeTrue();
    expect(corpo.ocupacaoAnterior.slice(0, 2)).toEqual(["p-ana", null]);
    expect(corpo.vagas).toBe(novas);
  });

  it("corpo da escala leva a composição que a tela viu, sem o ocupante", () => {
    const vistas = comVaga(vagasIniciais(), 0, {
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 5,
      personagemId: "p-ana",
    });
    const g: Grupo = {
      id: "g1",
      instancia: { id: "i", nome: "Torre" },
      agendadoEm: "",
      fechadoEm: null,
      canceladoEm: null,
      vagas: vistas,
    };
    const corpo = corpoEscala(g, comComposicao(vistas, 0, { classeId: "c-ani" }, personagensGrupo), false);
    expect(corpo.composicaoAnterior[0]).toEqual({ tipo: "OBRIGATORIA", classeId: "c-mtk", importancia: 5 });
    expect(corpo.composicaoAnterior[1]).toEqual({ tipo: "LIVRE", classeId: null, importancia: null });
    expect(corpo.vagas[0]?.classeId).toBe("c-ani");
  });

  it("situação do grupo: o cancelamento vale mais que o fechamento", () => {
    expect(situacaoGrupo({ fechadoEm: null, canceladoEm: null })).toBe("ABERTO");
    expect(situacaoGrupo({ fechadoEm: "2026-12-01T00:00:00.000Z", canceladoEm: null })).toBe("FECHADO");
    expect(
      situacaoGrupo({ fechadoEm: "2026-12-01T00:00:00.000Z", canceladoEm: "2026-12-01T01:00:00.000Z" }),
    ).toBe("CANCELADO");
  });

  it("comComposicao: outra classe tira quem não é dela; a mesma classe e a vaga livre mantêm", () => {
    const vagas = comVaga(vagasIniciais(), 0, {
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 5,
      personagemId: "p-ana",
    });
    expect(comComposicao(vagas, 0, { classeId: "c-ani" }, personagensGrupo)[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-ani",
      importancia: 5,
      personagemId: null,
    });
    expect(comComposicao(vagas, 0, { importancia: 2 }, personagensGrupo)[0]).toEqual({
      tipo: "OBRIGATORIA",
      classeId: "c-mtk",
      importancia: 2,
      personagemId: "p-ana",
    });
    expect(comComposicao(vagas, 0, { tipo: "LIVRE" }, personagensGrupo)[0]).toEqual({
      tipo: "LIVRE",
      classeId: null,
      importancia: null,
      personagemId: "p-ana",
    });
    // As outras vagas não mudam.
    expect(comComposicao(vagas, 0, { tipo: "LIVRE" }, personagensGrupo)[1]).toBe(vagas[1]);
  });

  it("comComposicao: a livre que vira reserva fica sem classe até a escolha, e o ocupante espera", () => {
    const vagas = comVaga(vagasIniciais(), 3, { personagemId: "p-beto" });
    const reserva = comComposicao(vagas, 3, { tipo: "SECUNDARIA" }, personagensGrupo);
    expect(reserva[3]).toEqual({
      tipo: "SECUNDARIA",
      classeId: null,
      importancia: null,
      personagemId: "p-beto",
    });
    expect(pendenciasComposicao(reserva)).toEqual([
      { campo: campoVaga.classe(3), mensagem: "Escolha a classe.", contexto: "Vaga 4" },
      { campo: campoVaga.importancia(3), mensagem: "Escolha a importância.", contexto: "Vaga 4" },
    ]);
    const pronta = comComposicao(reserva, 3, { classeId: "c-mtk", importancia: 1 }, personagensGrupo);
    expect(pronta[3]?.personagemId).toBe("p-beto");
    expect(pendenciasComposicao(pronta)).toEqual([]);
    expect(comComposicao(reserva, 3, { classeId: "c-ani" }, personagensGrupo)[3]?.personagemId).toBeNull();
  });
});
