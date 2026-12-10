import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { Papel } from "../../../core/usuario";
import type { ResumoAdmin } from "../../../shared/dominio/painel";
import type { Anuncio, RascunhoAnuncio } from "./anuncios.modelos";
import type { UsuarioSistema } from "./usuarios.modelos";

/** Chamadas HTTP da Administração (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class AdminApi {
  private readonly http = inject(HttpClient);

  resumo(): Promise<ResumoAdmin> {
    return firstValueFrom(this.http.get<ResumoAdmin>("/api/painel/admin"));
  }
  usuarios(): Promise<UsuarioSistema[]> {
    return firstValueFrom(this.http.get<UsuarioSistema[]>("/api/usuarios"));
  }
  /** D38: cada troca de papel fica na auditoria. */
  alterarPapel(id: string, papel: Papel): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/usuarios/${id}`, { papel }));
  }
  /** Os anúncios mais recentes, com o desfecho que o bot confirmou. */
  anuncios(): Promise<Anuncio[]> {
    return firstValueFrom(this.http.get<Anuncio[]>("/api/admin/anuncios"));
  }
  /** Põe o anúncio na fila do bot, que o publica no canal de anúncios do Discord. */
  publicarAnuncio(corpo: RascunhoAnuncio): Promise<{ id: string }> {
    return firstValueFrom(this.http.post<{ id: string }>("/api/admin/anuncios", corpo));
  }
}
