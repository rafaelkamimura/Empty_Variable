import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { Router } from "@angular/router";
import type { ResultadoDaBusca } from "@betel/radar";
import { mensagemDeErro } from "../../../core/erro";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { AchadosGuiasComponent } from "../componentes/achados-guias.component";
import { IndiceGuiasComponent } from "../componentes/indice-guias.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { agruparGuias } from "../data/guias";
import { RadarApi } from "../data/radar.api";
import { RadarStore } from "../data/radar.store";

const MINIMO_DA_BUSCA = 2;
const ESPERA_AO_DIGITAR = 300;

/**
 * Índice dos guias e a busca no texto deles. A busca fica no endereço (`?q=`), para dar para voltar
 * do guia aberto e para compartilhar.
 */
@Component({
  selector: "app-guias-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AchadosGuiasComponent,
    CampoComponent,
    CampoControleDirective,
    EstadoComponent,
    EstadoProntoDirective,
    IndiceGuiasComponent,
    MolduraRadarComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Guias"
      subtitulo="Requisitos, passo a passo, itens, encantamentos e custos de cada conteúdo."
      [resumo]="store.resumo()"
    >
      <ui-estado
        [valor]="store.radar()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="6"
        (tentarNovamente)="store.carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="store.radar()" let-radar>
          <div class="conteudo">
            <ui-campo class="busca" rotulo="Buscar nos guias" dica="Item, monstro, NPC, habilidade…">
              <input
                uiCampo
                type="search"
                autocomplete="off"
                spellcheck="false"
                maxlength="100"
                [value]="q() ?? ''"
                (input)="digitar($event)"
                data-testid="guias-busca"
              />
            </ui-campo>
            @if (buscando()) {
              <ui-estado
                [valor]="resultado()"
                [quantidadeCarregando]="6"
                textoCarregando="Buscando nos guias"
                (tentarNovamente)="buscar(termo())"
              >
                <ng-template uiEstadoPronto [tipo]="resultado()" let-achados>
                  <app-achados-guias [resultado]="achados" [busca]="termo()" [guias]="radar.guias" />
                </ng-template>
              </ui-estado>
            } @else {
              <app-indice-guias [grupos]="grupos()" />
            }
          </div>
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
  styles: `
    .conteudo {
      display: grid;
      gap: var(--esp-4);
    }
    .busca {
      max-width: 480px;
    }
  `,
})
export class GuiasPage {
  /** A busca, do endereço. */
  readonly q = input<string>();

  protected readonly store = inject(RadarStore);
  private readonly api = inject(RadarApi);
  private readonly router = inject(Router);

  protected readonly termo = computed(() => (this.q() ?? "").trim());
  protected readonly buscando = computed(() => this.termo().length >= MINIMO_DA_BUSCA);
  protected readonly resultado = signal<Carregavel<ResultadoDaBusca>>(carregando());
  protected readonly grupos = computed(() => {
    const r = this.store.radar();
    return r.estado === "pronto" ? agruparGuias(r.dados) : [];
  });

  private espera: ReturnType<typeof setTimeout> | undefined;
  /** Só a resposta da última busca vale: uma mais lenta não pode cobrir a nova. */
  private ultima = 0;

  constructor() {
    void this.store.carregar();
    effect(() => {
      const termo = this.termo();
      if (this.buscando()) untracked(() => void this.buscar(termo));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.espera));
  }

  protected digitar(evento: Event): void {
    const q = (evento.target as HTMLInputElement).value;
    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      void this.router.navigate(["/radar/guias"], { queryParams: { q: q || null }, replaceUrl: true });
    }, ESPERA_AO_DIGITAR);
  }

  protected async buscar(termo: string): Promise<void> {
    const vez = ++this.ultima;
    this.resultado.set(carregando());
    try {
      const achados = await this.api.buscar(termo);
      if (vez === this.ultima) this.resultado.set(pronto(achados));
    } catch (erro) {
      if (vez === this.ultima) this.resultado.set(comErro(mensagemDeErro(erro)));
    }
  }
}
