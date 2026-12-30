import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { MatrizServidoresComponent } from "../componentes/matriz-servidores.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { SituacaoServidoresComponent } from "../componentes/situacao-servidores.component";
import { RadarStore } from "../data/radar.store";

/** Em que ponto está cada servidor e quando cada conteúdo chegou a ele. */
@Component({
  selector: "app-servidores-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EstadoComponent,
    EstadoProntoDirective,
    MatrizServidoresComponent,
    MolduraRadarComponent,
    SituacaoServidoresComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Servidores"
      subtitulo="Em que ponto está cada servidor e quanto cada conteúdo demorou para chegar ao LATAM."
      [resumo]="store.resumo()"
    >
      <ui-estado
        [valor]="store.radar()"
        formatoCarregando="tabela"
        [quantidadeCarregando]="8"
        (tentarNovamente)="store.carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="store.radar()" let-radar>
          <div class="conteudo">
            <app-situacao-servidores [servidores]="radar.servidores" />
            <app-matriz-servidores [conteudos]="radar.conteudos" />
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
  `,
})
export class ServidoresPage {
  protected readonly store = inject(RadarStore);

  constructor() {
    void this.store.carregar();
  }
}
