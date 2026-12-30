import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { FontesComponent } from "../componentes/fontes.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { SeloSituacaoComponent } from "../componentes/selo-situacao.component";
import { TrimestresComponent } from "../componentes/trimestres.component";
import { formatarData } from "../data/formato";
import { RadarStore } from "../data/radar.store";

/** Roadmap oficial do LATAM: o que vem em cada trimestre e o que ficou de fora. */
@Component({
  selector: "app-roadmap-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CartaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FontesComponent,
    MolduraRadarComponent,
    SeloSituacaoComponent,
    TrimestresComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Roadmap do LATAM"
      subtitulo="O que a GnJoy anunciou para cada trimestre e o que ficou de fora."
      [resumo]="store.resumo()"
    >
      <ui-estado
        [valor]="store.radar()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="4"
        (tentarNovamente)="store.carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="store.radar()" let-radar>
          <div class="conteudo">
            <div class="aviso" data-testid="roadmap-aviso">
              <p>
                Previsão oficial publicada em {{ data(radar.roadmap.anunciado) }}. {{ radar.roadmap.aviso }}
              </p>
              <app-fontes [fontes]="[radar.roadmap.fonte]" />
            </div>
            <app-trimestres [trimestres]="radar.roadmap.trimestres" />
            @if (radar.roadmap.fora.length > 0) {
              <section aria-labelledby="roadmap-fora">
                <h2 id="roadmap-fora">Fora do roadmap</h2>
                <ul class="fora" data-testid="roadmap-fora">
                  @for (f of radar.roadmap.fora; track f.conteudo.id) {
                    <li>
                      <a uiCartao [routerLink]="['/radar/conteudos', f.conteudo.id]">
                        <strong>{{ f.conteudo.titulo }}</strong>
                        <app-selo-situacao [situacao]="f.conteudo.situacao" />
                        <span class="nota">{{ f.nota }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
  styles: `
    .conteudo {
      display: grid;
      gap: var(--esp-5);
    }
    .aviso {
      display: grid;
      gap: var(--esp-1);
      max-width: 80ch;
    }
    .aviso p,
    h2 {
      margin: 0;
    }
    section {
      display: grid;
      gap: var(--esp-3);
    }
    h2 {
      font-size: var(--fs-xl);
      color: var(--texto-forte);
    }
    .fora {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
      gap: var(--esp-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .fora a {
      height: 100%;
    }
    .fora strong {
      color: var(--texto-forte);
    }
    .nota {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class RoadmapPage {
  protected readonly store = inject(RadarStore);

  constructor() {
    void this.store.carregar();
  }

  protected data(iso: string): string {
    return formatarData(iso) ?? iso;
  }
}
