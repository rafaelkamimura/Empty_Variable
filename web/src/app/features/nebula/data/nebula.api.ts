import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import type { FiltroFila, Receita, SolicitacaoNebula, VitrineNebula } from "./nebula.modelos";
import type { corpoComponentes, corpoLimite, corpoPreco } from "./receitas.modelos";

const API = "/api/nebula";

/** Chamadas HTTP da Nebula (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class NebulaApi {
  private readonly http = inject(HttpClient);

  /** As Nebulosas abertas para o membro, com o saldo dele. */
  vitrine(): Promise<VitrineNebula> {
    return firstValueFrom(this.http.get<VitrineNebula>(API));
  }
  solicitar(receitaId: string, trazPeca: boolean): Promise<unknown> {
    return firstValueFrom(this.http.post(`${API}/solicitacoes`, { receitaId, trazPeca }));
  }
  minhas(): Promise<SolicitacaoNebula[]> {
    return firstValueFrom(this.http.get<SolicitacaoNebula[]>(`${API}/solicitacoes`));
  }
  cancelar(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${API}/solicitacoes/${id}/cancelar`, {}));
  }

  // ---- fila do admin (US-19) ----

  fila(status: FiltroFila): Promise<SolicitacaoNebula[]> {
    return firstValueFrom(this.http.get<SolicitacaoNebula[]>(`${API}/fila`, { params: { status } }));
  }
  entregar(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${API}/solicitacoes/${id}/entregar`, {}));
  }
  rejeitar(id: string, motivo: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${API}/solicitacoes/${id}/rejeitar`, { motivo }));
  }

  // ---- cadastro de receitas (gestão, T-42) ----

  receitas(): Promise<Receita[]> {
    return firstValueFrom(this.http.get<Receita[]>("/api/receitas"));
  }
  itens(): Promise<ItemCatalogo[]> {
    return firstValueFrom(this.http.get<ItemCatalogo[]>("/api/itens"));
  }
  salvarComponentes(id: string, corpo: ReturnType<typeof corpoComponentes>): Promise<unknown> {
    return firstValueFrom(this.http.put(`/api/receitas/${id}/componentes`, corpo));
  }
  /** D32: cada mudança cria uma versão de preço. */
  definirPreco(id: string, corpo: ReturnType<typeof corpoPreco>): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/receitas/${id}/precos`, corpo));
  }
  alterarReceita(id: string, dados: { ativa: boolean } | ReturnType<typeof corpoLimite>): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/receitas/${id}`, dados));
  }
}
