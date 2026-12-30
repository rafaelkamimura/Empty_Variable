// Quanto custa subir o grau de uma peça, do sem grau ao A. Funções puras, sem Angular; a conta é do
// motor de `@betel/radar`.
import { abre, type CustoDoGrau, type CustoTotal, grau, type TabelaDeGrau } from "@betel/radar";
import type { NovoPedido } from "./lista";
import type { Oficina } from "./oficina";

export interface PedidoDeGrau {
  /** Posição do grau na lista da tabela: 0 é sem grau. */
  readonly de: number;
  readonly para: number;
  /** Chave do refino na tabela de chances. */
  readonly refino: string;
  /** Na segura a falha não quebra a peça; na comum, quebra. */
  readonly modo: "segura" | "comum";
  /** Pontos a mais de chance, comprados com a Bênção de Éter. */
  readonly bencao: number;
}
export const GRAU_INICIAL: PedidoDeGrau = { de: 0, para: 4, refino: "11", modo: "segura", bencao: 0 };

/** O pedido dentro do que a tabela aceita: ela pode mudar depois que a escolha foi guardada. */
export function grauValido(tabela: TabelaDeGrau, p: PedidoDeGrau): PedidoDeGrau {
  const maior = tabela.nomes.length - 1;
  const de = Math.min(Math.max(0, Math.trunc(p.de)), maior - 1);
  const refinos = tabela.refinos.map(([chave]) => chave);
  return {
    de,
    para: Math.min(Math.max(de + 1, Math.trunc(p.para)), maior),
    refino: refinos.includes(p.refino) ? p.refino : (refinos.at(-1) ?? p.refino),
    modo: p.modo,
    bencao: Math.min(Math.max(0, Math.trunc(p.bencao)), tabela.bencao.max),
  };
}

export type ContaDoGrau =
  | { readonly tipo: "impossivel"; readonly motivo: string }
  | {
      readonly tipo: "pronta";
      readonly custo: CustoDoGrau;
      /** O mesmo custo com as gemas e a bênção fabricadas. */
      readonly fabricando: CustoTotal;
    };

export function contarGrau(oficina: Oficina, pedido: PedidoDeGrau): ContaDoGrau {
  const { grau: tabela, receitaDe } = oficina;
  const custo = grau(tabela, pedido);
  if (custo.erro !== undefined) return { tipo: "impossivel", motivo: custo.erro };
  const { falta, z } = abre(custo.total, receitaDe, new Set([...tabela.gema, tabela.bencao.id]));
  return { tipo: "pronta", custo, fabricando: { ...falta, z } };
}

/** "Sem grau para D". */
export function nomeDaSubida(tabela: TabelaDeGrau, de: number): string {
  return `${de === 0 ? "Sem grau" : (tabela.nomes[de] ?? "")} para ${tabela.nomes[de + 1] ?? ""}`;
}

/** A conta do grau, na forma que a lista de crafts recebe. */
export function pedidoDoGrau(tabela: TabelaDeGrau, p: PedidoDeGrau, custo: CustoDoGrau): NovoPedido {
  const de = p.de === 0 ? "sem grau" : `de ${tabela.nomes[p.de]}`;
  return {
    tipo: "conta",
    nome: `Grau ${tabela.nomes[p.para]}`,
    detalhe: `${de} a ${tabela.nomes[p.para]}, opção ${p.modo}`,
    icone: tabela.gema[p.para - 1] ?? 0,
    custo: custo.total,
  };
}
