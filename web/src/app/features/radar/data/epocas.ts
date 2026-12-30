// Os conteúdos pela época em que chegam ao LATAM. Funções puras, sem Angular.
import { type ConteudoDoRadar, ordenarPorEstreia, type Radar } from "./conteudos";
import { instanteDe } from "./formato";

export const JA_NO_LATAM = "latam";
export const SEM_PREVISAO = "sem-previsao";

/** O que já chegou, inteiro ou em parte; o trimestre do roadmap; ou sem previsão. */
export function epocaDe(c: ConteudoDoRadar): string {
  return c.situacao === "latam" || c.situacao === "parcial"
    ? JA_NO_LATAM
    : (c.previsao_latam ?? SEM_PREVISAO);
}

export interface EpocaDoLatam {
  readonly id: string;
  readonly nome: string;
  readonly detalhe: string;
  readonly conteudos: readonly ConteudoDoRadar[];
}

/**
 * Uma época para o que já chegou, uma por trimestre do roadmap e uma para o que não tem previsão. O
 * que já chegou vem na ordem em que chegou; o resto, pela estreia no kRO.
 */
export function epocasDoLatam(radar: Radar, conteudos: readonly ConteudoDoRadar[]): EpocaDoLatam[] {
  const naOrdem = ordenarPorEstreia(conteudos);
  const chegada = (c: ConteudoDoRadar): number => instanteDe(c.datas.LATAM) ?? Infinity;
  const epoca = (id: string, nome: string, detalhe: string): EpocaDoLatam => {
    const daEpoca = naOrdem.filter((c) => epocaDe(c) === id);
    return {
      id,
      nome,
      detalhe,
      conteudos: id === JA_NO_LATAM ? daEpoca.sort((a, b) => chegada(a) - chegada(b) || 0) : daEpoca,
    };
  };
  return [
    epoca(JA_NO_LATAM, "Já no LATAM", "completo ou em parte"),
    ...radar.roadmap.trimestres.map((t) => epoca(t.id, t.nome, t.periodo)),
    epoca(SEM_PREVISAO, "Sem previsão", "fora do roadmap"),
  ];
}
