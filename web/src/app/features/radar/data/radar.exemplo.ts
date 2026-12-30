// Dados inventados do contrato (`packages/radar/exemplo`), os mesmos que a API e o CI usam. Só para
// os testes: nada aqui descreve o jogo.
import type { Guia, Indice, Manifesto, Pesquisa, Simulador } from "@betel/radar";
import aneis from "../../../../../../packages/radar/exemplo/guias/aneis-de-exemplo.json";
import arma from "../../../../../../packages/radar/exemplo/guias/arma-de-exemplo.json";
import indice from "../../../../../../packages/radar/exemplo/indice.json";
import manifesto from "../../../../../../packages/radar/exemplo/manifesto.json";
import pesquisas from "../../../../../../packages/radar/exemplo/pesquisas.json";
import simulador from "../../../../../../packages/radar/exemplo/simulador.json";

/** Cópia nova a cada chamada, para um teste poder mudar os dados sem afetar os outros. */
export const indiceDeExemplo = (): Indice => structuredClone(indice) as unknown as Indice;
export const guiasDeExemplo = (): Guia[] => structuredClone([aneis, arma]) as unknown as Guia[];
export const manifestoDeExemplo = (): Manifesto => structuredClone(manifesto) as unknown as Manifesto;
export const pesquisasDeExemplo = (): Pesquisa[] => structuredClone(pesquisas) as unknown as Pesquisa[];
export const simuladorDeExemplo = (): Simulador => structuredClone(simulador) as unknown as Simulador;
