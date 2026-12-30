// O que cada tela manda para a lista de crafts. Funções puras, sem Angular.
import { type CustoTotal, custoDe, soma, type Variante } from "@betel/radar";
import type { Extras } from "./conta";
import type { NovoPedido } from "./lista";
import { aceitaQualquer, exigirLinha, exigirSlot, type MetaDoRadar } from "./meta";
import { nivelFinal } from "./meta-edicao";
import { fabricacoesDe, nomeNoNivel, type Oficina, type PecaDaOficina } from "./oficina";

const nomeDaPeca = ({ nome, detalhe }: PecaDaOficina): string => (detalhe ? `${nome} (${detalhe})` : nome);

/** "slot 4: qualquer um; slot 2: Fogo Nv 3 ou Gelo Nv 3", para identificar a conta numa lista. */
export function resumoDaMeta(variante: Variante, metas: readonly MetaDoRadar[]): string {
  return metas
    .filter((m) => m.fora !== true)
    .map((m) => {
      if (aceitaQualquer(m)) return `slot ${m.n}: qualquer um`;
      const slot = exigirSlot(variante, m.n);
      const nivel = nivelFinal(slot, m);
      const nomes = m.linhas.map((l) => {
        const linha = exigirLinha(slot, l);
        return nomeNoNivel(linha, Math.min(nivel, linha.niveis.length));
      });
      return `slot ${m.n}: ${nomes.join(" ou ")}`;
    })
    .join("; ");
}

export function pedidoDaMeta(
  variante: Variante,
  peca: PecaDaOficina,
  metas: readonly MetaDoRadar[],
  extras: Extras,
  custo: CustoTotal,
): NovoPedido {
  return {
    tipo: "conta",
    nome: nomeDaPeca(peca),
    detalhe: [
      resumoDaMeta(variante, metas),
      extras.peca && fabricacoesDe(variante, peca.item).length > 0 ? "com a peça" : "",
      extras.refino && variante.refino ? "com o refino" : "",
    ]
      .filter((t) => t !== "")
      .join("; "),
    icone: peca.item,
    custo,
  };
}

/** Só a peça: pela receita dela, quando há, ou pela soma dos passos que não são alternativas. */
export function pedidoDaPeca(oficina: Oficina, variante: Variante, peca: PecaDaOficina): NovoPedido {
  if (oficina.receitaDe[peca.item]) return { tipo: "item", item: peca.item };
  const custo = fabricacoesDe(variante, peca.item)
    .filter((f) => !f.alternativa)
    .reduce((t, f) => soma(t, custoDe(f)), { z: 0 } as CustoTotal);
  return { tipo: "conta", nome: nomeDaPeca(peca), detalhe: "só a peça", icone: peca.item, custo };
}
