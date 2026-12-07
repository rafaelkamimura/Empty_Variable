// Regras puras do assistente de run: textos da revisão, credores possíveis e instância inicial.
import type { CategoriaEmprestimo } from "@betel/scoring";
import type { VersaoParametros } from "../../../shared/dominio/cadastros";
import type { Instancia } from "../../../shared/dominio/instancias";
import type { RascunhoNag4eyes } from "./nag4eyes.modelos";
import type { DestinoRegistro } from "./runs.api";
import {
  type JogadorCadastro,
  novoParticipante,
  type RascunhoEmprestimo,
  type RascunhoParticipante,
  type RascunhoRun,
} from "./runs.modelos";

/** Grupo agendado como GET /api/gestao/grupos/:id/escalados devolve. */
export interface GrupoEscalado {
  readonly id: string;
  readonly instancia: { readonly id: string; readonly nome: string };
  /** ISO com fuso. */
  readonly agendadoEm: string;
  readonly fechadoEm: string | null;
  readonly canceladoEm: string | null;
  /** Quem está nas vagas, na ordem delas, com a classe do personagem. */
  readonly escalados: readonly { readonly personagemId: string; readonly classeId: string | null }[];
}

const FUSO_SAO_PAULO_MS = 3 * 60 * 60 * 1000;

/**
 * Pré-preenche o assistente com o grupo agendado: a data (dia do grupo em São Paulo) e quem está
 * escalado, cada um com a classe do personagem (sem função escolhida, vale a padrão da classe). A
 * instância fica a de `base`. Sem ninguém escalado, os participantes de `base` ficam. Resultado,
 * encontro, empréstimos e drops continuam com o gestor.
 */
export function rascunhoDeGrupo(g: GrupoEscalado, base: RascunhoRun): RascunhoRun {
  const instante = Date.parse(g.agendadoEm);
  return {
    ...base,
    data: Number.isFinite(instante)
      ? new Date(instante - FUSO_SAO_PAULO_MS).toISOString().slice(0, 10)
      : base.data,
    participantes:
      g.escalados.length === 0
        ? base.participantes
        : g.escalados.map((e) => ({
            ...novoParticipante(),
            personagemId: e.personagemId,
            classeId: e.classeId,
          })),
  };
}

const pct = (bp: number | undefined): string => (bp === undefined ? "" : `${bp / 100}%`);

/** Percentual sugerido por categoria de empréstimo ("25%"). */
export function sugestoesPorCategoria(v: VersaoParametros | null): Record<CategoriaEmprestimo, string> {
  return {
    ESSENCIAL: pct(v?.pctEssencialBp),
    IMPORTANTE: pct(v?.pctImportanteBp),
    COMPLEMENTAR: pct(v?.pctComplementarBp),
  };
}

/** Teto dos credores somados ("50%"). */
export function textoTeto(v: VersaoParametros | null): string {
  return `${(v?.tetoCredoresBp ?? 0) / 100}%`;
}

/** "Nome (Jogador)" do participante. */
export function nomeDoParticipante(jogadores: readonly JogadorCadastro[], p: RascunhoParticipante): string {
  for (const j of jogadores) {
    const pp = j.personagens.find((x) => x.id === p.personagemId);
    if (pp !== undefined) return `${pp.nome} (${j.apelido})`;
  }
  return "Participante sem personagem";
}

/** Quem pode emprestar ao participante: todos menos o dono do personagem (C3). */
export function credoresDe(
  jogadores: readonly JogadorCadastro[],
  p: RascunhoParticipante,
): JogadorCadastro[] {
  const dono = jogadores.find((j) => j.personagens.some((x) => x.id === p.personagemId))?.id;
  return jogadores.filter((j) => j.id !== dono);
}

/**
 * Instância de onde a run veio (rascunho do nag4eyes ou grupo agendado) ou a Torre, se puderem
 * receber runs; senão, a primeira disponível.
 */
export function instanciaInicial(
  disponiveis: readonly Instancia[],
  preferidaId: string | null,
): Instancia | undefined {
  return (
    disponiveis.find((i) => preferidaId !== null && i.id === preferidaId) ??
    disponiveis.find((i) => i.codigo === "TORRE_CONSTELACAO") ??
    disponiveis[0]
  );
}

/** Para onde vai o registro: correção (US-07), confirmação de rascunho do nag4eyes ou run nova. */
export function destinoDoRegistro(
  correcaoDe: string | null,
  motivo: string,
  origem: RascunhoNag4eyes | null,
): DestinoRegistro {
  if (correcaoDe !== null) return { tipo: "correcao", runId: correcaoDe, motivo: motivo.trim() };
  if (origem !== null) return { tipo: "rascunho", rascunhoId: origem.id };
  return { tipo: "nova" };
}

/** Participante como o passo dos empréstimos mostra: nome pronto e quem pode emprestar a ele. */
export interface VistaEmprestimos {
  readonly chave: string;
  /** "Nome (Jogador)". */
  readonly nome: string;
  /** Todos os jogadores menos o dono do personagem (C3). */
  readonly credores: readonly JogadorCadastro[];
  readonly emprestimos: readonly RascunhoEmprestimo[];
}

export function vistasEmprestimos(
  jogadores: readonly JogadorCadastro[],
  participantes: readonly RascunhoParticipante[],
): VistaEmprestimos[] {
  return participantes.map((p) => ({
    chave: p.chave,
    nome: nomeDoParticipante(jogadores, p),
    credores: credoresDe(jogadores, p),
    emprestimos: p.emprestimos,
  }));
}
