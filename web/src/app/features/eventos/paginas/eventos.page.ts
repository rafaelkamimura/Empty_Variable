import { ChangeDetectionStrategy, Component, inject, type OnInit, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { mensagemDeErro } from "../../../core/erro";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { CartaoEventoComponent } from "../componentes/cartao-evento.component";
import { EventosApi } from "../data/eventos.api";
import type { ResumoEvento } from "../data/eventos.modelos";

/** Aba Eventos: os publicados para todos; a gestão também vê os rascunhos e cria eventos novos. */
@Component({
  selector: "app-eventos-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    CartaoEventoComponent,
  ],
  template: `
    <ui-pagina titulo="Eventos" subtitulo="Campeonatos e eventos do clã, com o regulamento de cada um.">
      @if (auth.ehGestor()) {
        <a uiBotao variante="principal" routerLink="/gestao/eventos/novo" data-testid="eventos-novo">
          Novo evento
        </a>
      }
      <ui-estado
        [valor]="eventos()"
        formatoCarregando="cartoes"
        mensagemVazio="Nenhum evento publicado ainda."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="eventos()" let-lista>
          <div class="grade" data-testid="eventos-lista">
            @for (e of lista; track e.id) {
              <app-cartao-evento [evento]="e" />
            }
          </div>
        </ng-template>
      </ui-estado>
    </ui-pagina>
  `,
  styles: `
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
      gap: var(--esp-3);
    }
  `,
})
export class EventosPage implements OnInit {
  private readonly api = inject(EventosApi);
  protected readonly auth = inject(AuthService);
  protected readonly eventos = signal<Carregavel<ResumoEvento[]>>(carregando());

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.eventos.set(carregando());
    try {
      this.eventos.set(pronto(await this.api.eventos()));
    } catch (e) {
      this.eventos.set(comErro(mensagemDeErro(e)));
    }
  }
}
