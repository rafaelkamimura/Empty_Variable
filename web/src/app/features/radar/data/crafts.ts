// A lista de crafts, o que a pessoa tem e paga em cada material e o grau que ela quer. Tudo fica
// guardado no navegador. Funções puras, sem Angular.
import type { CustoTotal } from "@betel/radar";
import { alternarManual, type Contagem, itensAFabricar } from "./fabricacao";
import { GRAU_INICIAL, type PedidoDeGrau } from "./grau";
import { ehListaDe, ehNumero, ehObjeto, ehTexto, filtrar, lerObjeto } from "./guardado";
import { acrescentar, mudarQuantidade, type NovoPedido, type Pedido, type Recursos } from "./lista";
import type { Oficina } from "./oficina";

type Receitas = Oficina["receitaDe"];

export interface EstadoDosCrafts extends Recursos {
  readonly lista: readonly Pedido[];
  readonly grau: PedidoDeGrau;
}

export const CHAVE_DOS_CRAFTS = "ev-radar-crafts";
export const CRAFTS_INICIAIS: EstadoDosCrafts = {
  lista: [],
  fabricar: [],
  estoque: {},
  precos: {},
  grau: GRAU_INICIAL,
};

const ehPositivo = (v: unknown): v is number => ehNumero(v) && v > 0;
const ehCusto = (v: unknown): v is CustoTotal =>
  ehObjeto(v) && ehNumero(v["z"]) && Object.values(v).every(ehNumero);
const ehPedido = (v: unknown): v is Pedido => {
  if (!ehObjeto(v) || !ehPositivo(v["quantidade"])) return false;
  if (v["tipo"] === "item") return ehPositivo(v["item"]);
  return (
    v["tipo"] === "conta" &&
    ehTexto(v["nome"]) &&
    ehTexto(v["detalhe"]) &&
    ehNumero(v["icone"]) &&
    ehCusto(v["custo"])
  );
};
const ehGrau = (v: unknown): v is PedidoDeGrau =>
  ehObjeto(v) &&
  [v["de"], v["para"], v["bencao"]].every(ehNumero) &&
  ehTexto(v["refino"]) &&
  (v["modo"] === "segura" || v["modo"] === "comum");
const ehListaDeNumeros = ehListaDe(ehNumero);

/** Lê o que está guardado. O que não tem a forma esperada volta ao inicial, sem derrubar a tela. */
export function lerCrafts(texto: string | null): EstadoDosCrafts {
  const g = lerObjeto(texto);
  if (!g) return CRAFTS_INICIAIS;
  return {
    lista: Array.isArray(g["lista"]) ? g["lista"].filter(ehPedido) : [],
    fabricar: ehListaDeNumeros(g["fabricar"]) ? g["fabricar"] : [],
    estoque: filtrar(g["estoque"], ehPositivo),
    precos: filtrar(g["precos"], ehPositivo),
    grau: ehGrau(g["grau"]) ? g["grau"] : GRAU_INICIAL,
  };
}

/** Troca o valor de um item; zero ou vazio tira o item. */
function comValor(valores: Recursos["precos"], item: number, valor: number): Recursos["precos"] {
  const outros = Object.fromEntries(Object.entries(valores).filter(([i]) => i !== String(item)));
  return valor > 0 ? { ...outros, [item]: valor } : outros;
}

export type AcaoDosCrafts =
  | { readonly tipo: "acrescentar"; readonly item: number }
  | { readonly tipo: "quantidade"; readonly indice: number; readonly quantidade: number }
  | { readonly tipo: "tirar"; readonly indice: number }
  | { readonly tipo: "limpar" }
  /** Quantos a pessoa já tem. */
  | { readonly tipo: "tenho"; readonly item: number; readonly quantidade: number }
  /** Quanto ela paga por um. */
  | { readonly tipo: "preco"; readonly item: number; readonly preco: number }
  /** Troca um material entre comprar pronto e fabricar. */
  | { readonly tipo: "trocar"; readonly item: number }
  | { readonly tipo: "comprar-tudo" }
  /** Fabrica tudo o que compensa, mantendo as receitas opcionais já escolhidas. */
  | { readonly tipo: "fabricar-tudo" };

export function agirNosCrafts(e: EstadoDosCrafts, acao: AcaoDosCrafts, receitas: Receitas): EstadoDosCrafts {
  switch (acao.tipo) {
    case "acrescentar":
      return { ...e, lista: acrescentar(e.lista, { tipo: "item", item: acao.item }) };
    case "quantidade":
      return { ...e, lista: mudarQuantidade(e.lista, acao.indice, acao.quantidade) };
    case "tirar":
      return { ...e, lista: e.lista.filter((_, i) => i !== acao.indice) };
    case "limpar":
      return { ...e, lista: [] };
    case "tenho":
      return { ...e, estoque: comValor(e.estoque, acao.item, acao.quantidade) };
    case "preco":
      return { ...e, precos: comValor(e.precos, acao.item, acao.preco) };
    case "trocar":
      return { ...e, fabricar: alternarManual(e.fabricar, acao.item, receitas) };
    case "comprar-tudo":
      return { ...e, fabricar: [] };
    case "fabricar-tudo":
      return { ...e, fabricar: [...itensAFabricar(receitas, e.fabricar)] };
  }
}

/** Acrescenta o pedido de outra tela. Se ela contava fabricando, a lista também passa a contar. */
export function mandarParaCrafts(
  e: EstadoDosCrafts,
  novo: NovoPedido,
  contagem: Contagem,
  receitas: Receitas,
): EstadoDosCrafts {
  return {
    ...e,
    lista: acrescentar(e.lista, novo),
    fabricar: contagem.fabricando
      ? [...itensAFabricar(receitas, [...e.fabricar, ...contagem.manuais])]
      : e.fabricar,
  };
}
