// O que a pessoa escolheu nos encantamentos, guardado no navegador. Funções puras, sem Angular.
import type { Extras } from "./conta";
import type { Contagem } from "./fabricacao";
import type { MetaDoRadar } from "./meta";

export interface Escolhas {
  /** Último sistema aberto. */
  readonly sistema: string | null;
  /** Última peça aberta em cada sistema. */
  readonly pecas: Readonly<Record<string, number>>;
  /** Metas por "sistema/variante". */
  readonly metas: Readonly<Record<string, readonly MetaDoRadar[]>>;
  /** O que mais entra na conta, por "sistema/variante". */
  readonly extras: Readonly<Record<string, Extras>>;
  readonly contagem: Contagem;
}

export const CHAVE_DAS_ESCOLHAS = "ev-radar-encantamentos";

export const ESCOLHAS_INICIAIS: Escolhas = {
  sistema: null,
  pecas: {},
  metas: {},
  extras: {},
  contagem: { fabricando: false, manuais: [] },
};

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const ehNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ehTexto = (v: unknown): v is string => typeof v === "string";

/** Só as entradas do objeto que têm a forma esperada. */
function filtrar<T>(v: unknown, serve: (x: unknown) => x is T): Record<string, T> {
  if (!ehObjeto(v)) return {};
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, T] => serve(e[1])));
}

const ehMeta = (v: unknown): v is MetaDoRadar =>
  ehObjeto(v) &&
  [v["n"], v["via"], v["min"], v["alvo"]].every(ehNumero) &&
  Array.isArray(v["linhas"]) &&
  v["linhas"].every(ehTexto) &&
  ehObjeto(v["rota"]) &&
  Object.values(v["rota"]).every(ehNumero);
const ehExtras = (v: unknown): v is Extras =>
  ehObjeto(v) && typeof v["peca"] === "boolean" && typeof v["refino"] === "boolean";
const ehListaDeMetas = (v: unknown): v is MetaDoRadar[] => Array.isArray(v) && v.every(ehMeta);

/** Lê o que está guardado. O que não tem a forma esperada volta ao inicial, sem derrubar a tela. */
export function lerEscolhas(texto: string | null): Escolhas {
  let guardado: unknown;
  try {
    guardado = JSON.parse(texto ?? "");
  } catch {
    return ESCOLHAS_INICIAIS;
  }
  if (!ehObjeto(guardado)) return ESCOLHAS_INICIAIS;
  const contagem = ehObjeto(guardado["contagem"]) ? guardado["contagem"] : {};
  const manuais = contagem["manuais"];
  return {
    sistema: ehTexto(guardado["sistema"]) ? guardado["sistema"] : null,
    pecas: filtrar(guardado["pecas"], ehNumero),
    metas: filtrar(guardado["metas"], ehListaDeMetas),
    extras: filtrar(guardado["extras"], ehExtras),
    contagem: {
      fabricando: contagem["fabricando"] === true,
      manuais: Array.isArray(manuais) ? manuais.filter(ehNumero) : [],
    },
  };
}
