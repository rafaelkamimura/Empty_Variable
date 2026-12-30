// Dados inventados do contrato (`packages/radar/exemplo`), os mesmos que a API e o CI usam. Só para
// os testes: nada aqui descreve o jogo.
import type { Indice, Manifesto } from "@betel/radar";
import indice from "../../../../../../packages/radar/exemplo/indice.json";
import manifesto from "../../../../../../packages/radar/exemplo/manifesto.json";

/** Cópia nova a cada chamada, para um teste poder mudar os dados sem afetar os outros. */
export const indiceDeExemplo = (): Indice => structuredClone(indice) as unknown as Indice;
export const manifestoDeExemplo = (): Manifesto => structuredClone(manifesto) as unknown as Manifesto;
