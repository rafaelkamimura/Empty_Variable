import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import type { Guia, Indice, Pesquisa, ResultadoDaBusca, ResumoDoRadar, Simulador } from "@betel/radar";
import { firstValueFrom } from "rxjs";

/**
 * Chamadas HTTP do Radar (D65, diretrizes §4.5). Devolve o que a API mandou, sem transformar. Os
 * dados já foram conferidos contra o contrato (`@betel/radar`) quando a API subiu.
 */
@Injectable({ providedIn: "root" })
export class RadarApi {
  private readonly http = inject(HttpClient);

  /** De quando são os dados e quantos são. */
  resumo(): Promise<ResumoDoRadar> {
    return firstValueFrom(this.http.get<ResumoDoRadar>("/api/radar/manifesto"));
  }

  /** Servidores, conteúdos, roadmap, mudanças, divergências e as listas de guias e de sistemas. */
  indice(): Promise<Indice> {
    return firstValueFrom(this.http.get<Indice>("/api/radar/indice"));
  }

  /** As perguntas investigadas, com resposta, confiança, verificação e fontes. */
  pesquisas(): Promise<Pesquisa[]> {
    return firstValueFrom(this.http.get<Pesquisa[]>("/api/radar/pesquisas"));
  }

  /** Um guia inteiro, em blocos. */
  guia(id: string): Promise<Guia> {
    return firstValueFrom(this.http.get<Guia>(`/api/radar/guias/${encodeURIComponent(id)}`));
  }

  /** Seções dos guias com todas as palavras da busca (de 2 a 100 letras). */
  buscar(q: string): Promise<ResultadoDaBusca> {
    return firstValueFrom(this.http.get<ResultadoDaBusca>("/api/radar/busca", { params: { q } }));
  }

  /** Sistemas de encantamento, receitas, origens e efeitos. */
  simulador(): Promise<Simulador> {
    return firstValueFrom(this.http.get<Simulador>("/api/radar/simulador"));
  }
}
