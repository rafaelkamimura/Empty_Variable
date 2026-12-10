import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/erro";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioAnuncioComponent } from "../componentes/formulario-anuncio.component";
import { ListaAnunciosComponent } from "../componentes/lista-anuncios.component";
import { AdminApi } from "../data/admin.api";
import { type Anuncio, corpoAnuncio, efeitoDoAnuncio, type RascunhoAnuncio } from "../data/anuncios.modelos";

/** O admin escreve um anúncio e o bot o publica no canal de anúncios do Discord. */
@Component({
  selector: "app-anuncios-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioAnuncioComponent,
    ListaAnunciosComponent,
    PaginaComponent,
    PainelLateralComponent,
  ],
  template: `
    <ui-pagina titulo="Anúncios" subtitulo="Avisos publicados pelo bot no canal de anúncios do Discord.">
      <button uiBotao variante="principal" type="button" (click)="painel.set(true)">Novo anúncio</button>
      <ui-como-funciona>
        <p>
          O anúncio entra numa fila e o bot o publica em até um minuto. Esta lista mostra os 20 mais recentes
          e se cada um foi publicado; os confirmados saem dela depois de 30 dias. Um anúncio publicado só pode
          ser editado ou apagado no próprio Discord.
        </p>
      </ui-como-funciona>
      <ui-estado
        [valor]="estado()"
        formatoCarregando="cartoes"
        mensagemVazio="Nenhum anúncio enviado ainda."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-anuncios>
          <app-lista-anuncios [anuncios]="anuncios" />
        </ng-template>
      </ui-estado>
      <ui-painel-lateral titulo="Novo anúncio" [aberto]="painel()" (fechar)="painel.set(false)">
        @if (painel()) {
          <app-formulario-anuncio [enviando]="enviando()" (enviar)="publicar($event)" />
        }
      </ui-painel-lateral>
    </ui-pagina>
  `,
})
export class AnunciosPage {
  private readonly api = inject(AdminApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly estado = signal<Carregavel<Anuncio[]>>(carregando());
  protected readonly painel = signal(false);
  protected readonly enviando = signal(false);

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.anuncios()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** Publicar não tem volta por aqui: pede confirmação dizendo quem será notificado. */
  protected async publicar(rascunho: RascunhoAnuncio): Promise<void> {
    const corpo = corpoAnuncio(rascunho);
    const confirmou = await this.confirmacao.perguntar({
      titulo: `Publicar "${corpo.titulo}" no Discord?`,
      descricao: efeitoDoAnuncio(corpo),
      confirmar: "Publicar anúncio",
    });
    if (!confirmou) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(
      () => this.api.publicarAnuncio(corpo),
      "Anúncio enviado ao bot. Ele aparece no Discord em até um minuto.",
    );
    this.enviando.set(false);
    if (ok) this.painel.set(false);
    await this.carregar();
  }
}
