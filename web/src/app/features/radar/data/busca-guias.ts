import { DestroyRef, inject, Injectable, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import type { ResultadoDaBusca } from "@betel/radar";
import { mensagemDeErro } from "../../../core/erro";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { RadarApi } from "./radar.api";

/** Com menos letras que isso, a API não procura no texto dos guias. */
export const MINIMO_DA_BUSCA = 2;
const ESPERA_AO_DIGITAR = 300;

/** A busca no texto dos guias. Cada tela que busca tem a sua (`providers` do componente). */
@Injectable()
export class BuscaNosGuias {
  private readonly api = inject(RadarApi);
  /** Só a resposta da última busca vale: uma mais lenta não pode cobrir a nova. */
  private ultima = 0;

  readonly resultado = signal<Carregavel<ResultadoDaBusca>>(carregando());

  async buscar(termo: string): Promise<void> {
    const vez = ++this.ultima;
    this.resultado.set(carregando());
    try {
      const achados = await this.api.buscar(termo);
      if (vez === this.ultima) this.resultado.set(pronto(achados));
    } catch (erro) {
      if (vez === this.ultima) this.resultado.set(comErro(mensagemDeErro(erro)));
    }
  }
}

/**
 * Guarda no endereço (`?q=`) o que a pessoa digita, com uma pausa entre as teclas. Chame no
 * construtor ou num campo da página e ligue a função devolvida ao `(input)` do campo.
 */
export function buscaNoEndereco(): (evento: Event) => void {
  const router = inject(Router);
  const rota = inject(ActivatedRoute);
  let espera: ReturnType<typeof setTimeout> | undefined;
  inject(DestroyRef).onDestroy(() => clearTimeout(espera));
  return (evento) => {
    const q = (evento.target as HTMLInputElement).value;
    clearTimeout(espera);
    espera = setTimeout(() => {
      void router.navigate([], {
        relativeTo: rota,
        queryParams: { q: q || null },
        queryParamsHandling: "merge",
        replaceUrl: true,
      });
    }, ESPERA_AO_DIGITAR);
  };
}
