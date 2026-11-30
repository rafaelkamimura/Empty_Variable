import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { Jogador, Solicitacao } from "../../../shared/dominio/vinculo";
import type { Classe, ParametrosApi, VersaoParametros } from "../../../shared/dominio/cadastros";
import type { Extrato } from "../../../shared/dominio/extrato";
import type { Instancia, ReferenciaInstancia, VersaoHistorico } from "../../../shared/dominio/instancias";
import type { ResumoGestao } from "../../../shared/dominio/painel";
import type { corpoNovaClasse, corpoNovoJogador, SaldoJogador } from "./cadastros.modelos";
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
  /** Classes; com a instância, cada uma traz as funções que valem nela. */
  classes(instanciaId?: string): Promise<Classe[]> {
    const params: Record<string, string> = instanciaId === undefined ? {} : { instanciaId };
    return firstValueFrom(this.http.get<Classe[]>("/api/classes", { params }));
  }
  criarVersao(id: string, corpo: ReturnType<typeof corpoVersao>): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/instancias/${id}/versoes`, corpo));
  }
  alterarInstancia(id: string, dados: { ativa: boolean }): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/instancias/${id}`, dados));
  }

  // Classes (US-01)
  criarClasse(corpo: ReturnType<typeof corpoNovaClasse>): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/classes", corpo));
  }
  alterarClasse(id: string, dados: { apelidoGrupo?: string | null; ativa?: boolean }): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/classes/${id}`, dados));
  }

  // Jogadores e vínculos (D12)
  jogadores(): Promise<Jogador[]> {
    return firstValueFrom(this.http.get<Jogador[]>("/api/jogadores"));
  }
  solicitacoesPendentes(): Promise<Solicitacao[]> {
    return firstValueFrom(
      this.http.get<Solicitacao[]>("/api/vinculo/solicitacoes", { params: { status: "PENDENTE" } }),
    );
  }
  aprovar(solicitacaoId: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/vinculo/solicitacoes/${solicitacaoId}/aprovar`, {}));
  }
  rejeitar(solicitacaoId: string, motivo: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/vinculo/solicitacoes/${solicitacaoId}/rejeitar`, { motivo }));
  }
  criarJogador(corpo: ReturnType<typeof corpoNovoJogador>): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/jogadores", corpo));
  }
  adicionarPersonagem(jogadorId: string, nome: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/jogadores/${jogadorId}/personagens`, { nome }));
  }
  alterarPersonagem(id: string, dados: { ativo: boolean }): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/personagens/${id}`, dados));
  }

  // Saldos (D14)
  saldos(): Promise<SaldoJogador[]> {
    return firstValueFrom(this.http.get<SaldoJogador[]>("/api/saldos"));
  }
  extrato(jogadorId: string): Promise<Extrato> {
    return firstValueFrom(this.http.get<Extrato>(`/api/extrato/${jogadorId}`));
  }

  // Parâmetros de pontuação (US-02): a primeira é a vigente
  parametros(): Promise<VersaoParametros[]> {
    return firstValueFrom(this.http.get<VersaoParametros[]>("/api/config-pontuacao"));
  }
  criarParametros(corpo: ParametrosApi): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/config-pontuacao", corpo));
  }
}
