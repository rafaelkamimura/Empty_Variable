// Grupo novo a partir de um grupo ou de uma run que já aconteceu: o que GET /api/gestao/grupos/modelo
// devolve e as regras puras da tela (a data nova e o corpo do POST que cria o grupo).
import type { Pendencia } from "../../../shared/utils/pendencias";
import { partidaDe, ROTULO_TIPO_VAGA, type Vaga } from "./grupos.modelos";

/** De onde o grupo novo parte: um grupo (`?grupo=`) ou uma run (`?run=`). */
export type OrigemModelo = { readonly grupo: string } | { readonly run: string };

/** Uma vaga do modelo: a vaga como vai para o grupo novo, com os nomes para mostrar. */
export interface VagaModelo extends Vaga {
  /** Nome da classe reservada; null na vaga livre. */
  readonly classe: string | null;
  readonly personagem: { readonly nome: string; readonly jogador: string } | null;
}

/** Quem estava na origem e não pode mais ser escalado, com o motivo ("o personagem está inativo"). */
export interface ForaDoModelo {
  readonly nome: string;
  readonly motivo: string;
}

/** GET /api/gestao/grupos/modelo. */
export interface ModeloGrupo {
  /** `data`: ISO com fuso no grupo; o dia (meia-noite UTC) na run. */
  readonly origem: { readonly tipo: "GRUPO" | "RUN"; readonly id: string; readonly data: string };
  readonly instancia: { readonly id: string; readonly nome: string; readonly ativa: boolean };
  readonly vagas: readonly VagaModelo[];
  readonly fora: readonly ForaDoModelo[];
}

/** A origem pelos parâmetros do endereço; null sem nenhum ou com os dois. */
export function origemDoEndereco(grupo: string | undefined, run: string | undefined): OrigemModelo | null {
  if (grupo && !run) return { grupo };
  if (run && !grupo) return { run };
  return null;
}

/** Id do campo da data e hora do grupo novo (atributo `data-campo`). */
export const CAMPO_HORARIO_MODELO = "modelo.horario";

/** O que falta para criar: `horario` (datetime-local, São Paulo) precisa ser uma data futura. */
export function pendenciasModelo(horario: string, agora: number): Pendencia[] {
  const partida = partidaDe(horario);
  const instante = partida === null ? Number.NaN : Date.parse(partida);
  if (!Number.isFinite(instante))
    return [{ campo: CAMPO_HORARIO_MODELO, mensagem: "Informe a data e a hora." }];
  if (instante <= agora)
    return [{ campo: CAMPO_HORARIO_MODELO, mensagem: "Escolha uma data e hora no futuro." }];
  return [];
}

/** "Obrigatória · Mestre Celestial (importância 5)" ou "Livre". */
export function pedidoDaVaga(v: VagaModelo): string {
  if (v.tipo === "LIVRE") return ROTULO_TIPO_VAGA.LIVRE;
  return `${ROTULO_TIPO_VAGA[v.tipo]} · ${v.classe ?? "Classe indisponível"} (importância ${v.importancia})`;
}

/** Corpo do POST /api/gestao/grupos: as vagas do modelo, sem os nomes, na data nova (ISO com fuso). */
export function corpoDoModelo(m: ModeloGrupo, agendadoEm: string) {
  return {
    instanciaId: m.instancia.id,
    agendadoEm,
    vagas: m.vagas.map(({ tipo, classeId, importancia, personagemId }): Vaga => ({
      tipo,
      classeId,
      importancia,
      personagemId,
    })),
  };
}
