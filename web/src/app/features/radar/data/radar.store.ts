import { computed, inject, Injectable, signal } from "@angular/core";
import { mensagemDeErro } from "../../../core/erro";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { montarRadar, type Radar } from "./conteudos";
import { RadarApi } from "./radar.api";

/**
 * O índice do Radar, comum a todas as abas (diretrizes §4.5): é pedido na primeira que abrir e fica
 * guardado enquanto a pessoa navega entre elas.
 */
@Injectable({ providedIn: "root" })
export class RadarStore {
  private readonly api = inject(RadarApi);
  private readonly _radar = signal<Carregavel<Radar>>(carregando());
  private pedindo = false;

  readonly radar = this._radar.asReadonly();
  /** De quando são os dados e quantos são; null enquanto não chegam. */
  readonly resumo = computed(() => {
    const r = this._radar();
    return r.estado === "pronto" ? r.dados.resumo : null;
  });

  /** Carrega o índice. Se já está guardado ou a caminho, não pede de novo, a menos que `forcar`. */
  async carregar(forcar = false): Promise<void> {
    if (this.pedindo || (!forcar && this._radar().estado === "pronto")) return;
    this.pedindo = true;
    this._radar.set(carregando());
    try {
      const [indice, resumo] = await Promise.all([this.api.indice(), this.api.resumo()]);
      this._radar.set(pronto(montarRadar(indice, resumo)));
    } catch (erro) {
      this._radar.set(comErro(mensagemDeErro(erro)));
    } finally {
      this.pedindo = false;
    }
  }
}
