// A lista do que a pessoa quer e o plano de materiais para conseguir tudo. Funções puras, sem
// Angular; quem abre as receitas é o motor de `@betel/radar`.
import { abre, type CustoTotal, soma } from "@betel/radar";
import { itensAFabricar } from "./fabricacao";
import { numero, zenyExato } from "./numeros";
import type { Oficina } from "./oficina";

type Receitas = Oficina["receitaDe"];

/** Um item a fabricar, pela receita dele. */
export interface PedidoDeItem {
  readonly tipo: "item";
  readonly item: number;
  readonly quantidade: number;
}
/** Uma conta já feita: a meta de uma peça, a peça ou o aumento de grau. */
export interface PedidoDeConta {
  readonly tipo: "conta";
  readonly nome: string;
  readonly detalhe: string;
  readonly icone: number;
  readonly custo: CustoTotal;
  readonly quantidade: number;
}
export type Pedido = PedidoDeItem | PedidoDeConta;
/** O que uma conta manda para a lista. */
export type NovoPedido = { readonly tipo: "item"; readonly item: number } | Omit<PedidoDeConta, "quantidade">;

/** Um item que já está na lista só ganha mais um; cada conta entra separada. */
export function acrescentar(lista: readonly Pedido[], novo: NovoPedido): Pedido[] {
  if (novo.tipo === "conta") return [...lista, { ...novo, quantidade: 1 }];
  const tem = lista.some((p) => p.tipo === "item" && p.item === novo.item);
  if (!tem) return [...lista, { ...novo, quantidade: 1 }];
  return lista.map((p) =>
    p.tipo === "item" && p.item === novo.item ? { ...p, quantidade: p.quantidade + 1 } : p,
  );
}

export function mudarQuantidade(lista: readonly Pedido[], indice: number, quantidade: number): Pedido[] {
  return lista.map((p, i) => (i === indice ? { ...p, quantidade: Math.max(1, quantidade) } : p));
}

/** O que a pessoa já tem, quanto paga em cada material e o que prefere fabricar. */
export interface Recursos {
  readonly fabricar: readonly number[];
  readonly estoque: Readonly<Record<string, number>>;
  readonly precos: Readonly<Record<string, number>>;
}

export interface MaterialDoPlano {
  readonly item: number;
  /** Quantos fabricar. Zero quando é para comprar ou juntar. */
  readonly fabricar: number;
  /** Quantos ainda juntar. */
  readonly falta: number;
  readonly tenho: number;
  readonly preco: number;
  /** Se dá para trocar entre comprar e fabricar; o que está na lista é sempre fabricado. */
  readonly trocavel: boolean;
}
export interface Plano {
  readonly materiais: readonly MaterialDoPlano[];
  /** Zeny cobrado pelos NPCs, com os crafts. */
  readonly taxas: number;
  readonly taxasDeCraft: number;
  /** Zeny para comprar o que falta, pelos preços da pessoa. */
  readonly compra: number;
  readonly semPreco: number;
  /** Null quando não há o que escolher; "misto" quando a pessoa escolheu item a item. */
  readonly modo: "comprar" | "fabricar" | "misto" | null;
}

/** Arredonda para cima, sem contar a sobra da conta com casas decimais. Nunca dá "-0". */
const inteiros = (n: number): number => Math.max(0, Math.ceil(n - 1e-6));

export function montarPlano(lista: readonly Pedido[], receitas: Receitas, recursos: Recursos): Plano {
  const pedidos = new Set(lista.flatMap((p) => (p.tipo === "item" ? [p.item] : [])));
  const fazer = new Set([...recursos.fabricar, ...pedidos]);
  const total: CustoTotal = { z: 0 };
  for (const p of lista) soma(total, p.tipo === "item" ? { [p.item]: 1 } : p.custo, p.quantidade);
  const aberto = abre(total, receitas, fazer, { ...recursos.estoque });
  const ids = [
    ...new Set([...Object.keys(aberto.fabrica), ...Object.keys(aberto.falta), ...Object.keys(aberto.usado)]),
  ].map(Number);
  const materiais = ids
    .map((item) => ({
      item,
      fabricar: inteiros(aberto.fabrica[item] ?? 0),
      falta: inteiros(aberto.falta[item] ?? 0),
      tenho: recursos.estoque[item] ?? 0,
      preco: recursos.precos[item] ?? 0,
      trocavel: receitas[item] !== undefined && !pedidos.has(item),
    }))
    .sort((a, b) => Number(b.fabricar > 0) - Number(a.fabricar > 0) || a.item - b.item);
  // As receitas opcionais não contam para dizer que está tudo fabricado: elas só entram a pedido.
  const automaticas = itensAFabricar(receitas, []);
  const trocaveis = materiais.filter((m) => m.trocavel && automaticas.has(m.item));
  const fabricados = trocaveis.filter((m) => fazer.has(m.item)).length;
  const faltando = materiais.filter((m) => m.falta > 0);
  return {
    materiais,
    taxas: aberto.z,
    taxasDeCraft: aberto.zenyDeCraft,
    compra: faltando.reduce((s, m) => s + m.falta * m.preco, 0),
    semPreco: faltando.filter((m) => m.preco === 0).length,
    modo:
      trocaveis.length === 0
        ? null
        : fabricados === 0
          ? "comprar"
          : fabricados === trocaveis.length
            ? "fabricar"
            : "misto",
  };
}

/** A lista do que falta, em texto, para colar em outro lugar. */
export function planoEmTexto(plano: Plano, nomeDe: (item: number) => string): string {
  return [
    `Zeny em taxas: ${zenyExato(Math.ceil(plano.taxas))}`,
    ...plano.materiais.filter((m) => m.falta > 0).map((m) => `${numero(m.falta, 0)}x ${nomeDe(m.item)}`),
  ].join("\n");
}
