import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { SituacaoVinculo } from "../../../core/modelos";
import type { BuildAberta, BuildSalva, LinkImportado } from "./hub.modelos";
import type { AlvosSimulacao } from "./simulador.modelos";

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
}
