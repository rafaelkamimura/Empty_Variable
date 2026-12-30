// As mudanças que a pessoa faz na meta, no modo Meta e custo. Funções puras, sem Angular.
import { type Entrada, type Linha, serve, type Slot, type Variante } from "@betel/radar";
import {
  aceitaQualquer,
  exigirEntrada,
  exigirLinha,
  exigirSlot,
  linhasDaEntrada,
  type MetaDoRadar,
  nivelMaximoDoSorteio,
  QUALQUER,
} from "./meta";

/** Uma mudança na meta de um slot, para a página aplicar. */
export type MudancaDaMeta =
  | { tipo: "incluir"; slot: number; incluir: boolean }
  | { tipo: "entrada"; slot: number; via: number }
  | { tipo: "marcar"; slot: number; linha: string }
  | { tipo: "niveis"; slot: number; min?: number; alvo?: number }
  | { tipo: "caminho"; slot: number; caminho: { de: number; opcao: number } | null };

/** As opções para marcar. Na escolha, também os encantos que só vêm subindo outro. */
export function linhasParaMarcar(slot: Slot, entrada: Entrada): Linha[] {
  const diretas = linhasDaEntrada(slot, entrada);
  if (entrada.tipo === "sorteio") return diretas;
  return [...diretas, ...slot.linhas.filter((l) => l.soSubindo === true && !diretas.includes(l))];
}

/** Se faz sentido pedir um nível além do que o sorteio dá. Aceitando qualquer um, não há o que subir. */
export function daParaSubir(slot: Slot, meta: MetaDoRadar): boolean {
  return (
    !aceitaQualquer(meta) &&
    meta.linhas.some((l) => exigirLinha(slot, l).soSubindo === true || slot.subir.some((a) => serve(a, l)))
  );
}

/** O nível em que o encanto termina, contando o sorteio e as subidas. */
export function nivelFinal(slot: Slot, meta: MetaDoRadar): number {
  const inicial = exigirEntrada(slot, meta.via).tipo === "sorteio" ? meta.min : 1;
  return daParaSubir(slot, meta) ? Math.max(meta.alvo, inicial) : inicial;
}

function trocar(
  metas: readonly MetaDoRadar[],
  slot: number,
  mudar: (m: MetaDoRadar) => MetaDoRadar,
): MetaDoRadar[] {
  return metas.map((m) => (m.n === slot ? mudar(m) : m));
}

function incluirSlot(metas: readonly MetaDoRadar[], slot: number, incluir: boolean): MetaDoRadar[] {
  return trocar(metas, slot, (m) => ({ ...m, fora: !incluir }));
}

/** Outra forma de colocar o encanto: a meta recomeça na primeira opção dela. */
function trocarEntrada(
  variante: Variante,
  metas: readonly MetaDoRadar[],
  slot: number,
  via: number,
): MetaDoRadar[] {
  const s = exigirSlot(variante, slot);
  const primeira = linhasDaEntrada(s, exigirEntrada(s, via))[0];
  return trocar(metas, slot, (m) => ({ ...m, via, linhas: [primeira?.id ?? QUALQUER], min: 1, rota: {} }));
}

/**
 * Marca ou desmarca uma opção. No sorteio dá para aceitar várias, e desmarcar a última volta a
 * aceitar qualquer uma; na escolha, vale uma só. Os níveis não passam do que as marcadas têm.
 */
function marcarLinha(
  variante: Variante,
  metas: readonly MetaDoRadar[],
  slot: number,
  linha: string,
): MetaDoRadar[] {
  const s = exigirSlot(variante, slot);
  return trocar(metas, slot, (m) => {
    const entrada = exigirEntrada(s, m.via);
    const sorteio = entrada.tipo === "sorteio";
    const marcadas = m.linhas.filter((l) => l !== QUALQUER);
    const novas =
      !sorteio || linha === QUALQUER
        ? [linha]
        : marcadas.includes(linha)
          ? marcadas.filter((l) => l !== linha)
          : [...marcadas, linha];
    const linhas = novas.length > 0 ? novas : [QUALQUER];
    const niveis = linhas.filter((l) => l !== QUALQUER).map((l) => exigirLinha(s, l).niveis.length);
    return {
      ...m,
      linhas,
      alvo: niveis.length > 0 ? Math.min(m.alvo, Math.max(...niveis)) : m.alvo,
      min: sorteio ? Math.min(m.min, nivelMaximoDoSorteio(entrada, linhas)) : 1,
    };
  });
}

function mudarNiveis(
  metas: readonly MetaDoRadar[],
  slot: number,
  niveis: { min?: number; alvo?: number },
): MetaDoRadar[] {
  return trocar(metas, slot, (m) => ({ ...m, ...niveis }));
}

/** Fixa o caminho da subida a partir de um nível. Com `null`, a conta volta a escolher sozinha. */
function fixarCaminho(
  metas: readonly MetaDoRadar[],
  slot: number,
  caminho: { de: number; opcao: number } | null,
): MetaDoRadar[] {
  return trocar(metas, slot, (m) => ({
    ...m,
    rota: caminho ? { ...m.rota, [caminho.de]: caminho.opcao } : {},
  }));
}

export function aplicarMudanca(
  variante: Variante,
  metas: readonly MetaDoRadar[],
  m: MudancaDaMeta,
): MetaDoRadar[] {
  switch (m.tipo) {
    case "incluir":
      return incluirSlot(metas, m.slot, m.incluir);
    case "entrada":
      return trocarEntrada(variante, metas, m.slot, m.via);
    case "marcar":
      return marcarLinha(variante, metas, m.slot, m.linha);
    case "niveis":
      return mudarNiveis(metas, m.slot, {
        ...(m.min === undefined ? {} : { min: m.min }),
        ...(m.alvo === undefined ? {} : { alvo: m.alvo }),
      });
    case "caminho":
      return fixarCaminho(metas, m.slot, m.caminho);
  }
}
