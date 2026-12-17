// Prévia da run pelo mesmo motor da API (@betel/scoring) e o corpo enviado para registrá-la.
import {
  type CategoriaEmprestimo,
  type ConfigPontuacao,
  calcularParticipacao,
  dividirEmprestimos,
  ErroDominio,
  type StatusRun,
} from "@betel/scoring";
import { paraCentesimos } from "../../../shared/dominio/cadastros";
import { agruparContas, type ContaRun, type GanhoRun } from "./contas-run";
import { calcularPreviaPo, type PreviaPo, type RegraPo, REGRA_PO_NOVA } from "./previa-po";
import { type Catalogos, encontroDe, funcaoDe, indicePersonagens, type RascunhoRun } from "./runs.modelos";

/**
 * Corpo de POST /api/runs (e da correção e da confirmação de rascunho), como o backend lê em
 * backend/src/runs/entrada-run.ts. Campos opcionais só vão quando têm valor. As pendências do
 * assistente garantem que os ids estão preenchidos antes do envio; o backend valida de novo.
 */
export interface CorpoRegistroRun {
  readonly data: string;
  readonly instanciaId: string | null;
  readonly encontroId: string | null;
  readonly status: StatusRun;
  readonly pontuacaoBetelgeuse?: number;
  readonly observacao?: string;
  readonly participantes: readonly CorpoParticipanteRun[];
  readonly drops: readonly { readonly itemId: string | null; readonly quantidade: number | null }[];
  /** D64: total dos pós mostrado na revisão, para a API recusar se os preços mudaram. */
  readonly totalPoPrevisto?: number;
  readonly destinoDiferencaPo?: string;
  readonly gerarCreditoPo?: boolean;
}

export interface CorpoParticipanteRun {
  readonly personagemId: string | null;
  /** A função exercida; sem ela, o backend usa a função padrão da `classeId`. */
  readonly funcaoId?: string;
  readonly classeId?: string | null;
  readonly fracaoCentesimos: 100 | 50 | 0;
  readonly emprestimos: readonly CorpoEmprestimoRun[];
}

export interface CorpoEmprestimoRun {
  readonly credorJogadorId: string | null;
  readonly categoria: CategoriaEmprestimo;
  readonly itemId?: string;
  readonly itemDescricao?: string;
  /** Pontos-base (2550 = 25,5%). Sem ele, vale a sugestão da categoria. */
  readonly percentualInformadoBp?: number | null;
}

export interface LinhaPrevia {
  personagem: string;
  jogador: string;
  funcao: string;
  rank: number;
  pontos: number;
  parcelas: { credor: string; percentualAplicadoBp: number; pontos: number }[];
  pontosTomador: number;
  /** D64: crédito dos pós do personagem. */
  creditoPo: number;
  reducao: boolean;
  erro: string | null;
}

export interface Previa {
  linhas: LinhaPrevia[];
  /** O que cada conta ganha com a run: participação (já com as parcelas) e créditos dos pós. */
  contas: ContaRun[];
  /** Pontos de participação gerados. */
  total: number;
  po: PreviaPo;
  erros: string[];
}

/** Mesmo cálculo da API, feito no navegador pelo motor compartilhado. */
export function calcularPrevia(
  r: RascunhoRun,
  config: ConfigPontuacao,
  cat: Catalogos,
  regraPo: RegraPo = REGRA_PO_NOVA,
): Previa {
  const pessoas = indicePersonagens(cat.jogadores);
  const apelido = new Map(cat.jogadores.map((j) => [j.id, j.apelido]));
  const ganhos: GanhoRun[] = [];
  const po = calcularPreviaPo(r, cat, regraPo);
  const erros: string[] = [];
  const encontro = encontroDe(r, cat);
  if (encontro === null) return { linhas: [], contas: [], total: 0, po, erros: [] };

  const linhas = r.participantes.flatMap((p): LinhaPrevia[] => {
    const pessoa = p.personagemId === null ? undefined : pessoas.get(p.personagemId);
    const funcao = funcaoDe(p, cat);
    if (pessoa === undefined || funcao === null) return [];
    const base = {
      personagem: pessoa.nome,
      jogador: pessoa.apelido,
      funcao: funcao.nome,
      rank: funcao.rank,
      creditoPo: po.creditos.get(p.personagemId ?? "") ?? 0,
    };
    try {
      const calc = calcularParticipacao(
        {
          rank: funcao.rank,
          multiplicadorEncontroCentesimos: encontro.multiplicadorCentesimos,
          status: r.status,
          fracaoCentesimos: p.fracaoCentesimos,
        },
        config,
      );
      const div = dividirEmprestimos(
        calc.pontos,
        pessoa.jogadorId,
        p.emprestimos.map((e) => {
          const bp = e.percentualInformado === null ? null : paraCentesimos(e.percentualInformado);
          return {
            credorJogadorId: e.credorJogadorId ?? "",
            categoria: e.categoria,
            ...(bp === null ? {} : { percentualInformadoBp: bp }),
          };
        }),
        config,
      );
      ganhos.push({
        jogadorId: pessoa.jogadorId,
        jogador: pessoa.apelido,
        personagem: pessoa.nome,
        participacao: div.pontosTomador,
        creditoPo: base.creditoPo,
      });
      for (const parc of div.parcelas) {
        ganhos.push({
          jogadorId: parc.credorJogadorId,
          jogador: apelido.get(parc.credorJogadorId) ?? "?",
          personagem: null,
          participacao: parc.pontos,
          creditoPo: 0,
        });
      }
      return [
        {
          ...base,
          pontos: calc.pontos,
          parcelas: div.parcelas.map((parc) => ({
            credor: apelido.get(parc.credorJogadorId) ?? "?",
            percentualAplicadoBp: parc.percentualAplicadoBp,
            pontos: parc.pontos,
          })),
          pontosTomador: div.pontosTomador,
          reducao: div.reducaoProporcionalAplicada,
          erro: null,
        },
      ];
    } catch (e) {
      const msg = e instanceof ErroDominio ? e.message : String(e);
      erros.push(`${pessoa.nome}: ${msg}`);
      return [{ ...base, pontos: 0, parcelas: [], pontosTomador: 0, reducao: false, erro: msg }];
    }
  });

  const total = linhas.reduce((a, l) => a + l.pontos, 0);
  return { linhas, contas: agruparContas(ganhos), total, po, erros };
}

/** Corpo de POST /api/runs (ou do campo `run` na correção). */
export function montarCorpo(r: RascunhoRun, cat: Catalogos, po: PreviaPo | null = null): CorpoRegistroRun {
  return {
    data: r.data,
    instanciaId: r.instanciaId,
    encontroId: r.encontroId,
    status: r.status,
    ...(r.pontuacaoBetelgeuse === null ? {} : { pontuacaoBetelgeuse: r.pontuacaoBetelgeuse }),
    ...(r.observacao.trim() === "" ? {} : { observacao: r.observacao.trim() }),
    participantes: r.participantes.map((p) => {
      const funcao = funcaoDe(p, cat);
      return {
        personagemId: p.personagemId,
        ...(funcao === null ? { classeId: p.classeId } : { funcaoId: funcao.id }),
        fracaoCentesimos: p.fracaoCentesimos,
        emprestimos: p.emprestimos.map((e) => ({
          credorJogadorId: e.credorJogadorId,
          categoria: e.categoria,
          ...(e.itemId === null ? { itemDescricao: e.itemDescricao.trim() } : { itemId: e.itemId }),
          ...(e.percentualInformado === null
            ? {}
            : { percentualInformadoBp: paraCentesimos(e.percentualInformado) }),
        })),
      };
    }),
    drops: r.drops.map((d) => ({ itemId: d.itemId, quantidade: d.quantidade })),
    ...(po === null || po.pos.length === 0 ? {} : { totalPoPrevisto: po.total }),
    ...(po?.pedeDecisao === true && r.destinoDiferencaPo ? { destinoDiferencaPo: r.destinoDiferencaPo } : {}),
    ...(po?.antesDaRegra === true && r.gerarCreditoPo ? { gerarCreditoPo: true } : {}),
  };
}
