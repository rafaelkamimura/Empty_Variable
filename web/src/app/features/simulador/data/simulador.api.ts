import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { SituacaoVinculo } from "../../../shared/dominio/vinculo";
import type { BuildAberta, BuildSalva, LinkImportado } from "./hub.modelos";
import type { corpoDaBuild, corpoDaSimulacao } from "./formulario-estimativa";
import type { RespostaBuild, RespostaSimulacao } from "./estimativa.modelos";
import type { AlvosSimulacao, MonstroAlvo } from "./simulador.modelos";

/** Chamadas HTTP do simulador (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class SimuladorApi {
  private readonly http = inject(HttpClient);

  /** Fichas do membro (o vínculo). */
  vinculo(): Promise<SituacaoVinculo> {
    return firstValueFrom(this.http.get<SituacaoVinculo>("/api/vinculo"));
  }
  alvos(): Promise<AlvosSimulacao> {
    return firstValueFrom(this.http.get<AlvosSimulacao>("/api/simulador/alvos"));
  }
  abrirBuild(personagemId: string): Promise<BuildAberta> {
    return firstValueFrom(this.http.get<BuildAberta>(`/api/simulador/personagens/${personagemId}/build`));
  }
  salvarBuild(personagemId: string, build: unknown): Promise<BuildSalva> {
    return firstValueFrom(
      this.http.post<BuildSalva>(`/api/simulador/personagens/${personagemId}/build`, { build }),
    );
  }
  importarLink(link: string): Promise<LinkImportado> {
    return firstValueFrom(this.http.post<LinkImportado>("/api/simulador/link", { link }));
  }
  /** `origem.json`, gerado junto com a interface: diz se ela foi montada com um servidor de imagens. */
  origem(url: string): Promise<{ imagens: string | null }> {
    return firstValueFrom(this.http.get<{ imagens: string | null }>(url));
  }

  // Estimativa (D57, D58, D59)
  /** D58: monstros guardados com o nome (os do simulador da latam-tools e os já buscados). */
  monstros(busca: string): Promise<MonstroAlvo[]> {
    return firstValueFrom(this.http.get<MonstroAlvo[]>("/api/simulador/monstros", { params: { busca } }));
  }
  monstro(idJogo: number): Promise<MonstroAlvo> {
    return firstValueFrom(this.http.get<MonstroAlvo>(`/api/simulador/monstros/${idJogo}`));
  }
  cadastrarChefe(instanciaId: string, corpo: { idMonstro: number; nome?: string }): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/simulador/instancias/${instanciaId}/chefes`, corpo));
  }
  removerChefe(instanciaId: string, idMonstro: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/simulador/instancias/${instanciaId}/chefes/${idMonstro}`));
  }
  simular(corpo: ReturnType<typeof corpoDaSimulacao>): Promise<RespostaSimulacao> {
    return firstValueFrom(this.http.post<RespostaSimulacao>("/api/simulador/simular", corpo));
  }
  simularBuild(corpo: ReturnType<typeof corpoDaBuild>): Promise<RespostaBuild> {
    return firstValueFrom(this.http.post<RespostaBuild>("/api/simulador/simular-build", corpo));
  }
}
