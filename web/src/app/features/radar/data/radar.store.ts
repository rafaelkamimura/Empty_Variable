import { computed, inject, Injectable } from "@angular/core";
import { type Carregavel, pronto } from "../../../shared/utils/carregavel";
import { montarPesquisas, montarRadar, type PesquisaDoRadar } from "./conteudos";
import { RadarApi } from "./radar.api";
import { recurso } from "./recurso";

/**
 * Os dados do Radar, comuns a todas as abas (diretrizes §4.5): cada parte é pedida pela primeira
 * tela que precisar e fica guardada enquanto a pessoa navega.
 */
@Injectable({ providedIn: "root" })
export class RadarStore {
  private readonly api = inject(RadarApi);

  private readonly indice = recurso(async () => {
    const [indice, resumo] = await Promise.all([this.api.indice(), this.api.resumo()]);
    return montarRadar(indice, resumo);
  });
  private readonly perguntas = recurso(() => this.api.pesquisas());

  readonly radar = this.indice.valor;
  /** De quando são os dados e quantos são; null enquanto não chegam. */
  readonly resumo = computed(() => {
    const r = this.radar();
    return r.estado === "pronto" ? r.dados.resumo : null;
  });
  /** As pesquisas, já com os conteúdos que citam: depende também do índice. */
  readonly pesquisas = computed((): Carregavel<PesquisaDoRadar[]> => {
    const r = this.radar();
    const p = this.perguntas.valor();
    if (r.estado !== "pronto") return r;
    return p.estado === "pronto" ? pronto(montarPesquisas(p.dados, r.dados)) : p;
  });

  carregar(forcar = false): Promise<void> {
    return this.indice.carregar(forcar);
  }

  /** Carrega as pesquisas e, se ainda não veio, o índice. Ao tentar de novo, só pede o que faltou. */
  async carregarPesquisas(): Promise<void> {
    await Promise.all([this.indice.carregar(), this.perguntas.carregar()]);
  }
}
