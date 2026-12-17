// D64: prévia dos créditos de Pó de Meteorito, pelo mesmo motor da API (@betel/scoring).
import {
  destinarDiferenca,
  dividirCreditosPo,
  ErroDominio,
  type ParticipantePo,
  precoDoPo,
  totalDosPos,
} from "@betel/scoring";
import type { DetalheRun } from "./detalhe-run.modelos";
import { type Catalogos, funcaoDe, indicePersonagens, type RascunhoRun } from "./runs.modelos";

/** De onde vêm os preços: na correção, os gravados na run original valem mais que os do catálogo. */
export interface RegraPo {
  readonly precosGravados: ReadonlyMap<string, number>;
  /** A run corrigida é de antes desta regra: só gera crédito se o gestor pedir. */
  readonly antesDaRegra: boolean;
}

export const REGRA_PO_NOVA: RegraPo = { precosGravados: new Map(), antesDaRegra: false };

export function regraPoDaCorrecao(run: Pick<DetalheRun, "totalPo" | "drops">): RegraPo {
  return {
    precosGravados: new Map(
      run.drops.flatMap((d) => (d.precoUnitario == null ? [] : [[d.item.id, d.precoUnitario]])),
    ),
    antesDaRegra: run.totalPo == null,
  };
}

/** Pó com o preço usado na conta. */
export interface LinhaPo {
  readonly itemId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly precoUnitario: number;
  readonly total: number;
}

export interface PreviaPo {
  readonly pos: readonly LinhaPo[];
  readonly total: number;
  /** Crédito por id de personagem. */
  readonly creditos: ReadonlyMap<string, number>;
  /** Pontos que não cabem em créditos iguais por rank e ainda esperam a decisão de quem recebe. */
  readonly diferenca: number;
  /** A divisão deixou diferença, decidida ou não. */
  readonly pedeDecisao: boolean;
  readonly candidatos: readonly { readonly id: string; readonly nome: string }[];
  /** Run antiga em correção que tem pós: a tela oferece gerar os créditos. */
  readonly antesDaRegra: boolean;
  readonly erro: string | null;
}

export function calcularPreviaPo(r: RascunhoRun, cat: Catalogos, regra: RegraPo): PreviaPo {
  const itens = new Map(cat.itens.map((i) => [i.id, i]));
  const pos = r.drops.flatMap((d): LinhaPo[] => {
    const item = d.itemId === null ? undefined : itens.get(d.itemId);
    if (item === undefined || d.quantidade === null || !Number.isInteger(d.quantidade) || d.quantidade < 1)
      return [];
    const referencia = precoDoPo(item.idJogo, item.precoVigente);
    if (referencia === null) return [];
    const precoUnitario = regra.precosGravados.get(item.id) ?? referencia;
    const total = d.quantidade * precoUnitario;
    return [{ itemId: item.id, nome: item.nome, quantidade: d.quantidade, precoUnitario, total }];
  });
  const vazia: PreviaPo = {
    pos,
    total: 0,
    creditos: new Map(),
    diferenca: 0,
    pedeDecisao: false,
    candidatos: [],
    antesDaRegra: regra.antesDaRegra && pos.length > 0,
    erro: null,
  };
  if (pos.length === 0 || (regra.antesDaRegra && r.gerarCreditoPo !== true)) return vazia;

  const pessoas = indicePersonagens(cat.jogadores);
  const participantes = r.participantes.flatMap((p): (ParticipantePo & { nome: string })[] => {
    const pessoa = p.personagemId === null ? undefined : pessoas.get(p.personagemId);
    const funcao = funcaoDe(p, cat);
    if (p.personagemId === null || pessoa === undefined || funcao === null) return [];
    return [
      { id: p.personagemId, nome: pessoa.nome, rank: funcao.rank, fracaoCentesimos: p.fracaoCentesimos },
    ];
  });
  try {
    const total = totalDosPos(pos);
    const divisao = dividirCreditosPo(total, participantes);
    const candidatos = participantes.filter((p) => p.fracaoCentesimos > 0);
    const destino = candidatos.find((p) => p.id === r.destinoDiferencaPo)?.id ?? null;
    const final = destino === null ? divisao : destinarDiferenca(divisao, participantes, destino);
    return {
      ...vazia,
      total,
      creditos: final.creditos,
      diferenca: final.diferenca,
      pedeDecisao: divisao.diferenca > 0,
      candidatos: divisao.diferenca > 0 ? candidatos.map(({ id, nome }) => ({ id, nome })) : [],
    };
  } catch (e) {
    return { ...vazia, erro: e instanceof ErroDominio ? e.message : String(e) };
  }
}
