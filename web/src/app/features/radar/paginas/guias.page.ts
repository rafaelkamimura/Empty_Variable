import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from "@angular/core";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { AchadosGuiasComponent } from "../componentes/achados-guias.component";
import { IndiceGuiasComponent } from "../componentes/indice-guias.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { BuscaNosGuias, buscaNoEndereco, MINIMO_DA_BUSCA } from "../data/busca-guias";
import { agruparGuias } from "../data/guias";
import { RadarStore } from "../data/radar.store";

/**
 * Índice dos guias e a busca no texto deles. A busca fica no endereço (`?q=`), para dar para voltar
 * do guia aberto e para compartilhar.
 */
@Component({
  selector: "app-guias-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [BuscaNosGuias],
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
                [valor]="busca.resultado()"
                [quantidadeCarregando]="6"
                textoCarregando="Buscando nos guias"
                (tentarNovamente)="busca.buscar(termo())"
              >
                <ng-template uiEstadoPronto [tipo]="busca.resultado()" let-achados>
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
  protected readonly busca = inject(BuscaNosGuias);
  protected readonly digitar = buscaNoEndereco();

  protected readonly termo = computed(() => (this.q() ?? "").trim());
  protected readonly buscando = computed(() => this.termo().length >= MINIMO_DA_BUSCA);
  protected readonly grupos = computed(() => {
    const r = this.store.radar();
    return r.estado === "pronto" ? agruparGuias(r.dados) : [];
  });

  constructor() {
    void this.store.carregar();
    effect(() => {
      const termo = this.termo();
      if (this.buscando()) untracked(() => void this.busca.buscar(termo));
    });
  }
}
