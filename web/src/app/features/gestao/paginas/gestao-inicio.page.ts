import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { mensagemDeErro } from "../../../core/modelos";
import { IconeComponent } from "../../../shared/dominio/icone.component";
import { atrasada, esperaDe, type ResumoGestao } from "../../../shared/dominio/painel";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { ResumoComponent } from "../../../shared/ui/resumo/resumo.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { GestaoApi } from "../data/gestao.api";

/** Início da Gestão (paineis §4): o que pede atenção do gestor, com atalho para cada fila. */
@Component({
  selector: "app-gestao-inicio-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CartaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    IconeComponent,
    PaginaComponent,
    PontosPipe,
    ResumoComponent,
    RouterLink,
    VazioComponent,
  ],
  template: `
    <ui-pagina titulo="Gestão" subtitulo="Pontos, runs, jogadores e o que cada Nebula precisa.">
      <a uiBotao variante="principal" routerLink="/gestao/runs/nova">
        <app-icone nome="espadas" [tamanho]="18" /> Registrar run
      </a>
      <ui-estado [valor]="estado()" formatoCarregando="cartoes" (tentarNovamente)="carregar()">
        <ng-template uiEstadoPronto [tipo]="estado()" let-r>
          <div class="conteudo">
            <div class="grade" data-testid="gestao-resumo">
              <a class="atalho" routerLink="/gestao/jogadores">
                <ui-resumo
                  rotulo="Vínculos a aprovar"
                  [valor]="'' + r.vinculosPendentes.quantidade"
                  [meta]="espera(r.vinculosPendentes)"
                  [tom]="atrasada(r.vinculosPendentes) ? 'alerta' : 'padrao'"
                />
              </a>
              <a class="atalho" routerLink="/gestao/receitas">
                <ui-resumo
                  rotulo="Receitas a validar"
                  [valor]="'' + r.receitasAValidar"
                  meta="Conferir no jogo, precificar e ativar"
                  [tom]="r.receitasAValidar > 0 ? 'alerta' : 'padrao'"
                />
              </a>
              <a class="atalho" routerLink="/gestao/runs">
                <ui-resumo
                  rotulo="Runs nos últimos 7 dias"
                  [valor]="'' + r.runsNaSemana"
                  meta="Ver todas as runs"
                />
              </a>
            </div>
            <ui-cartao>
              <h2 slot="cabecalho">Maiores saldos</h2>
              @if (r.maioresSaldos.length === 0) {
                <ui-vazio mensagem="Ninguém tem pontos ainda." />
              } @else {
                <ol data-testid="gestao-maiores-saldos">
                  @for (s of r.maioresSaldos; track s.jogadorId) {
                    <li>
                      <span>{{ s.apelido }}</span><strong>{{ s.saldo | pontos }}</strong>
                    </li>
                  }
                </ol>
              }
              @if (r.maioresSaldos.length) {
                <a slot="rodape" routerLink="/gestao/saldos">Ver todos os saldos</a>
              }
            </ui-cartao>
          </div>
        </ng-template>
      </ui-estado>
    </ui-pagina>
  `,
  styles: `
    .conteudo {
      display: grid;
      gap: var(--esp-5);
    }
    /* O ui-resumo já é um bloco com borda: o link só dá o realce e o foco. */
    .atalho {
      display: grid;
      border-radius: var(--raio-g);
      color: inherit;
      text-decoration: none;
      transition: transform var(--duracao) ease;
    }
    .atalho:hover {
      transform: translateY(-2px);
    }
    .atalho:focus-visible {
      outline: 2px solid var(--foco);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .atalho {
        transition: none;
      }
      .atalho:hover {
        transform: none;
      }
    }
    .grade {
      display: grid;
      gap: var(--esp-4);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
    }
    h2 {
      margin: 0;
      font-size: var(--fs-l);
    }
    ol {
      display: grid;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      justify-content: space-between;
      gap: var(--esp-3);
      padding-block: var(--esp-2);
      border-bottom: 1px solid var(--borda);
    }
    li strong {
      color: var(--acento);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class GestaoInicioPage {
  private readonly api = inject(GestaoApi);
  protected readonly estado = signal<Carregavel<ResumoGestao>>(carregando());
  protected readonly espera = esperaDe;
  protected readonly atrasada = atrasada;

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.resumo()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }
}
