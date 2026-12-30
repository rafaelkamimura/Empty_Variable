// As chances do modo Encantar, prontas para mostrar. Funções puras, sem Angular.
import {
  acoes,
  type ChanceDoSorteio,
  type CustoTotal,
  custoDe,
  type Entrada,
  type Slot,
  type Variante,
} from "@betel/radar";
import {
  aceitaQualquer,
  exigirEntrada,
  exigirLinha,
  linhasDaEntrada,
  type MetaDoRadar,
  QUALQUER,
} from "./meta";
import { numero, porcentagem } from "./numeros";
import { rotuloDoNivel } from "./oficina";

export interface EncantoColocado {
  readonly linha: string;
  readonly nivel: number;
}

/** O que um slot precisa dar para a volta servir. */
export interface SlotDaVolta {
  readonly slot: Slot;
  readonly entrada: Entrada;
  /** Chance de servir, de 0 a 1. */
  readonly chance: number;
  /** Os resultados que servem. */
  readonly serve: readonly ChanceDoSorteio[];
  /** O que se aceita, por extenso. */
  readonly quer: string;
}

/**
 * Uma volta até o slot pedido. A falha apaga todos os slots, então cada volta refaz os anteriores: os
 * de escolha voltam iguais, e os sorteados precisam servir de novo ao que está marcado neles.
 */
export function voltaAte(
  encantos: Readonly<Record<number, EncantoColocado>>,
  variante: Variante,
  meta: readonly MetaDoRadar[],
  alvo: number,
  via: number,
): SlotDaVolta[] {
  const fim = variante.slots.findIndex((s) => s.n === alvo);
  return variante.slots.slice(0, fim + 1).map((slot, i): SlotDaVolta => {
    const guardada = meta.find((m) => m.n === slot.n);
    const m =
      guardada && (i !== fim || guardada.via === via) ? guardada : { via, linhas: [QUALQUER], min: 1 };
    const entrada = exigirEntrada(slot, m.via);
    const todas = aceitaQualquer(m);
    if (entrada.tipo !== "sorteio") {
      const id = encantos[slot.n]?.linha ?? (todas ? linhasDaEntrada(slot, entrada)[0]?.id : m.linhas[0]);
      const linha = exigirLinha(slot, id ?? "");
      return { slot, entrada, chance: 1, serve: [[linha.id, 1, 1]], quer: linha.nome };
    }
    const serve = (entrada.tab ?? []).filter(([l, n]) => (todas || m.linhas.includes(l)) && n >= m.min);
    const linhas = todas ? slot.linhas : m.linhas.map((l) => exigirLinha(slot, l));
    const maior = Math.max(...linhas.map((l) => l.niveis.length));
    const primeira = linhas[0];
    const nivel =
      m.min > 1 && primeira ? ` ${rotuloDoNivel(primeira, m.min)}${m.min < maior ? " ou mais" : ""}` : "";
    return {
      slot,
      entrada,
      chance: Math.min(1, serve.reduce((s, [, , p]) => s + p, 0) / 100),
      serve,
      quer: (todas ? "qualquer um" : linhas.map((l) => l.nome).join(" ou ")) + nivel,
    };
  });
}

/** "1 em 250" quando a chance é pequena; "35%" quando não é. */
export function fraseDaChance(p: number): string {
  return p > 0 && p < 0.1 ? `1 em ${numero(Math.round(1 / p))}` : porcentagem(p);
}

/** Uma forma de subir o encanto que está no slot. */
export interface OpcaoDeSubida {
  /** Posição em `slot.subir`. */
  readonly indice: number;
  readonly rotulo: string;
  readonly custo: CustoTotal;
  /** Chance de subir, de 0 a 1. */
  readonly chance: number;
  /** O que pode acontecer: "50% vai a Nv 2", "50% fica igual". */
  readonly resultados: readonly string[];
}

export function opcoesDeSubida(slot: Slot, encanto: EncantoColocado): OpcaoDeSubida[] {
  return acoes(slot, encanto.linha, encanto.nivel).map((acao) => {
    const outra = (linha?: string) => linha !== undefined && linha !== encanto.linha;
    const sobe = acao.res.filter(([, n, l]) => outra(l) || n > encanto.nivel);
    return {
      indice: slot.subir.indexOf(acao),
      rotulo: acao.r ?? "Subir",
      custo: custoDe(acao),
      chance: Math.min(
        1,
        sobe.reduce((s, [p]) => s + p, 0),
      ),
      resultados: acao.res
        .filter(([p]) => p > 1e-9)
        .map(([p, n, l]) => {
          const linha = exigirLinha(slot, l ?? encanto.linha);
          const destino = outra(l)
            ? `vira ${linha.nome}`
            : n === encanto.nivel
              ? "fica igual"
              : `${n > encanto.nivel ? "vai a" : "cai a"} ${rotuloDoNivel(linha, n)}`;
          return `${porcentagem(p)} ${destino}`;
        }),
    };
  });
}
