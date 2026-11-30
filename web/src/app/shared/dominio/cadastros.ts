import type { ConfigPontuacao as ConfigMotor } from "@betel/scoring";

// Modelos e conversões dos cadastros do M3 (classes, parâmetros e itens).

export interface FuncaoClasse {
  id: string;
  nome: string;
  rank: number;
  padrao: boolean;
}

export interface Classe {
  id: string;
  nomeOficial: string;
  apelidoGrupo: string | null;
  ativa: boolean;
  funcoes: FuncaoClasse[];
}

export const TIPOS_ITEM = ["MATERIAL", "VISUAL", "CARTA", "OUTRO"] as const;
export type TipoItem = (typeof TIPOS_ITEM)[number];

export interface ItemCatalogo {
  id: string;
  nome: string;
  idJogo: number | null;
  tipo: TipoItem | null;
  negociavel: boolean | null;
  vinculadoConta: boolean | null;
  ativo: boolean;
  /** Épico II: preço vigente na loja (D21), nulo = fora da loja. */
  precoVigente: number | null;
  /** Épico II (D20): motivo de o item não poder ir para a loja; nulo = elegível. */
  motivoInelegivel: string | null;
  /** Épico II (D26): unidades do grupo reservadas para a Nebula. */
  reservaMinima: number;
  /** Épico II (D24): limite opcional por membro num período. */
  limitePorMembro: number | null;
  limitePeriodoDias: number | null;
}

/** Versão de parâmetros como a API devolve (centésimos e pontos-base). */
export interface VersaoParametros {
  id: string;
  versao: number;
  base: number;
  alphaCentesimos: number;
  sConcluidaCentesimos: number;
  sFalhaCentesimos: number;
  sAbortadaCentesimos: number;
  pctEssencialBp: number;
  pctImportanteBp: number;
  pctComplementarBp: number;
  tetoCredoresBp: number;
  vigenteDesde: string;
  criadaPorId: string | null;
}

export type ParametrosApi = Omit<VersaoParametros, "id" | "versao" | "vigenteDesde" | "criadaPorId">;

/**
 * Converte um decimal com até 2 casas para inteiro em centésimos (1,5 → 150).
 * Recusa mais casas em vez de arredondar: um valor de regra de negócio não pode mudar sem o admin ver.
 */
export function paraCentesimos(valor: number): number | null {
  if (!Number.isFinite(valor) || valor < 0) return null;
  const c = Math.round(valor * 100);
  return Math.abs(c - valor * 100) < 1e-6 ? c : null;
}

export function deCentesimos(c: number): number {
  return c / 100;
}

/**
 * Mesmo mapeamento da API (backend/src/cadastros/config-pontuacao.service.ts). O multiplicador do
 * encontro não está aqui: vem de cada instância (D44).
 */
export function paraConfigMotor(p: ParametrosApi): ConfigMotor {
  return {
    base: p.base,
    alphaCentesimos: p.alphaCentesimos,
    multiplicadorStatus: {
      CONCLUIDA: p.sConcluidaCentesimos,
      FALHA_CHEFE: p.sFalhaCentesimos,
      ABORTADA: p.sAbortadaCentesimos,
    },
    percentualCategoriaBp: {
      ESSENCIAL: p.pctEssencialBp,
      IMPORTANTE: p.pctImportanteBp,
      COMPLEMENTAR: p.pctComplementarBp,
    },
    tetoCredoresBp: p.tetoCredoresBp,
  };
}
