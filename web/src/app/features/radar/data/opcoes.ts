// As opções de um slot, filtradas e em grupos. Funções puras, sem Angular.
import type { Linha } from "@betel/radar";
import { normalizarBusca } from "../../../shared/utils/filtro-lista";

export interface GrupoDeLinhas {
  /** Vazio quando as opções não têm grupo. */
  readonly nome: string;
  readonly linhas: readonly Linha[];
}

/**
 * Junta as opções seguidas do mesmo grupo (ex.: a classe). O filtro procura no nome, no nome em
 * inglês, no grupo e no efeito do primeiro nível; `sempre` mantém opções já marcadas.
 */
export function agruparLinhas(
  linhas: readonly Linha[],
  filtro: string,
  sempre: readonly string[] = [],
): GrupoDeLinhas[] {
  const busca = normalizarBusca(filtro);
  const serve = (l: Linha) =>
    busca === "" ||
    sempre.includes(l.id) ||
    normalizarBusca([l.nome, l.en, l.g, l.niveis[0]?.[1]].join(" ")).includes(busca);
  const grupos: { nome: string; linhas: Linha[] }[] = [];
  for (const l of linhas.filter(serve)) {
    const nome = l.g ?? "";
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.nome === nome) ultimo.linhas.push(l);
    else grupos.push({ nome, linhas: [l] });
  }
  return grupos;
}
