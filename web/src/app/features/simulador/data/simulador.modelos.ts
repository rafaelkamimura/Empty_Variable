// Tipos do simulador comuns ao hub (D61) e à estimativa (D57), como a API devolve.
import type { Elemento, Tamanho } from "@betel/simulador";

/** Atributos de um monstro como a API devolve; null é o que a fonte não trouxe. */
export interface MonstroAlvo {
  idJogo: number;
  nome: string | null;
  origem: "DIVINE_PRIDE" | "LATAM_TOOLS" | "REFERENCIA";
  servidor: string | null;
  fonte: string | null;
  nivel: number | null;
  hp: number | null;
  def: number | null;
  mdef: number | null;
  vit: number | null;
  int: number | null;
  res: number | null;
  mres: number | null;
  raca: string | null;
  tamanho: Tamanho | null;
  elemento: Elemento | null;
  nivelElemento: number | null;
  chefe: boolean | null;
  danoRecebidoPct: number | null;
}

export interface ChefeAlvo {
  idMonstro: number;
  nome: string;
  observacao: string | null;
  fonte: string | null;
  monstro: MonstroAlvo | null;
}

export interface InstanciaAlvo {
  id: string;
  nome: string;
  nivelMinimo: number | null;
  chefes: ChefeAlvo[];
}

export interface AlvosSimulacao {
  divinePride: boolean;
  instancias: InstanciaAlvo[];
}
