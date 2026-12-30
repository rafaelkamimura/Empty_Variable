// Tudo o que se sabe de um item dos encantamentos. Funções puras, sem Angular.
import { type CustoTotal, custoDe, type Origem, type SecaoDeGuia } from "@betel/radar";
import { efeitosDaLinha, nomeDoItem, type Oficina, usadoNoGrau } from "./oficina";

export interface FichaDoItem {
  readonly item: number;
  readonly nome: string;
  /** "Encanto do slot 2: Ecosfera" ou "ID 1000323". */
  readonly descricao: string;
  /** Nível, posição e defesa, na peça. */
  readonly tipo: string | null;
  readonly efeitos: readonly (readonly [string, string])[];
  readonly nota: string | null;
  readonly receita: {
    readonly custo: CustoTotal;
    readonly onde: string;
    readonly guia: SecaoDeGuia;
    /** Observação e de que servidor veio o dado, quando não é oficial. */
    readonly notas: readonly string[];
  } | null;
  readonly origens: readonly Origem[];
  /** Aviso quando ninguém achou a origem. */
  readonly semOrigem: string | null;
  readonly fabrica: readonly { readonly item: number; readonly nome: string }[];
  readonly sistemas: readonly { readonly id: string; readonly nome: string }[];
  readonly grau: boolean;
  readonly url: string;
}

export function enderecoNaDivinePride(tipo: "item" | "monster", id: number): string {
  return `https://www.divine-pride.net/database/${tipo}/${id}`;
}

/** Null quando os dados não têm o item. */
export function fichaDoItem(oficina: Oficina, item: number): FichaDoItem | null {
  const peca = oficina.pecas.get(item);
  const encanto = oficina.encantos.get(item);
  const material = oficina.materiais[item];
  if (!peca && !encanto && material === undefined) return null;
  const efeito = oficina.efeitos[item];
  const receita = oficina.receitaDe[item];
  const uso = oficina.usos.get(item);
  return {
    item,
    nome: nomeDoItem(oficina, item),
    descricao: encanto ? `Encanto do slot ${encanto.slot}: ${encanto.em.join(", ")}` : `ID ${item}`,
    tipo: efeito?.d ?? null,
    efeitos: efeito?.l ?? (encanto ? efeitosDaLinha(encanto.linha) : []),
    nota: efeito?.n ?? null,
    receita: receita
      ? {
          custo: custoDe({ c: receita.m, z: receita.z }),
          onde: receita.onde,
          guia: receita.guia,
          notas: [
            ...(receita.servidor ? [`Fonte: ${receita.servidor}.`] : []),
            ...[receita.nota, receita.manual].filter((n) => n !== undefined),
          ],
        }
      : null,
    origens: oficina.origens[item] ?? [],
    semOrigem: oficina.semOrigem[item] ?? null,
    fabrica: (uso?.fabricar ?? []).map((i) => ({ item: i, nome: nomeDoItem(oficina, i) })),
    sistemas: (uso?.sistemas ?? []).map((s) => ({ id: s.id, nome: s.curto })),
    grau: usadoNoGrau(oficina, item),
    url: enderecoNaDivinePride("item", item),
  };
}
