// Motor de contas do simulador de encantamentos. O código vem de `crafts/motor.mjs` do Radar, copiado
// sem alteração por scripts/sincronizar.mjs; aqui ficam só os tipos.
import * as copia from "../vendor/motor.mjs";
import type {
  ChanceDoSorteio,
  Custo,
  Entrada,
  Linha,
  Quantidades,
  ResultadoDaSubida,
  Slot,
  Subida,
  TabelaDeGrau,
  Variante,
} from "./tipos.js";

/** Zeny e quantidade por id de item. As quantidades podem ser médias, com casas decimais. */
export interface CustoTotal {
  z: number;
  [item: string]: number;
}
export type Sorteador = () => number;

export interface MetaDoSlot {
  n: number;
  /** Linhas que servem. */
  linhas: string[];
  /** Nível a alcançar; padrão 1. */
  alvo?: number;
  /** Menor nível aceito no sorteio; padrão 1. */
  min?: number;
  /** Índice da entrada escolhida; padrão 0. */
  via?: number;
  /** Ação escolhida pela pessoa em cada nível. */
  rota?: Record<number, number>;
}
/** Custo fixo antes dos encantos, como fabricar a peça. */
export interface CustoBase extends Custo {
  r: string;
  vezes?: number;
}
export interface PassoDaSubida {
  linha: string;
  de: number;
  vezes: number;
  acao: Subida;
  opcoes: Subida[];
  i: number;
}
export interface CustoDaSubida {
  custo: CustoTotal;
  tentativas: number;
  rota: Record<number, number>;
  passos: PassoDaSubida[];
}
export type EtapaDaMeta =
  | { tipo: "base"; r: string; vezes: number; custo: CustoTotal }
  | { tipo: "entrar"; n: number; vezes: number; q: number; custo: CustoTotal; sorteio: boolean }
  | { tipo: "reset"; vezes: number; custo: CustoTotal }
  | { tipo: "subir"; n: number; vezes: number; custo: CustoTotal; passos: PassoDaSubida[] };
export interface CustoDaMeta {
  erro?: undefined;
  total: CustoTotal;
  ciclos: number;
  resets: number;
  etapas: EtapaDaMeta[];
  /** Verdadeiro quando o custo depende de sorte. */
  sorte: boolean;
}
export interface ErroDaConta {
  erro: string;
}
export interface Materiais {
  falta: Quantidades;
  fabrica: Quantidades;
  usado: Quantidades;
  z: number;
  zenyDeCraft: number;
}
export interface CustoDoGrau {
  erro?: undefined;
  etapas: { de: number; p: number; vezes: number; custo: CustoTotal }[];
  total: CustoTotal;
  tentativas: number;
  /** Chance de a peça sobreviver a todas as etapas. */
  sobrevive: number;
}

interface Motor {
  /** Soma `b` × `k` em `a` e devolve `a`. */
  soma: (a: CustoTotal, b: Record<string, number>, k?: number) => CustoTotal;
  custoDe: (x: Partial<Custo>) => CustoTotal;
  serve: (x: Pick<Entrada, "so">, linha: string) => boolean;
  slotDe: (v: Variante, n: number) => Slot | undefined;
  linhaDe: (slot: Slot, id: string) => Linha | undefined;
  acoes: (slot: Slot, linha: string, nivel: number) => Subida[];
  valor: (custo: Record<string, number>, precos: Record<string, number>) => number;
  /** null quando não dá para chegar ao alvo. */
  subida: (
    slot: Slot,
    linha: string,
    de: number,
    alvo: number,
    opcoes?: { linhaFinal?: string; escolhas?: Record<number, number>; precos?: Record<string, number> },
  ) => CustoDaSubida | null;
  custoMeta: (
    v: Variante,
    meta: MetaDoSlot[],
    opcoes?: { precos?: Record<string, number>; base?: CustoBase[] },
  ) => CustoDaMeta | ErroDaConta;
  /** Custo de cada rodada simulada; null quando demoraria demais. */
  rodadas: (
    v: Variante,
    meta: MetaDoSlot[],
    opcoes?: {
      precos?: Record<string, number>;
      base?: CustoBase[];
      n?: number;
      passos?: number;
      rnd?: Sorteador;
    },
  ) => CustoTotal[] | null;
  percentil: (lista: CustoTotal[], id: string, p: number) => number;
  sorteia: (tab: ChanceDoSorteio[], rnd?: Sorteador) => ChanceDoSorteio;
  tenta: (acao: Subida, rnd?: Sorteador) => ResultadoDaSubida;
  abre: (
    custo: Record<string, number>,
    receitas: Record<string, { m: Quantidades; z: number }>,
    fazer: ReadonlySet<number>,
    estoque?: Quantidades,
  ) => Materiais;
  grau: (
    tab: TabelaDeGrau,
    pedido: { de: number; para: number; refino: string; modo: "comum" | "segura"; bencao?: number },
  ) => CustoDoGrau | ErroDaConta;
  /**
   * Tentativas por slot até sair o último da lista. `ps` é a chance de servir em cada um; os anteriores
   * começam prontos e toda falha reseta tudo.
   */
  repeteAte: (ps: number[], pReset: number, rnd?: Sorteador) => { tent: number[]; resets: number };
}

export const {
  soma,
  custoDe,
  serve,
  slotDe,
  linhaDe,
  acoes,
  valor,
  subida,
  custoMeta,
  rodadas,
  percentil,
  sorteia,
  tenta,
  abre,
  grau,
  repeteAte,
} = copia as unknown as Motor;
