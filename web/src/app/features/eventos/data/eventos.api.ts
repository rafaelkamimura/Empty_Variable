import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { EnvioEvento, Evento, ResumoEvento } from "./eventos.modelos";

/** Chamadas HTTP dos eventos (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class EventosApi {
  private readonly http = inject(HttpClient);

  /** Publicados; para o gestor, também os rascunhos. */
  eventos(): Promise<ResumoEvento[]> {
    return firstValueFrom(this.http.get<ResumoEvento[]>("/api/eventos"));
  }
  evento(slug: string): Promise<Evento> {
    return firstValueFrom(this.http.get<Evento>(`/api/eventos/${encodeURIComponent(slug)}`));
  }

  // Gestão (papel GESTOR)
  paraEditar(id: string): Promise<Evento> {
    return firstValueFrom(this.http.get<Evento>(`/api/gestao/eventos/${id}`));
  }
  criar(corpo: EnvioEvento): Promise<Evento> {
    return firstValueFrom(this.http.post<Evento>("/api/gestao/eventos", corpo));
  }
  salvar(id: string, corpo: EnvioEvento & { versao: string }): Promise<Evento> {
    return firstValueFrom(this.http.patch<Evento>(`/api/gestao/eventos/${id}`, corpo));
  }
  async excluir(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/gestao/eventos/${id}`));
  }
}
