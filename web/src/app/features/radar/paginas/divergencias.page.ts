import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { DivergenciasComponent } from "../componentes/divergencias.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { RadarStore } from "../data/radar.store";

/** O que um servidor fez diferente do outro com o mesmo conteúdo. */
@Component({
  selector: "app-divergencias-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EstadoComponent, EstadoProntoDirective, DivergenciasComponent, MolduraRadarComponent],
  template: `
    <app-moldura-radar
      titulo="Divergências"
      subtitulo="O que muda de um servidor para outro no mesmo conteúdo."
      [resumo]="store.resumo()"
    >
      <ui-estado
        [valor]="store.radar()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="6"
        (tentarNovamente)="store.carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="store.radar()" let-radar>
          <app-divergencias [divergencias]="radar.divergencias" />
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
})
export class DivergenciasPage {
  protected readonly store = inject(RadarStore);

  constructor() {
    void this.store.carregar();
  }
}
