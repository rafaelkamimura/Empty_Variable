// O que a pessoa escolheu nos encantamentos, guardado no navegador. Funções puras, sem Angular.
import type { Extras } from "./conta";
import type { Contagem } from "./fabricacao";
import { ehListaDe, ehNumero, ehObjeto, ehTexto, filtrar, lerObjeto } from "./guardado";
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

const ehMeta = (v: unknown): v is MetaDoRadar =>
  ehObjeto(v) &&
  [v["n"], v["via"], v["min"], v["alvo"]].every(ehNumero) &&
  Array.isArray(v["linhas"]) &&
  v["linhas"].every(ehTexto) &&
  ehObjeto(v["rota"]) &&
  Object.values(v["rota"]).every(ehNumero);
const ehExtras = (v: unknown): v is Extras =>
  ehObjeto(v) && typeof v["peca"] === "boolean" && typeof v["refino"] === "boolean";

/** Lê o que está guardado. O que não tem a forma esperada volta ao inicial, sem derrubar a tela. */
export function lerEscolhas(texto: string | null): Escolhas {
  const guardado = lerObjeto(texto);
  if (!guardado) return ESCOLHAS_INICIAIS;
  const contagem = ehObjeto(guardado["contagem"]) ? guardado["contagem"] : {};
  const manuais = contagem["manuais"];
  return {
    sistema: ehTexto(guardado["sistema"]) ? guardado["sistema"] : null,
    pecas: filtrar(guardado["pecas"], ehNumero),
    metas: filtrar(guardado["metas"], ehListaDe(ehMeta)),
    extras: filtrar(guardado["extras"], ehExtras),
    contagem: {
      fabricando: contagem["fabricando"] === true,
      manuais: Array.isArray(manuais) ? manuais.filter(ehNumero) : [],
    },
  };
}
