import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { mensagemDeErro } from "../../../core/modelos";
import { IconeComponent } from "../../../shared/dominio/icone.component";
import { atrasada, esperaDe, type ResumoAdmin } from "../../../shared/dominio/painel";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { ResumoComponent } from "../../../shared/ui/resumo/resumo.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { AdminApi } from "../data/admin.api";

/** Início da Administração (paineis §4): entregas, ofertas e itens a conferir, com atalho para cada fila. */
@Component({
  selector: "app-admin-inicio-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    IconeComponent,
    PaginaComponent,
    ResumoComponent,
    RouterLink,
  ],
  template: `
    <ui-pagina titulo="Administração" subtitulo="Estoque, loja e entregas no jogo.">
      <a uiBotao variante="principal" routerLink="/admin/estoque">
        <app-icone nome="armazem" [tamanho]="18" /> Ir para o estoque
      </a>
      <ui-estado [valor]="estado()" formatoCarregando="cartoes" (tentarNovamente)="carregar()">
        <ng-template uiEstadoPronto [tipo]="estado()" let-r>
          <div class="grade" data-testid="admin-resumo">
            <a class="atalho" routerLink="/admin/compras">
              <ui-resumo
                rotulo="Compras a entregar"
                [valor]="'' + r.comprasAEntregar.quantidade"
                [meta]="espera(r.comprasAEntregar)"
                [tom]="atrasada(r.comprasAEntregar) ? 'alerta' : 'padrao'"
              />
            </a>
            <a class="atalho" routerLink="/admin/nebula">
              <ui-resumo
                rotulo="Nebulas a entregar"
                [valor]="'' + r.nebulasAEntregar.quantidade"
                [meta]="espera(r.nebulasAEntregar)"
                [tom]="atrasada(r.nebulasAEntregar) ? 'alerta' : 'padrao'"
              />
            </a>
            <a class="atalho" routerLink="/admin/ofertas">
              <ui-resumo
                rotulo="Ofertas a analisar"
                [valor]="'' + r.ofertasAAnalisar.quantidade"
                [meta]="espera(r.ofertasAAnalisar)"
                [tom]="atrasada(r.ofertasAAnalisar) ? 'alerta' : 'padrao'"
              />
            </a>
            <a class="atalho" routerLink="/admin/itens">
              <ui-resumo
                rotulo="Itens a conferir"
                [valor]="'' + r.itensSemConferencia"
                meta="Negociabilidade ou vínculo à conta ainda não verificados"
                [tom]="r.itensSemConferencia > 0 ? 'alerta' : 'padrao'"
              />
            </a>
          </div>
        </ng-template>
      </ui-estado>
    </ui-pagina>
  `,
  styles: `
    /* O ui-resumo já é um bloco com borda: o link só dá o realce e o foco (como no início da Gestão). */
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
  `,
})
export class InicioPage {
  private readonly api = inject(AdminApi);
  protected readonly estado = signal<Carregavel<ResumoAdmin>>(carregando());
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
