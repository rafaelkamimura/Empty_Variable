import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Acao } from "../../../core/acao";
import { mensagemDeErro } from "../../../core/erro";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { ModeloGrupoComponent } from "../componentes/modelo-grupo.component";
import { GruposApi } from "../data/grupos.api";
import { corpoDoModelo, type ModeloGrupo, origemDoEndereco } from "../data/modelo-grupo.modelos";

/**
 * Grupo novo a partir de um grupo (`?grupo=<id>`) ou de uma run (`?run=<id>`) que já aconteceu,
 * qualquer que tenha sido o desfecho. Criado o grupo, abre a escala dele na gestão dos grupos.
 */
@Component({
  selector: "app-repetir-grupo-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    AvisoComponent,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    ModeloGrupoComponent,
  ],
  template: `
    <ui-pagina
      titulo="Repetir grupo"
      subtitulo="Crie um grupo novo com as vagas e os personagens de um grupo ou de uma run que já aconteceu."
    >
      <a slot="acao" uiBotao variante="fantasma" routerLink="/gestao/grupos">Voltar aos grupos</a>
      @if (origem() === null) {
        <ui-aviso tom="alerta" titulo="Falta escolher de onde partir">
          Abra um grupo na lista e use "Repetir grupo", ou abra uma run e use "Montar grupo com esta party".
        </ui-aviso>
      } @else {
        <ui-estado [valor]="carga()" (tentarNovamente)="carregar()">
          <ng-template uiEstadoPronto [tipo]="carga()" let-m>
            <app-modelo-grupo
              [modelo]="m"
              [salvando]="salvando()"
              [erroEnvio]="erroCriacao()"
              (criar)="criar(m, $event)"
            />
          </ng-template>
        </ui-estado>
      }
    </ui-pagina>
  `,
})
export class RepetirGrupoPage {
  private readonly api = inject(GruposApi);
  private readonly acao = inject(Acao);
  private readonly router = inject(Router);

  /** Grupo de origem (query param ?grupo=). */
  readonly grupo = input<string | undefined>();
  /** Run de origem (query param ?run=). */
  readonly run = input<string | undefined>();

  protected readonly origem = computed(() => origemDoEndereco(this.grupo(), this.run()));
  protected readonly carga = signal<Carregavel<ModeloGrupo>>(carregando());
  protected readonly salvando = signal(false);
  protected readonly erroCriacao = signal<string | null>(null);
  private versao = 0;

  constructor() {
    effect(() => {
      this.origem();
      void this.carregar();
    });
  }

  async carregar(): Promise<void> {
    const origem = this.origem();
    const minha = ++this.versao;
    this.carga.set(carregando());
    this.erroCriacao.set(null);
    if (origem === null) return;
    try {
      const modelo = await this.api.modelo(origem);
      if (minha === this.versao) this.carga.set(pronto(modelo));
    } catch (e) {
      if (minha === this.versao) this.carga.set(comErro(mensagemDeErro(e)));
    }
  }

  protected async criar(m: ModeloGrupo, agendadoEm: string): Promise<void> {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erroCriacao.set(null);
    try {
      const salvo = await this.api.criar(corpoDoModelo(m, agendadoEm));
      this.acao.avisar("Grupo criado. Confira a escala.");
      await this.router.navigate(["/gestao/grupos"], { queryParams: { grupo: salvo.id } });
    } catch (e) {
      this.erroCriacao.set(mensagemDeErro(e));
    } finally {
      this.salvando.set(false);
    }
  }
}
