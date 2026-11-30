// Épico IV, M15 (D43 a D46): instâncias como a API devolve, rótulos e regras de exibição.

export type RetornoInstancia = "DIARIO" | "TRES_DIAS" | "HORAS" | "SEMANAL" | "OUTRO";
export type ModoInstancia = "SOLO" | "GRUPO";
export type DificuldadeInstancia = "FACIL" | "MEDIA" | "DIFICIL";

export const ROTULO_RETORNO: Record<RetornoInstancia, string> = {
  DIARIO: "Diário",
  TRES_DIAS: "A cada 3 dias",
  HORAS: "Em horas",
  SEMANAL: "Semanal",
  OUTRO: "Outro",
};
export const ROTULO_MODO: Record<ModoInstancia, string> = { SOLO: "Solo", GRUPO: "Grupo" };
export const ROTULO_DIFICULDADE: Record<DificuldadeInstancia, string> = {
  FACIL: "Fácil",
  MEDIA: "Média",
  DIFICIL: "Difícil",
};

export interface EncontroInstancia {
  id: string;
  nome: string;
  codigo: string | null;
  multiplicadorCentesimos: number;
}

export interface FuncaoInstancia {
  id: string;
  nome: string;
  rank: number;
  padrao: boolean;
  classe: { id: string; nomeOficial: string; apelidoGrupo: string | null; ativa: boolean };
}

export interface Instancia {
  id: string;
  nome: string;
  codigo: string | null;
  ativa: boolean;
  nivelMinimo: number | null;
  retorno: RetornoInstancia | null;
  modo: ModoInstancia | null;
  dificuldade: DificuldadeInstancia | null;
  requisito: string | null;
  premiacao: string | null;
  vigente: {
    id: string;
    versao: number;
    vigenteDesde: string;
    criadaPor: { discordUsername: string } | null;
    encontros: EncontroInstancia[];
    funcoes: FuncaoInstancia[];
  } | null;
}

export interface VersaoHistorico {
  id: string;
  versao: number;
  vigenteDesde: string;
  criadaPor: { discordUsername: string } | null;
  runs: number;
  encontros: { nome: string; multiplicadorCentesimos: number }[];
  funcoes: { nome: string; rank: number; padrao: boolean; classe: string }[];
}

export interface ReferenciaInstancia {
  nome: string;
  nivelMinimo: number | null;
  retorno: RetornoInstancia;
  detalheRetorno: string | null;
  modo: ModoInstancia | null;
  dificuldade: DificuldadeInstancia | null;
  requisito: string | null;
  premiacao: string | null;
}

/** Só instâncias ativas e com funções recebem runs (CT-146). */
export function recebeRun(i: Instancia): boolean {
  return i.ativa && (i.vigente?.funcoes.length ?? 0) > 0;
}

/** Situação para o selo do cartão. */
export function situacaoInstancia(i: Instancia): {
  texto: string;
  tipo: "ativa" | "sem-funcoes" | "inativa";
} {
  if ((i.vigente?.funcoes.length ?? 0) === 0) return { texto: "Sem funções", tipo: "sem-funcoes" };
  return i.ativa ? { texto: "Ativa", tipo: "ativa" } : { texto: "Inativa", tipo: "inativa" };
}

/** "×1,5" a partir de centésimos. */
export function textoMultiplicador(centesimos: number): string {
  return `×${(centesimos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`;
}
