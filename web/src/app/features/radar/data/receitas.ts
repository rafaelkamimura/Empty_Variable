// As receitas por grupo, com a busca por produto ou ingrediente. Funções puras, sem Angular.
import { type CustoTotal, custoDe } from "@betel/radar";
import { normalizarBusca } from "../../../shared/utils/filtro-lista";
import {
  type GrupoDaOficina,
  nomeDoItem,
  notasDaReceita,
  type Oficina,
  type ReceitaDaOficina,
} from "./oficina";

export interface ReceitaDaLista extends ReceitaDaOficina {
  readonly nome: string;
  readonly produto: CustoTotal;
  readonly custo: CustoTotal;
  /** Observação e de que servidor veio o dado, quando não é oficial. */
  readonly notas: readonly string[];
}
export interface GrupoDeReceitasAchadas extends Omit<GrupoDaOficina, "itens"> {
  readonly itens: readonly ReceitaDaLista[];
}

/** Os grupos com o que bate com a busca. O nome do grupo também conta. */
export function buscarReceitas(oficina: Oficina, busca: string): GrupoDeReceitasAchadas[] {
  const procurado = normalizarBusca(busca);
  const texto = (r: ReceitaDaOficina) =>
    [r.p, ...Object.keys(r.m).map(Number)].map((i) => nomeDoItem(oficina, i)).join(" ") + ` ${r.grupo}`;
  return oficina.receitas
    .map((g) => ({
      ...g,
      itens: g.itens
        .filter((r) => procurado === "" || normalizarBusca(texto(r)).includes(procurado))
        .map((r) => ({
          ...r,
          nome: nomeDoItem(oficina, r.p),
          produto: { z: 0, [r.p]: 1 },
          custo: custoDe({ c: r.m, z: r.z }),
          notas: notasDaReceita(r),
        })),
    }))
    .filter((g) => g.itens.length > 0);
}
