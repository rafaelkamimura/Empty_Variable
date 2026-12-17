import { ErroDominio, RANK_MAX, RANK_MIN } from "./tipos.js";

/**
 * Pós de Meteorito que valem crédito de troca (D64), pelo ID do item no jogo, com o preço de referência
 * em pontos. O preço configurado no catálogo (D21) tem prioridade. O Pó de Meteorito comum (1000372) e
 * os fragmentos não estão aqui e por isso não geram crédito.
 */
export const PRECO_REFERENCIA_PO: ReadonlyMap<number, number> = new Map([
  [1000398, 5_000], // Poder
  [1000399, 100], // Estâmina
  [1000400, 800], // Concentração
  [1000401, 2_500], // Criatividade
  [1000402, 8_000], // Feitiço
  [1000403, 300], // Sabedoria
]);

/** Maior valor de um lançamento (inteiro de 32 bits no ledger). */
export const PONTOS_MAXIMOS = 2_147_483_647;

/** Preço em pontos de um pó: o configurado no catálogo ou, na falta, o de referência. Nulo se não é pó. */
export function precoDoPo(idJogo: number | null, precoConfigurado: number | null): number | null {
  const referencia = idJogo === null ? undefined : PRECO_REFERENCIA_PO.get(idJogo);
  return referencia === undefined ? null : (precoConfigurado ?? referencia);
}

/** Soma de quantidade × preço. Recusa um total que não cabe no ledger. */
export function totalDosPos(pos: readonly { quantidade: number; precoUnitario: number }[]): number {
  const total = pos.reduce((soma, p) => soma + BigInt(p.quantidade) * BigInt(p.precoUnitario), 0n);
  if (total > BigInt(PONTOS_MAXIMOS)) {
    throw new ErroDominio("TOTAL_PO_INVALIDO", "O valor dos pós passa do máximo aceito num lançamento.");
  }
  return Number(total);
}

export interface ParticipantePo {
  /** Identificador do personagem na run. */
  readonly id: string;
  /** Rank da função exercida nesta run. */
  readonly rank: number;
  /** Fração 0 (não participou) não recebe crédito. Parcial e completa têm o peso inteiro do rank. */
  readonly fracaoCentesimos: number;
}

export interface CreditoRank {
  readonly rank: number;
  readonly quantidade: number;
  readonly credito: number;
}

export interface DivisaoPo {
  readonly total: number;
  readonly somaRanks: number;
  /** Múltiplo usado no ajuste: 100, 10 ou 1. */
  readonly escala: number;
  /** Crédito por personagem de cada rank presente, em ordem crescente de rank. */
  readonly porRank: readonly CreditoRank[];
  /** Crédito de cada participante, inclusive zero para os não elegíveis. */
  readonly creditos: ReadonlyMap<string, number>;
  /** O que nem em unidades cabe com créditos iguais por rank. Maior que zero exige uma decisão. */
  readonly diferenca: number;
}

interface Grupo {
  readonly rank: bigint;
  readonly quantidade: bigint;
}

const ESCALAS = [100, 10, 1] as const;

const mdc = (a: bigint, b: bigint): bigint => (b === 0n ? a : mdc(b, a % b));

/** Divisão inteira arredondada para baixo, também com numerador negativo (denominador > 0). */
function piso(numerador: bigint, denominador: bigint): bigint {
  const q = numerador / denominador;
  return numerador % denominador < 0n ? q - 1n : q;
}

/**
 * Existe c[r] inteiro, não negativo e crescente ou igual por rank com Σ n[r] × c[r] = alvo?
 *
 * Escrevendo c[r] como soma de incrementos ≥ 0, vira o problema das moedas com valores iguais à
 * quantidade de personagens do rank r para cima. Dividindo tudo pelo mdc, todo valor a partir de
 * (maior moeda)² é possível; abaixo disso, a tabela responde.
 */
function existeSolucao(grupos: readonly Grupo[], alvo: bigint): boolean {
  const moedas: bigint[] = [];
  let acumulado = 0n;
  for (const g of [...grupos].reverse()) moedas.push((acumulado += g.quantidade));
  const divisor = moedas.reduce(mdc);
  if (alvo % divisor !== 0n) return false;
  const reduzidas = moedas.map((m) => Number(m / divisor));
  const maior = Math.max(...reduzidas);
  const reduzido = alvo / divisor;
  if (reduzido >= BigInt(maior * maior)) return true;
  const possivel = [true];
  for (let v = 1; v <= Number(reduzido); v++) possivel[v] = reduzidas.some((m) => possivel[v - m] === true);
  return possivel[Number(reduzido)] === true;
}

/**
 * Créditos múltiplos de `escala` que somam `total` com a menor soma de n × (S × c − T × r)², ou a menor
 * sequência em ordem de rank no empate. Só chamar quando `existeSolucao`.
 *
 * Busca exata: percorre os ranks em ordem, cada um a partir do seu melhor valor para os dois lados, e
 * corta quando o custo já feito mais o mínimo possível do resto passa do limite. O limite começa
 * pequeno e cresce até aparecer solução, então a melhor dentro dele é a melhor de todas.
 */
function melhorDivisao(grupos: readonly Grupo[], total: bigint, escala: bigint): bigint[] {
  const pessoas = grupos.reduce((a, g) => a + g.quantidade, 0n);
  const somaRanks = grupos.reduce((a, g) => a + g.quantidade * g.rank, 0n);
  let limite = pessoas * (somaRanks * escala) ** 2n;
  for (;;) {
    let melhor: { custo: bigint; creditos: bigint[] } | null = null;

    const visitar = (
      i: number,
      creditos: bigint[],
      custo: bigint,
      desvio: bigint,
      restantes: bigint,
    ): void => {
      const grupo = grupos[i];
      if (grupo === undefined) {
        if (desvio !== 0n) return;
        const menor =
          melhor === null ||
          custo < melhor.custo ||
          (custo === melhor.custo && menorSequencia(creditos, melhor.creditos));
        if (menor) melhor = { custo, creditos };
        return;
      }
      const { rank, quantidade } = grupo;
      const minimo = creditos[i - 1] ?? 0n;
      const depois = restantes - quantidade;
      const tentar = (c: bigint): boolean => {
        const d = somaRanks * c - total * rank;
        const custoNovo = custo + quantidade * d * d;
        const desvioNovo = desvio + quantidade * d;
        const teto = melhor === null ? limite : melhor.custo;
        const dentro =
          depois === 0n
            ? desvioNovo === 0n && custoNovo <= teto
            : custoNovo * depois + desvioNovo * desvioNovo <= teto * depois;
        if (dentro) visitar(i + 1, [...creditos, c], custoNovo, desvioNovo, depois);
        return dentro;
      };
      // Desvio que zera o resto com a mesma parte para cada personagem ainda não resolvido.
      const centro = piso(total * rank * restantes - desvio, somaRanks * restantes * escala) * escala;
      for (let c = centro; c >= minimo && tentar(c); c -= escala);
      const acima = centro + escala;
      for (let c = acima > minimo ? acima : minimo; tentar(c); c += escala);
    };

    visitar(0, [], 0n, 0n, pessoas);
    const achada = melhor as { custo: bigint; creditos: bigint[] } | null;
    if (achada !== null) return achada.creditos;
    limite *= 4n;
  }
}

function menorSequencia(a: readonly bigint[], b: readonly bigint[]): boolean {
  for (const [i, valor] of a.entries()) {
    const outro = b[i];
    if (outro !== undefined && valor !== outro) return valor < outro;
  }
  return false;
}

/**
 * Divide o valor dos pós da run (D64) entre os personagens elegíveis, com o rank como peso.
 *
 * Personagens do mesmo rank recebem o mesmo crédito, o crédito nunca diminui quando o rank sobe, e a
 * soma é exatamente o total. Tenta centenas, depois dezenas, depois unidades. Se nem em unidades fechar,
 * divide o maior valor possível e devolve o resto em `diferenca`, para `destinarDiferenca`.
 * A ordem dos participantes não muda o resultado.
 */
export function dividirCreditosPo(total: number, participantes: readonly ParticipantePo[]): DivisaoPo {
  if (!Number.isSafeInteger(total) || total < 0 || total > PONTOS_MAXIMOS) {
    throw new ErroDominio("TOTAL_PO_INVALIDO", "O valor dos pós deve ser um inteiro maior ou igual a zero.");
  }
  if (new Set(participantes.map((p) => p.id)).size !== participantes.length) {
    throw new ErroDominio(
      "PARTICIPANTE_REPETIDO",
      "O mesmo personagem aparece duas vezes na divisão dos pós.",
    );
  }
  for (const p of participantes) {
    if (!Number.isInteger(p.rank) || p.rank < RANK_MIN || p.rank > RANK_MAX) {
      throw new ErroDominio("RANK_INVALIDO", `Rank deve ser inteiro entre ${RANK_MIN} e ${RANK_MAX}.`);
    }
  }
  const elegiveis = participantes.filter((p) => p.fracaoCentesimos > 0);
  const somaRanks = elegiveis.reduce((a, p) => a + p.rank, 0);
  const ranks = [...new Set(elegiveis.map((p) => p.rank))].sort((a, b) => a - b);
  const contagem = ranks.map((rank) => ({
    rank,
    quantidade: elegiveis.filter((p) => p.rank === rank).length,
  }));

  const montar = (valores: readonly bigint[], escala: number, diferenca: number): DivisaoPo => {
    const porRank = contagem.map((g, i) => ({ ...g, credito: Number(valores[i] ?? 0n) }));
    const creditoDo = new Map(porRank.map((g) => [g.rank, g.credito]));
    const creditos = new Map(
      participantes.map((p) => [p.id, p.fracaoCentesimos > 0 ? (creditoDo.get(p.rank) ?? 0) : 0]),
    );
    return { total, somaRanks, escala, porRank, creditos, diferenca };
  };

  if (total === 0) return montar([], ESCALAS[0], 0);
  if (somaRanks === 0) {
    throw new ErroDominio(
      "PO_SEM_PARTICIPANTE",
      "A run tem pós, mas nenhum personagem com participação para receber os créditos.",
    );
  }

  const grupos = contagem.map((g) => ({ rank: BigInt(g.rank), quantidade: BigInt(g.quantidade) }));
  for (const escala of ESCALAS) {
    if (total % escala === 0 && existeSolucao(grupos, BigInt(total / escala))) {
      return montar(melhorDivisao(grupos, BigInt(total), BigInt(escala)), escala, 0);
    }
  }
  let divisivel = total - 1;
  while (!existeSolucao(grupos, BigInt(divisivel))) divisivel -= 1;
  const valores = divisivel === 0 ? [] : melhorDivisao(grupos, BigInt(divisivel), 1n);
  return montar(valores, 1, total - divisivel);
}

/**
 * Entrega a diferença da divisão ao personagem que o gestor escolheu. Sem diferença, nada muda. Com
 * diferença e sem um personagem elegível escolhido, recusa: nenhum ponto some nem é dado sem decisão.
 */
export function destinarDiferenca(
  divisao: DivisaoPo,
  participantes: readonly ParticipantePo[],
  destinoId: string | null,
): DivisaoPo {
  if (divisao.diferenca === 0) return divisao;
  const destino = participantes.find((p) => p.id === destinoId && p.fracaoCentesimos > 0);
  if (destino === undefined) {
    throw new ErroDominio(
      "DIFERENCA_PO_SEM_DESTINO",
      `A divisão dos pós deixa ${divisao.diferenca} ponto(s) de diferença. Escolha quem recebe antes de registrar.`,
    );
  }
  const creditos = new Map(divisao.creditos);
  creditos.set(destino.id, (creditos.get(destino.id) ?? 0) + divisao.diferenca);
  return { ...divisao, creditos, diferenca: 0 };
}
