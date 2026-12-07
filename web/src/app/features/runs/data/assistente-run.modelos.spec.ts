import type { VersaoParametros } from "../../../shared/dominio/cadastros";
import {
  credoresDe,
  destinoDoRegistro,
  type GrupoEscalado,
  instanciaInicial,
  nomeDoParticipante,
  rascunhoDeGrupo,
  sugestoesPorCategoria,
  textoTeto,
  vistasEmprestimos,
} from "./assistente-run.modelos";
import type { RascunhoNag4eyes } from "./nag4eyes.modelos";
import { cat, torre } from "./runs.modelos.spec";
import { novoParticipante, novoRascunho } from "./runs.modelos";

const v = {
  pctEssencialBp: 2000,
  pctImportanteBp: 1000,
  pctComplementarBp: 500,
  tetoCredoresBp: 5000,
} as VersaoParametros;

describe("Regras do assistente de run", () => {
  it("textos dos percentuais e do teto", () => {
    expect(sugestoesPorCategoria(v)).toEqual({ ESSENCIAL: "20%", IMPORTANTE: "10%", COMPLEMENTAR: "5%" });
    expect(textoTeto(v)).toBe("50%");
    expect(sugestoesPorCategoria(null).ESSENCIAL).toBe("");
  });

  it("nome do participante e credores sem o dono do personagem (C3)", () => {
    const p = { ...novoParticipante(), personagemId: "p-ana2" };
    expect(nomeDoParticipante(cat.jogadores, p)).toBe("Ana-Magus (Ana)");
    expect(nomeDoParticipante(cat.jogadores, novoParticipante())).toBe("Participante sem personagem");
    expect(credoresDe(cat.jogadores, p).map((j) => j.apelido)).toEqual(["Beto", "X", "Y"]);
  });

  it("instância inicial: a do rascunho, depois a Torre, depois a primeira", () => {
    const outra = { ...torre, id: "i-outra", codigo: "OUTRA" };
    const origem = { instancia: { id: "i-outra", nome: "Outra" } } as RascunhoNag4eyes;
    expect(instanciaInicial([torre, outra], origem.instancia?.id ?? null)?.id).toBe("i-outra");
    expect(instanciaInicial([outra, torre], null)?.id).toBe("i-torre");
    expect(instanciaInicial([outra], null)?.id).toBe("i-outra");
    expect(instanciaInicial([], null)).toBeUndefined();
  });

  it("grupo agendado: dia do grupo em São Paulo e os escalados, inclusive dois do mesmo jogador", () => {
    const grupo: GrupoEscalado = {
      id: "g-1",
      instancia: { id: "i-torre", nome: "Torre da Constelação" },
      agendadoEm: "2026-12-07T01:00:00.000Z",
      fechadoEm: "2026-12-07T02:06:00.000Z",
      canceladoEm: null,
      escalados: [
        { personagemId: "p-ana", classeId: "c-mtk" },
        { personagemId: "p-ana2", classeId: "c-magus" },
      ],
    };
    const base = novoRascunho("i-torre", "e-1");

    const r = rascunhoDeGrupo(grupo, base);

    // 01:00Z do dia 7 ainda é dia 6 em São Paulo.
    expect(r.data).toBe("2026-12-06");
    expect(r.instanciaId).toBe("i-torre");
    expect(r.participantes.map((p) => [p.personagemId, p.classeId, p.funcaoId])).toEqual([
      ["p-ana", "c-mtk", null],
      ["p-ana2", "c-magus", null],
    ]);
    // Sem ninguém escalado, fica a linha vazia do rascunho novo.
    expect(rascunhoDeGrupo({ ...grupo, escalados: [] }, base).participantes).toEqual(base.participantes);
  });

  it("destino: correção tem prioridade sobre o rascunho", () => {
    const origem = { id: "r-1" } as RascunhoNag4eyes;
    expect(destinoDoRegistro("run-1", "  erro de rank ", origem)).toEqual({
      tipo: "correcao",
      runId: "run-1",
      motivo: "erro de rank",
    });
    expect(destinoDoRegistro(null, "", origem)).toEqual({ tipo: "rascunho", rascunhoId: "r-1" });
    expect(destinoDoRegistro(null, "", null)).toEqual({ tipo: "nova" });
  });
});

describe("Vista do passo dos empréstimos", () => {
  it("monta nome, credores (sem o dono) e empréstimos por participante, como dados", () => {
    const p = { ...novoParticipante(), personagemId: "p-ana2" };
    const [v] = vistasEmprestimos(cat.jogadores, [p]);
    expect(v).toEqual({
      chave: p.chave,
      nome: "Ana-Magus (Ana)",
      credores: cat.jogadores.filter((j) => j.apelido !== "Ana"),
      emprestimos: [],
    });
  });
});
