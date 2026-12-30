// O que a pessoa quer em cada slot. Funções puras, sem Angular.
import { acoes, type Entrada, type Linha, linhaDe, type Slot, slotDe, type Variante } from "@betel/radar";

/** No lugar das linhas, aceita qualquer resultado do sorteio. */
export const QUALQUER = "*";

export interface MetaDoRadar {
  /** Número do slot. */
  readonly n: number;
  /** Qual das formas de colocar o encanto. */
  readonly via: number;
  /** Linhas que servem, ou só `QUALQUER`. */
  readonly linhas: readonly string[];
  /** Menor nível aceito no sorteio. */
  readonly min: number;
  /** Nível a alcançar. */
  readonly alvo: number;
  /** Caminho escolhido em cada nível, quando há mais de um. */
  readonly rota: Readonly<Record<number, number>>;
  /** O slot não entra na conta. */
  readonly fora?: boolean;
}

export function exigirSlot(variante: Variante, n: number): Slot {
  const slot = slotDe(variante, n);
  if (!slot) throw new Error(`Slot ${n} não existe`);
  return slot;
}
export function exigirEntrada(slot: Slot, via: number): Entrada {
  const entrada = slot.entrar[via];
  if (!entrada) throw new Error(`Slot ${slot.n} não tem a entrada ${via}`);
  return entrada;
}
export function exigirLinha(slot: Slot, id: string): Linha {
  const linha = linhaDe(slot, id);
  if (!linha) throw new Error(`Slot ${slot.n} não tem ${id}`);
  return linha;
}

export function aceitaQualquer(meta: Pick<MetaDoRadar, "linhas">): boolean {
  return meta.linhas[0] === QUALQUER;
}

/** As linhas que uma entrada pode dar. */
export function linhasDaEntrada(slot: Slot, entrada: Entrada): Linha[] {
  return slot.linhas.filter((l) =>
    entrada.tipo === "sorteio"
      ? (entrada.tab ?? []).some(([linha]) => linha === l.id)
      : entrada.so
        ? entrada.so.includes(l.id)
        : l.soSubindo !== true,
  );
}

/** Maior nível que o sorteio dá, entre as linhas aceitas. */
export function nivelMaximoDoSorteio(entrada: Entrada, linhas: readonly string[] = [QUALQUER]): number {
  const serve = (linha: string) => linhas[0] === QUALQUER || linhas.includes(linha);
  return Math.max(1, ...(entrada.tab ?? []).filter(([l]) => serve(l)).map(([, nivel]) => nivel));
}

/** Até onde dá para subir sem risco nenhum. */
function nivelSemRisco(slot: Slot, linha: string): number {
  let nivel = 1;
  for (;;) {
    const certa = acoes(slot, linha, nivel).find((a) => a.res.length === 1)?.res[0];
    if (!certa || certa[2] !== undefined || certa[1] <= nivel) return nivel;
    nivel = certa[1];
  }
}

/**
 * Meta inicial de cada slot. No sorteio, aceita qualquer resultado, menos no último sorteado. Na
 * escolha, a primeira opção, até onde não há risco.
 */
export function metaPadrao(variante: Variante): MetaDoRadar[] {
  const ultimoSorteado = variante.slots.filter((s) => s.entrar[0]?.tipo === "sorteio").at(-1);
  return variante.slots.map((slot) => {
    const entrada = exigirEntrada(slot, 0);
    const linha = linhasDaEntrada(slot, entrada)[0] ?? slot.linhas[0];
    if (!linha) throw new Error(`Slot ${slot.n} sem encantos`);
    const semRisco = nivelSemRisco(slot, linha.id);
    const sobe = acoes(slot, linha.id, 1).length > 0;
    return {
      n: slot.n,
      via: 0,
      linhas: entrada.tipo === "sorteio" && slot !== ultimoSorteado ? [QUALQUER] : [linha.id],
      min: 1,
      alvo: !sobe ? 1 : semRisco > 1 ? semRisco : Math.min(5, linha.niveis.length),
      rota: {},
    };
  });
}

/** A meta guardada, se ainda combina com os dados; senão, a inicial. */
export function metaValida(variante: Variante, guardada: readonly MetaDoRadar[] | undefined): MetaDoRadar[] {
  const combina =
    guardada?.length === variante.slots.length &&
    variante.slots.every((slot, i) => {
      const m = guardada[i];
      return (
        m?.n === slot.n &&
        slot.entrar[m.via] !== undefined &&
        m.linhas.length > 0 &&
        m.linhas.every((l) => l === QUALQUER || linhaDe(slot, l) !== undefined)
      );
    });
  return combina ? [...guardada] : metaPadrao(variante);
}

/** Troca o que se quer do sorteio de um slot, sem deixar um nível que ele não dá. */
export function mudarDesejo(
  variante: Variante,
  meta: readonly MetaDoRadar[],
  mudanca: { slot: number; via: number; linha?: string; min?: number },
): MetaDoRadar[] {
  return meta.map((m) => {
    if (m.n !== mudanca.slot) return m;
    const base = m.via === mudanca.via ? m : { ...m, via: mudanca.via, linhas: [QUALQUER], min: 1, rota: {} };
    const linhas = mudanca.linha === undefined ? base.linhas : [mudanca.linha];
    const entrada = exigirEntrada(exigirSlot(variante, m.n), mudanca.via);
    const min = Math.min(mudanca.min ?? base.min, nivelMaximoDoSorteio(entrada, linhas));
    return { ...base, linhas, min };
  });
}
