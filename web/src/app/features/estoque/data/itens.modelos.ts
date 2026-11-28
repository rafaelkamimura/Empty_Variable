// Catálogo de itens (D20, D21, D24, D26): regras puras da tela de itens.
import { type ItemCatalogo, TIPOS_ITEM, type TipoItem } from "../../../shared/dominio/cadastros";
import type { Pendencia } from "../../../shared/utils/pendencias";
import { PRECO_MAXIMO } from "./estoque.modelos";

export { TIPOS_ITEM, type TipoItem };

export const ROTULO_TIPO: Record<TipoItem, string> = {
  MATERIAL: "Material",
  VISUAL: "Visual",
  CARTA: "Carta",
  OUTRO: "Outro",
};

/** Item ativo com negociabilidade ou vínculo ainda não verificados no jogo. */
export function itemAConferir(i: ItemCatalogo): boolean {
  return i.ativo && (i.negociavel === null || i.vinculadoConta === null);
}

/** Valor do select de três estados: "" desconhecido, "S" sim, "N" não. */
export type CodigoTriplo = "" | "S" | "N";

export const OPCOES_TRIPLO: readonly { codigo: CodigoTriplo; rotulo: string }[] = [
  { codigo: "", rotulo: "Desconhecido" },
  { codigo: "S", rotulo: "Sim" },
  { codigo: "N", rotulo: "Não" },
];

export const codigoTriplo = (v: boolean | null): CodigoTriplo => (v === null ? "" : v ? "S" : "N");
export const valorTriplo = (c: string): boolean | null => (c === "S" ? true : c === "N" ? false : null);

export function textoLimite(i: Pick<ItemCatalogo, "limitePorMembro" | "limitePeriodoDias">): string {
  return i.limitePorMembro === null
    ? "Sem limite"
    : `${i.limitePorMembro} a cada ${i.limitePeriodoDias} dias`;
}

const inteiroEntre = (n: number | null, min: number, max: number): boolean =>
  n !== null && Number.isInteger(n) && n >= min && n <= max;

// ---- Cadastro e edição do item ----

export interface RascunhoItem {
  readonly nome: string;
  readonly tipo: TipoItem;
  readonly idJogo: number | null;
}

export const rascunhoDoItem = (i?: ItemCatalogo): RascunhoItem => ({
  nome: i?.nome ?? "",
  tipo: i?.tipo ?? "MATERIAL",
  idJogo: i?.idJogo ?? null,
});

export const campoItem = { nome: "item.nome", idJogo: "item.idJogo" } as const;

export function pendenciasItem(r: RascunhoItem): Pendencia[] {
  const lista: Pendencia[] = [];
  const nome = r.nome.trim().length;
  if (nome < 2 || nome > 80)
    lista.push({ campo: campoItem.nome, mensagem: "Informe o nome, de 2 a 80 caracteres." });
  if (r.idJogo !== null && !inteiroEntre(r.idJogo, 1, 99_999_999))
    lista.push({ campo: campoItem.idJogo, mensagem: "O ID no jogo é um número inteiro a partir de 1." });
  return lista;
}

/** ID que vale a pena mostrar na prévia da Divine Pride. */
export const idParaPrevia = (id: number | null): number | null =>
  id !== null && inteiroEntre(id, 1, 99_999_999) ? id : null;

/** Corpo de POST /api/itens (sem ID, o campo não vai). */
export function corpoNovoItem(r: RascunhoItem): { nome: string; tipo: TipoItem; idJogo?: number } {
  return { nome: r.nome.trim(), tipo: r.tipo, ...(r.idJogo === null ? {} : { idJogo: r.idJogo }) };
}

/** Corpo de PATCH /api/itens/:id com o que mudou (vazio: nada a enviar). */
export function mudancasItem(i: ItemCatalogo, r: RascunhoItem): Partial<ItemCatalogo> {
  const nome = r.nome.trim();
  return {
    ...(nome === i.nome ? {} : { nome }),
    ...(r.tipo === i.tipo ? {} : { tipo: r.tipo }),
    ...(r.idJogo === i.idJogo ? {} : { idJogo: r.idJogo }),
  };
}

// ---- Regras da loja do item ----

export interface RascunhoLoja {
  /** Vazio tira o item da loja (D21). */
  readonly precoPontos: number | null;
  readonly reservaMinima: number | null;
  /** Os dois vazios: sem limite (D24). */
  readonly limitePorMembro: number | null;
  readonly limitePeriodoDias: number | null;
}

export const rascunhoDaLoja = (i: ItemCatalogo): RascunhoLoja => ({
  precoPontos: i.precoVigente,
  reservaMinima: i.reservaMinima,
  limitePorMembro: i.limitePorMembro,
  limitePeriodoDias: i.limitePeriodoDias,
});

export const campoLoja = {
  preco: "loja.precoPontos",
  reserva: "loja.reservaMinima",
  limite: "loja.limitePorMembro",
  periodo: "loja.limitePeriodoDias",
} as const;

export function pendenciasLoja(r: RascunhoLoja): Pendencia[] {
  const lista: Pendencia[] = [];
  if (r.precoPontos !== null && !inteiroEntre(r.precoPontos, 1, PRECO_MAXIMO))
    lista.push({
      campo: campoLoja.preco,
      mensagem: "Informe o preço em pontos inteiros, a partir de 1, ou deixe vazio para tirar da loja.",
    });
  if (!inteiroEntre(r.reservaMinima, 0, 1_000_000))
    lista.push({ campo: campoLoja.reserva, mensagem: "Informe a reserva, um número inteiro a partir de 0." });
  const semLimite = r.limitePorMembro === null && r.limitePeriodoDias === null;
  if (!semLimite) {
    if (!inteiroEntre(r.limitePorMembro, 1, 1_000_000))
      lista.push({
        campo: campoLoja.limite,
        mensagem: "Informe quantas unidades por membro, a partir de 1, ou deixe os dois campos vazios.",
      });
    if (!inteiroEntre(r.limitePeriodoDias, 1, 3_650))
      lista.push({
        campo: campoLoja.periodo,
        mensagem: "Informe o período, de 1 a 3.650 dias, ou deixe os dois campos vazios.",
      });
  }
  return lista;
}

/** O que salvar: o preço (versão nova, D21) e o PATCH das outras regras, só o que mudou. */
export function mudancasLoja(
  i: ItemCatalogo,
  r: RascunhoLoja,
): { preco?: number | null; item: Partial<ItemCatalogo> } {
  const limiteMudou = r.limitePorMembro !== i.limitePorMembro || r.limitePeriodoDias !== i.limitePeriodoDias;
  return {
    ...(r.precoPontos === i.precoVigente ? {} : { preco: r.precoPontos }),
    item: {
      ...(r.reservaMinima === i.reservaMinima || r.reservaMinima === null
        ? {}
        : { reservaMinima: r.reservaMinima }),
      ...(limiteMudou ? { limitePorMembro: r.limitePorMembro, limitePeriodoDias: r.limitePeriodoDias } : {}),
    },
  };
}
