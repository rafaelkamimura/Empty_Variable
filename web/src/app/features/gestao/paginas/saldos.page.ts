import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { mensagemDeErro } from "../../../core/modelos";
import type { Extrato } from "../../../shared/dominio/extrato";
import { ExtratoComponent } from "../../../shared/dominio/extrato.component";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import type { SaldoJogador } from "../data/cadastros.modelos";
import { GestaoApi } from "../data/gestao.api";

/** Saldos (D14): os pontos de cada jogador, do maior para o menor, e o histórico de cada um. */
@Component({
  selector: "app-saldos-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    ExtratoComponent,
    PaginaComponent,
    PainelLateralComponent,
    PontosPipe,
    TabelaDirective,
  ],
  template: `
    <ui-pagina titulo="Saldos" subtitulo="Pontos de cada jogador, do maior para o menor.">
      <ui-estado
        [valor]="estado()"
        formatoCarregando="tabela"
        mensagemVazio="Nenhum jogador cadastrado ainda."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-saldos>
          <table uiTabela padrao data-testid="gestao-saldos">
            <thead>
              <tr>
                <th scope="col">Jogador</th>
                <th scope="col" class="numero">Saldo</th>
                <th scope="col"><span class="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              @for (s of saldos; track s.jogadorId) {
                <tr>
                  <td>{{ s.apelido }}</td>
                  <td class="numero">{{ s.saldo | pontos }}</td>
                  <td>
                    <button
                      uiBotao
                      tamanho="p"
                      type="button"
                      [attr.aria-label]="'Histórico de ' + s.apelido"
                      (click)="abrir(s)"
                    >
                      Histórico
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </ng-template>
      </ui-estado>
      <ui-painel-lateral
        [titulo]="'Histórico de ' + (aberto()?.apelido ?? '')"
        [aberto]="aberto() !== null"
        (fechar)="aberto.set(null)"
      >
        <ui-estado [valor]="extrato()" formatoCarregando="tabela" (tentarNovamente)="recarregarExtrato()">
          <ng-template uiEstadoPronto [tipo]="extrato()" let-x>
            <app-extrato [extrato]="x" />
          </ng-template>
        </ui-estado>
      </ui-painel-lateral>
    </ui-pagina>
  `,
})
export class SaldosPage {
  private readonly api = inject(GestaoApi);
  protected readonly estado = signal<Carregavel<SaldoJogador[]>>(carregando());
  protected readonly aberto = signal<SaldoJogador | null>(null);
  protected readonly extrato = signal<Carregavel<Extrato>>(carregando());
  /** Só a resposta do último jogador aberto vale. */
  private versao = 0;

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.saldos()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected abrir(s: SaldoJogador): void {
    this.aberto.set(s);
    void this.recarregarExtrato();
  }

  protected async recarregarExtrato(): Promise<void> {
    const s = this.aberto();
    if (s === null) return;
    const versao = ++this.versao;
    this.extrato.set(carregando());
    try {
      const x = await this.api.extrato(s.jogadorId);
      if (versao === this.versao) this.extrato.set(pronto(x));
    } catch (erro) {
      if (versao === this.versao) this.extrato.set(comErro(mensagemDeErro(erro)));
    }
  }
}
