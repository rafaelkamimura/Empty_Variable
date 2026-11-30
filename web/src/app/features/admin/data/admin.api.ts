import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { Papel } from "../../../core/usuario";
import type { ResumoAdmin } from "../../../shared/dominio/painel";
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
}
