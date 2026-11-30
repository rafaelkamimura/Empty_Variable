// Filas da loja no admin (US-12, T-36) e taxa da consignação (D22): filtros, atraso e regras puras.
import { paraCentesimos } from "../../../shared/dominio/cadastros";
import type { Pendencia } from "../../../shared/utils/pendencias";
import type { StatusCompra, StatusOferta } from "./loja.modelos";

export type FiltroCompras = StatusCompra | "";
export type FiltroOfertas = StatusOferta | "";

export const FILTROS_COMPRAS: readonly { valor: FiltroCompras; rotulo: string }[] = [
  { valor: "PENDENTE_ENTREGA", rotulo: "Aguardando entrega" },
  { valor: "ENTREGUE", rotulo: "Entregues" },
  { valor: "CANCELADA", rotulo: "Canceladas" },
  { valor: "", rotulo: "Todas" },
];

export const FILTROS_OFERTAS: readonly { valor: FiltroOfertas; rotulo: string }[] = [
  { valor: "PENDENTE", rotulo: "Aguardando o guardião" },
  { valor: "RETIRADA_SOLICITADA", rotulo: "Retirada pedida" },
  { valor: "APROVADA", rotulo: "À venda" },
  { valor: "ESGOTADA", rotulo: "Vendidas" },
  { valor: "", rotulo: "Todas" },
];

/** Valor do chip como filtro (desconhecido vira o primeiro). */
export function filtroDe<T extends string>(opcoes: readonly { valor: T }[], valor: string): T {
  const achado = opcoes.find((o) => o.valor === valor) ?? opcoes[0];
  return achado ? achado.valor : (valor as T);
}

const DIA_MS = 86_400_000;

/** Dias inteiros desde a criação. */
export const diasDesde = (quando: string, agora = Date.now()): number =>
  Math.floor((agora - new Date(quando).getTime()) / DIA_MS);

/** Entrega pendente há 2 dias ou mais pede atenção (o mesmo critério do início do admin). */
export const entregaAtrasada = (status: StatusCompra, criadaEm: string, agora = Date.now()): boolean =>
  status === "PENDENTE_ENTREGA" && diasDesde(criadaEm, agora) >= 2;

export const CAMPO_MOTIVO = "fila.motivo";

export const pendenciasMotivo = (motivo: string): Pendencia[] =>
  motivo.trim().length < 3
    ? [{ campo: CAMPO_MOTIVO, mensagem: "Explique o motivo, com ao menos 3 caracteres." }]
    : [];

// ---- Taxa da loja (D22) ----

export const CAMPO_TAXA = "taxa.pct";

/** % digitado → pontos-base, com até 2 casas e entre 0 e 100 (null = inválido). */
export function taxaParaBp(pct: number | null): number | null {
  if (pct === null) return null;
  const bp = paraCentesimos(pct);
  return bp === null || bp > 10_000 ? null : bp;
}

export function pendenciasTaxa(pct: number | null, vigenteBp: number | null): Pendencia[] {
  const bp = taxaParaBp(pct);
  if (bp === null) return [{ campo: CAMPO_TAXA, mensagem: "Informe a taxa de 0 a 100%, com até 2 casas." }];
  if (bp === vigenteBp) return [{ campo: CAMPO_TAXA, mensagem: "A taxa nova está igual à vigente." }];
  return [];
}

export const textoTaxa = (bp: number): string =>
  `${(bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
