import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { Classe } from "../../../shared/dominio/cadastros";
import type { Instancia, ReferenciaInstancia, VersaoHistorico } from "../../../shared/dominio/instancias";
import type { ResumoGestao } from "../../../shared/dominio/painel";
import type { corpoNovaInstancia } from "./instancia.modelos";
import type { corpoVersao } from "./versao-instancia";

/** Chamadas HTTP da gestão (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class GestaoApi {
  private readonly http = inject(HttpClient);

  resumo(): Promise<ResumoGestao> {
    return firstValueFrom(this.http.get<ResumoGestao>("/api/painel/gestao"));
  }

  // Instâncias (D43 a D46)
  instancias(): Promise<Instancia[]> {
    return firstValueFrom(this.http.get<Instancia[]>("/api/instancias"));
  }
  /** Lista de instâncias da browiki, para pré-preencher o cadastro (D43). */
  referencia(): Promise<ReferenciaInstancia[]> {
    return firstValueFrom(this.http.get<ReferenciaInstancia[]>("/api/instancias/referencia"));
  }
  criarInstancia(corpo: ReturnType<typeof corpoNovaInstancia>): Promise<Instancia> {
    return firstValueFrom(this.http.post<Instancia>("/api/instancias", corpo));
  }
  instancia(id: string): Promise<Instancia> {
    return firstValueFrom(this.http.get<Instancia>(`/api/instancias/${id}`));
  }
  versoes(id: string): Promise<VersaoHistorico[]> {
    return firstValueFrom(this.http.get<VersaoHistorico[]>(`/api/instancias/${id}/versoes`));
  }
  /** Classes com as funções que valem na instância. */
  classes(instanciaId: string): Promise<Classe[]> {
    return firstValueFrom(this.http.get<Classe[]>("/api/classes", { params: { instanciaId } }));
  }
  criarVersao(id: string, corpo: ReturnType<typeof corpoVersao>): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/instancias/${id}/versoes`, corpo));
  }
  alterarInstancia(id: string, dados: { ativa: boolean }): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/instancias/${id}`, dados));
  }
}
