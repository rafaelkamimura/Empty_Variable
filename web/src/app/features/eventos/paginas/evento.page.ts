import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { mensagemDeErro } from "../../../core/erro";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { ConteudoEventoComponent } from "../componentes/conteudo-evento.component";
import { EventosApi } from "../data/eventos.api";
import type { Evento } from "../data/eventos.modelos";

/** Página de um evento (/eventos/:slug): o que o gestor montou, no formato da landing. */
@Component({
  selector: "app-evento-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    AvisoComponent,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    ConteudoEventoComponent,
  ],
  template: `
    <ui-pagina [titulo]="titulo()" [subtitulo]="resumo()">
      <a uiBotao slot="acao" variante="fantasma" routerLink="/eventos">Todos os eventos</a>
      @if (idParaEditar(); as id) {
        <a uiBotao slot="acao" [routerLink]="['/gestao/eventos', id]" data-testid="evento-editar">
          Editar evento
        </a>
      }
      <ui-estado [valor]="evento()" [estaVazio]="nunca" (tentarNovamente)="carregar(slug())">
        <ng-template uiEstadoPronto [tipo]="evento()" let-e>
          @if (!e.publicadoEm) {
            <ui-aviso tom="alerta" titulo="Rascunho">
              Só a gestão vê esta página. Publique no editor para liberar aos membros.
            </ui-aviso>
          }
          <app-conteudo-evento [conteudo]="e" data-testid="evento-conteudo" />
        </ng-template>
      </ui-estado>
    </ui-pagina>
  `,
})
export class EventoPage {
  private readonly api = inject(EventosApi);
  private readonly auth = inject(AuthService);
  private readonly tituloDaAba = inject(Title);

  /** Parâmetro da rota. */
  readonly slug = input.required<string>();
  protected readonly evento = signal<Carregavel<Evento>>(carregando());
  protected readonly nunca = (): boolean => false;

  private readonly pronto = computed(() => {
    const e = this.evento();
    return e.estado === "pronto" ? e.dados : null;
  });
  protected readonly titulo = computed(() => this.pronto()?.titulo ?? "Evento");
  protected readonly resumo = computed(() => this.pronto()?.resumo || undefined);
  protected readonly idParaEditar = computed(() => (this.auth.ehGestor() ? this.pronto()?.id : undefined));
  private versao = 0;

  constructor() {
    effect(() => void this.carregar(this.slug()));
  }

  async carregar(slug: string): Promise<void> {
    const minha = ++this.versao;
    this.evento.set(carregando());
    try {
      const evento = await this.api.evento(slug);
      if (minha !== this.versao) return;
      this.evento.set(pronto(evento));
      this.tituloDaAba.setTitle(`${evento.titulo} · Empty Variable`);
    } catch (e) {
      if (minha === this.versao) this.evento.set(comErro(mensagemDeErro(e)));
    }
  }
}
