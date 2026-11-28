// Estoque do grupo (US-09, T-29): modelos como a API devolve e regras puras das telas.
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import type { Pendencia } from "../../../shared/utils/pendencias";

export interface ResumoItemEstoque {
  itemId: string;
  nome: string;
  idJogo?: number | null;
  ultimoValorUnitarioPontos?: number | null;
  precoVigente: number | null;
  motivoInelegivel: string | null;
  reservaMinima: number;
  grupo: number;
  consignado: number;
  disponivel: number;
}

export interface LoteEstoque {
  id: string;
  ordem: number;
  origem: "MANUAL" | "DROP_RUN" | "OFERTA";
  ativo: boolean;
  criadoEm: string;
  item: { id: string; nome: string };
  dono: { id: string; apelido: string } | null;
  quantidade: number;
}

export type TipoMovimento = "ENTRADA" | "VENDA" | "DEVOLUCAO" | "RETIRADA" | "AJUSTE" | "NEBULA";

export interface OrigemEstoque {
  id: string;
  nome: string;
  itensIds: string[];
}

export interface MovimentoEstoque {
  valorUnitarioPontos?: number | null;
  id: string;
  quantidade: number;
  tipo: TipoMovimento;
  motivo: string | null;
  origemEntrada?: string | null;
  criadoEm: string;
  compraId: string | null;
  criadoPor: { discordUsername: string };
  dropRun: { run: { id: string; data: string } } | null;
  lote: {
    id: string;
    ordem: number;
    origem: LoteEstoque["origem"];
    item: { nome: string };
    dono: { apelido: string } | null;
  };
}

export const ROTULO_MOVIMENTO: Record<TipoMovimento, string> = {
  ENTRADA: "Entrada",
  VENDA: "Venda",
  DEVOLUCAO: "Devolução",
  RETIRADA: "Retirada",
  AJUSTE: "Ajuste",
  NEBULA: "Nebula",
};

export const ROTULO_ORIGEM: Record<LoteEstoque["origem"], string> = {
  MANUAL: "Entrada manual",
  DROP_RUN: "Drop de run",
  OFERTA: "Consignado",
};

/** Texto curto de um lote: "#12 · Drop de run" ou "#13 · Consignado (Ana)". */
export function descreverLote(l: {
  ordem: number;
  origem: LoteEstoque["origem"];
  dono: { apelido: string } | null;
}): string {
  return `#${l.ordem} · ${ROTULO_ORIGEM[l.origem]}${l.dono === null ? "" : ` (${l.dono.apelido})`}`;
}

/** Descrição da origem de um movimento para o histórico. */
export function origemMovimento(m: MovimentoEstoque): string {
  if (m.dropRun !== null) return `Run de ${m.dropRun.run.data.slice(0, 10).split("-").reverse().join("/")}`;
  if (m.compraId !== null) return "Compra na loja";
  return [m.origemEntrada, m.motivo].filter(Boolean).join(" · ") || "—";
}

/** Tipos de movimento que o filtro oferece (a Nebula tem tela própria). */
export const TIPOS_FILTRO: readonly TipoMovimento[] = ["ENTRADA", "VENDA", "DEVOLUCAO", "RETIRADA", "AJUSTE"];

/** Origem da entrada: uma instância (pelos itens dela) ou um drop solto (qualquer item elegível). */
export const DROP_SOLTO = "DROP_SOLTO";

/** Preço máximo de venda, como o backend aceita. */
export const PRECO_MAXIMO = 1_000_000_000;
export const QUANTIDADE_MAXIMA = 1_000_000;

/**
 * Itens que podem entrar pela origem escolhida, sem os que já têm lote ativo (esses aumentam por
 * ajuste). Drop solto: os elegíveis para a loja (D20); instância: os itens ativos dela.
 */
export function itensDaOrigem(
  origem: string,
  itens: readonly ItemCatalogo[],
  lotes: readonly LoteEstoque[],
  origens: readonly OrigemEstoque[],
): ItemCatalogo[] {
  if (!origem) return [];
  const estocados = new Set(lotes.filter((l) => l.ativo).map((l) => l.item.id));
  if (origem === DROP_SOLTO) return itens.filter((i) => i.motivoInelegivel === null && !estocados.has(i.id));
  const ids = new Set(origens.find((o) => o.id === origem)?.itensIds ?? []);
  return itens.filter((i) => i.ativo && ids.has(i.id) && !estocados.has(i.id));
}

/** O item pode ser conferido na tela (negociável e sem vínculo ainda não verificados, não "não"). */
export const podeConferir = (i: ItemCatalogo): boolean => i.negociavel !== false && i.vinculadoConta !== true;

const inteiroEntre = (n: number | null, min: number, max: number): boolean =>
  n !== null && Number.isInteger(n) && n >= min && n <= max;

// ---- Nova entrada ----

export interface RascunhoEntrada {
  readonly origem: string;
  readonly itemId: string;
  readonly quantidade: number | null;
  readonly precoPontos: number | null;
  readonly motivo: string;
}

export const novaEntrada = (): RascunhoEntrada => ({
  origem: "",
  itemId: "",
  quantidade: 1,
  precoPontos: null,
  motivo: "",
});

export const campoEntrada = {
  origem: "entrada.origem",
  item: "entrada.itemId",
  quantidade: "entrada.quantidade",
  preco: "entrada.precoPontos",
} as const;

export function pendenciasEntrada(r: RascunhoEntrada, item: ItemCatalogo | undefined): Pendencia[] {
  const lista: Pendencia[] = [];
  if (!r.origem) lista.push({ campo: campoEntrada.origem, mensagem: "Escolha a instância." });
  if (item === undefined) lista.push({ campo: campoEntrada.item, mensagem: "Escolha o item." });
  else if (item.motivoInelegivel !== null)
    lista.push({
      campo: campoEntrada.item,
      mensagem: podeConferir(item)
        ? "Confirme que o item é negociável e sem vínculo à conta."
        : "Este item não pode ir para a loja: escolha outro.",
    });
  // Quantidade e preço só abrem com o item liberado: antes disso, o erro fica no item.
  if (item?.motivoInelegivel !== null) return lista;
  if (!inteiroEntre(r.quantidade, 1, QUANTIDADE_MAXIMA))
    lista.push({
      campo: campoEntrada.quantidade,
      mensagem: "Informe uma quantidade inteira, de 1 a 1.000.000.",
    });
  if (!inteiroEntre(r.precoPontos, 1, PRECO_MAXIMO))
    lista.push({
      campo: campoEntrada.preco,
      mensagem: "Informe o preço por unidade, em pontos inteiros, a partir de 1.",
    });
  return lista;
}

/** Corpo de POST /api/estoque/entradas (a observação só vai se tiver texto). */
export function corpoEntrada(r: RascunhoEntrada) {
  const motivo = r.motivo.trim();
  return {
    origem: r.origem,
    precoPontos: r.precoPontos,
    itemId: r.itemId,
    quantidade: r.quantidade,
    ...(motivo === "" ? {} : { motivo }),
  };
}

// ---- Ajuste de lote ----

export type OperacaoAjuste = "adicionar" | "retirar";

export interface RascunhoAjuste {
  readonly loteId: string;
  readonly operacao: OperacaoAjuste;
  readonly quantidade: number | null;
  readonly motivo: string;
}

export const novoAjuste = (): RascunhoAjuste => ({
  loteId: "",
  operacao: "adicionar",
  quantidade: 1,
  motivo: "",
});

export const campoAjuste = {
  lote: "ajuste.loteId",
  quantidade: "ajuste.quantidade",
  motivo: "ajuste.motivo",
} as const;

/** Variação com sinal (retirar é negativo). */
export const variacaoDoAjuste = (r: RascunhoAjuste): number =>
  (r.operacao === "retirar" ? -1 : 1) * (r.quantidade ?? 0);

export function pendenciasAjuste(r: RascunhoAjuste, lote: LoteEstoque | undefined): Pendencia[] {
  const lista: Pendencia[] = [];
  if (lote === undefined) lista.push({ campo: campoAjuste.lote, mensagem: "Escolha o lote." });
  if (!inteiroEntre(r.quantidade, 1, QUANTIDADE_MAXIMA))
    lista.push({
      campo: campoAjuste.quantidade,
      mensagem: "Informe uma quantidade inteira, de 1 a 1.000.000.",
    });
  else if (lote !== undefined && lote.quantidade + variacaoDoAjuste(r) < 0)
    lista.push({
      campo: campoAjuste.quantidade,
      mensagem: `O lote tem ${lote.quantidade} un. disponíveis para retirada.`,
    });
  if (r.motivo.trim().length < 3)
    lista.push({ campo: campoAjuste.motivo, mensagem: "Informe o motivo, com ao menos 3 caracteres." });
  return lista;
}

/** Corpo de POST /api/estoque/ajustes. */
export const corpoAjuste = (r: RascunhoAjuste) => ({
  loteId: r.loteId,
  quantidade: variacaoDoAjuste(r),
  motivo: r.motivo.trim(),
});

// ---- Preço de venda ----

export const campoPreco = "preco.precoPontos";

/** Preço de venda válido: inteiro de 1 ao máximo. */
export function pendenciasPreco(preco: number | null): Pendencia[] {
  return inteiroEntre(preco, 1, PRECO_MAXIMO)
    ? []
    : [{ campo: campoPreco, mensagem: "Informe o preço por unidade, em pontos inteiros, a partir de 1." }];
}

/** Filtro dos movimentos: vazio é "todos". */
export interface FiltroMovimentos {
  readonly itemId: string;
  readonly tipo: TipoMovimento | "";
}

export const SEM_FILTRO: FiltroMovimentos = { itemId: "", tipo: "" };

/** Tipo do filtro a partir do valor do select (desconhecido vira "todos"). */
export const tipoDoFiltro = (valor: string): TipoMovimento | "" =>
  (TIPOS_FILTRO as readonly string[]).includes(valor) ? (valor as TipoMovimento) : "";
