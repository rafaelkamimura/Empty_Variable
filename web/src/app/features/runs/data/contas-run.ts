// Ganhos da run por conta (jogador), somando os personagens dele. Puro: a revisão e o detalhe usam a
// mesma função, para mostrarem os mesmos números.
import type { DetalheRun } from "./detalhe-run.modelos";

/** Um ganho de uma conta. Sem personagem: parcela de quem emprestou um item. */
export interface GanhoRun {
  readonly jogadorId: string;
  readonly jogador: string;
  readonly personagem: string | null;
  readonly participacao: number;
  readonly creditoPo: number;
}

export interface ContaRun {
  readonly jogadorId: string;
  readonly jogador: string;
  readonly personagens: readonly string[];
  /** Pontos da participação, já sem as parcelas pagas e com as recebidas. */
  readonly participacao: number;
  /** D64: créditos de troca dos Pós de Meteorito. */
  readonly creditoPo: number;
}

/** Agrupa pelo id da conta. Ordem: mais créditos dos pós, depois mais participação, depois o apelido. */
export function agruparContas(ganhos: readonly GanhoRun[]): ContaRun[] {
  const contas = new Map<string, ContaRun>();
  for (const g of ganhos) {
    const c = contas.get(g.jogadorId);
    contas.set(g.jogadorId, {
      jogadorId: g.jogadorId,
      jogador: g.jogador,
      personagens: [...(c?.personagens ?? []), ...(g.personagem === null ? [] : [g.personagem])],
      participacao: (c?.participacao ?? 0) + g.participacao,
      creditoPo: (c?.creditoPo ?? 0) + g.creditoPo,
    });
  }
  return [...contas.values()].sort(
    (a, b) =>
      b.creditoPo - a.creditoPo ||
      b.participacao - a.participacao ||
      a.jogador.localeCompare(b.jogador, "pt-BR"),
  );
}

/** Contas de uma run registrada, com os valores gravados nela. */
export function contasDaRun(participacoes: DetalheRun["participacoes"]): ContaRun[] {
  return agruparContas(
    participacoes.flatMap((p): GanhoRun[] => [
      {
        jogadorId: p.jogador.id,
        jogador: p.jogador.apelido,
        personagem: p.personagem.nome,
        participacao: p.pontosGerados - p.emprestimos.reduce((soma, e) => soma + e.pontos, 0),
        creditoPo: p.creditoPo,
      },
      ...p.emprestimos.map((e) => ({
        jogadorId: e.credor.id,
        jogador: e.credor.apelido,
        personagem: null,
        participacao: e.pontos,
        creditoPo: 0,
      })),
    ]),
  );
}
