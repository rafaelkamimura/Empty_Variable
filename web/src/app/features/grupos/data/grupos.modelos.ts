// Grupos de instância (escala com 12 vagas): tipos do contrato e regras puras da gestão.
// Uma vaga OBRIGATORIA precisa estar preenchida para fechar o grupo; uma SECUNDARIA reserva a
// classe e pode ficar aberta; uma LIVRE aceita qualquer classe. A gestão pode escalar mais de um
// personagem do mesmo jogador; pela inscrição, o membro entra com um só.
// A composição (tipo, classe e importância de cada vaga) pode mudar enquanto o grupo está aberto.
import type { Pendencia } from "../../../shared/utils/pendencias";

export type TipoVaga = "OBRIGATORIA" | "SECUNDARIA" | "LIVRE";
export type TipoReserva = Exclude<TipoVaga, "LIVRE">;

export const TOTAL_VAGAS = 12;

export const ROTULO_TIPO_VAGA: Readonly<Record<TipoVaga, string>> = {
  OBRIGATORIA: "Obrigatória",
  SECUNDARIA: "Secundária",
  LIVRE: "Livre",
};

export interface Vaga {
  readonly tipo: TipoVaga;
  readonly classeId: string | null;
  /** 1 a 5 nas reservas; null nas livres. */
  readonly importancia: number | null;
  readonly personagemId: string | null;
}

/** O que a vaga pede, sem quem a ocupa. */
export type Composicao = Pick<Vaga, "tipo" | "classeId" | "importancia">;

export interface InstanciaGrupo {
  readonly id: string;
  readonly nome: string;
}

export interface ClasseGrupo {
  readonly id: string;
  readonly nomeOficial: string;
  /** Grupo da classe na LATAM ("1-1", "2-2", "Outras"…), para o optgroup. */
  readonly grupo: string;
}

export interface PersonagemGrupo {
  readonly id: string;
  readonly nome: string;
  readonly classeId: string | null;
  readonly jogadorId: string;
  readonly jogador: { readonly apelido: string };
}

/** GET /api/gestao/grupos/opcoes. */
export interface OpcoesGrupos {
  readonly instancias: readonly InstanciaGrupo[];
  readonly classes: readonly ClasseGrupo[];
  readonly personagens: readonly PersonagemGrupo[];
}

/** Um grupo como GET /api/gestao/grupos devolve. */
export interface Grupo {
  readonly id: string;
  readonly instancia: InstanciaGrupo;
  /** ISO com fuso. */
  readonly agendadoEm: string;
  readonly fechadoEm: string | null;
  /** Cancelado pela gestão: fora da agenda dos membros e sem mais inscrição nem escala. */
  readonly canceladoEm: string | null;
  readonly vagas: readonly Vaga[];
}

/** Resposta de POST e PATCH: o grupo sem a instância. */
export type GrupoSalvo = Omit<Grupo, "instancia">;

export type SituacaoGrupo = "ABERTO" | "FECHADO" | "CANCELADO";

export const ROTULO_SITUACAO_GRUPO: Readonly<Record<SituacaoGrupo, string>> = {
  ABERTO: "Aberto",
  FECHADO: "Fechado",
  CANCELADO: "Cancelado",
};

/** O cancelamento vale mais que o fechamento: um grupo fechado e depois cancelado está cancelado. */
export function situacaoGrupo(g: Pick<Grupo, "fechadoEm" | "canceladoEm">): SituacaoGrupo {
  if (g.canceladoEm !== null) return "CANCELADO";
  return g.fechadoEm !== null ? "FECHADO" : "ABERTO";
}

export const vagaLivre = (): Vaga => ({
  tipo: "LIVRE",
  classeId: null,
  importancia: null,
  personagemId: null,
});

export function vagasIniciais(): Vaga[] {
  return Array.from({ length: TOTAL_VAGAS }, vagaLivre);
}

export function comVaga(vagas: readonly Vaga[], i: number, parte: Partial<Vaga>): readonly Vaga[] {
  return vagas.map((v, j) => (j === i ? { ...v, ...parte } : v));
}

export const preenchidas = (vagas: readonly Vaga[]): number => vagas.filter((v) => v.personagemId).length;

export const faltamObrigatorias = (vagas: readonly Vaga[]): number =>
  vagas.filter((v) => v.tipo === "OBRIGATORIA" && !v.personagemId).length;

/**
 * Quem pode ocupar a vaga `i`: o ocupante atual, ou um personagem da classe da reserva (qualquer
 * classe, se livre) que ainda não está em outra vaga. O jogador pode ter outro personagem no grupo.
 */
export function candidatos(
  vagas: readonly Vaga[],
  i: number,
  personagens: readonly PersonagemGrupo[],
): PersonagemGrupo[] {
  const vaga = vagas[i];
  if (vaga === undefined) return [];
  const ocupados = new Set(vagas.flatMap((v, j) => (j !== i && v.personagemId ? [v.personagemId] : [])));
  return personagens.filter(
    (p) =>
      p.id === vaga.personagemId ||
      (!ocupados.has(p.id) && (vaga.tipo === "LIVRE" || p.classeId === vaga.classeId)),
  );
}

/** "Mestre Celestial (importância 5), Animista (importância 2)" ou "Nenhuma". */
export function resumoReservas(
  vagas: readonly Pick<Vaga, "tipo" | "classeId" | "importancia">[],
  tipo: TipoReserva,
  classes: readonly ClasseGrupo[],
): string {
  const nomes = new Map(classes.map((c) => [c.id, c.nomeOficial]));
  const lista = vagas
    .filter((v) => v.tipo === tipo)
    .map(
      (v) =>
        `${(v.classeId && nomes.get(v.classeId)) || "Classe indisponível"} (importância ${v.importancia})`,
    );
  return lista.join(", ") || "Nenhuma";
}

/** "2026-11-24T20:30" (datetime-local, horário de São Paulo) → ISO com fuso, ou null. */
export function partidaDe(horario: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(horario) ? `${horario}:00-03:00` : null;
}

const FUSO_SAO_PAULO_MS = 3 * 60 * 60 * 1000;

/** ISO com fuso → "2026-11-24T20:30" (datetime-local, horário de São Paulo); "" se não for data. */
export function horarioDe(iso: string): string {
  const instante = Date.parse(iso);
  return Number.isFinite(instante) ? new Date(instante - FUSO_SAO_PAULO_MS).toISOString().slice(0, 16) : "";
}

/** Id do campo da nova data e hora de um grupo (atributo `data-campo`). */
export const CAMPO_REAGENDAMENTO = "grupo.novoHorario";

/**
 * O que falta para mudar a data e hora do grupo: `horario` (datetime-local, São Paulo) precisa ser
 * uma data futura e diferente da que o grupo já tem (`atual`, ISO com fuso).
 */
export function pendenciasReagendamento(horario: string, atual: string, agora: number): Pendencia[] {
  const partida = partidaDe(horario);
  const pendencia = (mensagem: string): Pendencia[] => [{ campo: CAMPO_REAGENDAMENTO, mensagem }];
  if (partida === null) return pendencia("Informe a data e a hora.");
  const instante = Date.parse(partida);
  if (!Number.isFinite(instante)) return pendencia("Informe a data e a hora.");
  if (instante <= agora) return pendencia("Escolha uma data e hora no futuro.");
  if (instante === Date.parse(atual)) return pendencia("Escolha um horário diferente do atual.");
  return [];
}

/** Ids dos campos da composição de uma vaga (atributo `data-campo`), pela posição (0 a 11). */
export const campoVaga = {
  tipo: (i: number) => `vagas.${i}.tipo`,
  classe: (i: number) => `vagas.${i}.classeId`,
  importancia: (i: number) => `vagas.${i}.importancia`,
};

/**
 * Troca o que a vaga `i` pede. Virando livre, perde a classe e a importância e mantém quem já
 * estava nela; com outra classe, quem a ocupava sai se o personagem não for dessa classe.
 */
export function comComposicao(
  vagas: readonly Vaga[],
  i: number,
  parte: Partial<Composicao>,
  personagens: readonly PersonagemGrupo[],
): readonly Vaga[] {
  return vagas.map((v, j) => {
    if (j !== i) return v;
    const tipo = parte.tipo ?? v.tipo;
    if (tipo === "LIVRE") return { ...vagaLivre(), personagemId: v.personagemId };
    const classeId = parte.classeId !== undefined ? parte.classeId : v.classeId;
    const importancia = parte.importancia !== undefined ? parte.importancia : v.importancia;
    const ocupante = personagens.find((p) => p.id === v.personagemId);
    const sai = v.personagemId !== null && classeId !== null && ocupante?.classeId !== classeId;
    return { tipo, classeId, importancia, personagemId: sai ? null : v.personagemId };
  });
}

/** O que falta na composição: toda reserva precisa de classe e de importância. */
export function pendenciasComposicao(vagas: readonly Vaga[]): Pendencia[] {
  return vagas.flatMap((v, i) => {
    if (v.tipo === "LIVRE") return [];
    const contexto = `Vaga ${i + 1}`;
    const lista: Pendencia[] = [];
    if (v.classeId === null)
      lista.push({ campo: campoVaga.classe(i), mensagem: "Escolha a classe.", contexto });
    if (v.importancia === null)
      lista.push({ campo: campoVaga.importancia(i), mensagem: "Escolha a importância.", contexto });
    return lista;
  });
}

const composicaoDe = ({ tipo, classeId, importancia }: Vaga): Composicao => ({ tipo, classeId, importancia });

/**
 * Corpo do PATCH de um grupo: as vagas, e a ocupação e a composição que a tela viu (o servidor
 * recusa se alguma mudou desde então).
 */
export function corpoEscala(grupo: Grupo, vagas: readonly Vaga[], fechar: boolean) {
  return {
    vagas,
    fechar,
    ocupacaoAnterior: grupo.vagas.map((v) => v.personagemId),
    composicaoAnterior: grupo.vagas.map(composicaoDe),
  };
}
