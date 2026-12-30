// O que comprar e o que fabricar para pagar um custo. Funções puras, sem Angular.
import { abre, type CustoTotal, custoDe, soma } from "@betel/radar";
import type { Oficina, ReceitaDaOficina } from "./oficina";

/** Como a pessoa quer contar os materiais. */
export interface Contagem {
  /** Troca cada material que tem receita pelos ingredientes dele. */
  readonly fabricando: boolean;
  /** Receitas opcionais que ela pôs na conta. */
  readonly manuais: readonly number[];
}
export interface ItemDoCusto {
  readonly item: number;
  readonly quantidade: number;
}
export interface PassoDaFabricacao extends ItemDoCusto {
  readonly receita: ReceitaDaOficina;
  readonly custo: CustoTotal;
  /** Falso na receita opcional que ficou fora da conta. */
  readonly naConta: boolean;
}

type Receitas = Oficina["receitaDe"];

export function itensDoCusto(custo: Readonly<Record<string, number>>): ItemDoCusto[] {
  return Object.entries(custo)
    .filter(([item, quantidade]) => item !== "z" && quantidade > 0)
    .map(([item, quantidade]) => ({ item: Number(item), quantidade }));
}

export function temReceita(custo: CustoTotal, receitas: Receitas): boolean {
  return itensDoCusto(custo).some((i) => receitas[i.item] !== undefined);
}

/** Itens a fabricar: todos os que têm receita, mais as opcionais que a pessoa pediu. */
export function itensAFabricar(receitas: Receitas, manuais: readonly number[]): Set<number> {
  const automaticas = Object.values(receitas).filter((r) => r.manual === undefined);
  return new Set([...automaticas.map((r) => r.p), ...manuais]);
}

/**
 * Conta de materiais conforme a escolha. Serve para muitos custos seguidos: cada item é aberto uma
 * vez só.
 */
export function contadorDeMateriais(
  receitas: Receitas,
  contagem: Contagem,
): (custo: CustoTotal) => CustoTotal {
  if (!contagem.fabricando) return (custo) => custo;
  const fazer = itensAFabricar(receitas, contagem.manuais);
  const abertos = new Map<number, CustoTotal>();
  const abrirUm = (item: number): CustoTotal => {
    const guardado = abertos.get(item);
    if (guardado) return guardado;
    const { falta, z } = abre({ z: 0, [item]: 1 }, receitas, fazer);
    const novo = { ...falta, z };
    abertos.set(item, novo);
    return novo;
  };
  return (custo) => {
    const total: CustoTotal = { z: custo.z };
    for (const i of itensDoCusto(custo)) soma(total, abrirUm(i.item), i.quantidade);
    return total;
  };
}

/** Cada fabricação da conta, da peça para baixo, com as opcionais que ainda não entraram. */
export function passosDaFabricacao(
  custo: CustoTotal,
  receitas: Receitas,
  manuais: readonly number[],
): PassoDaFabricacao[] {
  const aberto = abre(custo, receitas, itensAFabricar(receitas, manuais));
  const quantidades = new Map(itensDoCusto(aberto.fabrica).map((i) => [i.item, i.quantidade]));
  for (const i of itensDoCusto(aberto.falta)) {
    if (receitas[i.item] && !quantidades.has(i.item)) quantidades.set(i.item, i.quantidade);
  }
  const itens = [...quantidades.keys()];
  // Duas receitas podem pedir uma à outra: o caminho já feito evita andar em círculo.
  const profundidade = (item: number, caminho: readonly number[]): number =>
    caminho.includes(item)
      ? 0
      : Math.max(
          0,
          ...itens
            .filter((j) => receitas[j]?.m[item] !== undefined)
            .map((j) => 1 + profundidade(j, [...caminho, item])),
        );
  return itens
    .map((item) => ({ item, nivel: profundidade(item, []) }))
    .sort((a, b) => a.nivel - b.nivel || a.item - b.item)
    .flatMap(({ item }) => {
      const receita = receitas[item];
      const quantidade = quantidades.get(item) ?? 0;
      if (!receita) return [];
      return [
        {
          item,
          quantidade,
          receita,
          custo: soma({ z: 0 }, custoDe({ c: receita.m, z: receita.z }), quantidade),
          naConta: (aberto.fabrica[item] ?? 0) > 0,
        },
      ];
    });
}

/**
 * Põe ou tira uma receita opcional da conta. Se duas pedem uma à outra (as Energias de estação),
 * pôr uma tira a outra: juntas, a conta andaria em círculo.
 */
export function alternarManual(manuais: readonly number[], item: number, receitas: Receitas): number[] {
  if (manuais.includes(item)) return manuais.filter((i) => i !== item);
  const emCirculo = (outro: number) =>
    receitas[outro]?.m[item] !== undefined && receitas[item]?.m[outro] !== undefined;
  return [...manuais.filter((i) => !emCirculo(i)), item];
}
