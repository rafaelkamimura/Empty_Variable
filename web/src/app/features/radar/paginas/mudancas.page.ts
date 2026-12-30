import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { TIPOS_DE_MUDANCA } from "@betel/radar";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import {
  LinhaDaListaDirective,
  ListaFiltradaComponent,
} from "../../../shared/ui/lista-filtrada/lista-filtrada.component";
import type { FiltroLista } from "../../../shared/utils/filtro-lista";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { MudancaComponent } from "../componentes/mudanca.component";
import { type MudancaDoRadar, ROTULO_MUDANCA } from "../data/conteudos";
import { RadarStore } from "../data/radar.store";

/** O histórico do Radar: o que chegou, o que foi anunciado e o que foi corrigido. */
@Component({
  selector: "app-mudancas-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EstadoComponent,
    EstadoProntoDirective,
    LinhaDaListaDirective,
    ListaFiltradaComponent,
    MolduraRadarComponent,
    MudancaComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Mudanças"
      subtitulo="O que chegou, o que foi anunciado e o que o Radar corrigiu, do mais novo para o mais antigo."
      [resumo]="store.resumo()"
    >
      <ui-estado [valor]="store.radar()" [quantidadeCarregando]="6" (tentarNovamente)="store.carregar(true)">
        <ng-template uiEstadoPronto [tipo]="store.radar()" let-radar>
          <ui-lista-filtrada
            [itens]="radar.mudancas"
            [textoDe]="textoDe"
            [filtros]="filtros"
            rotuloBusca="Buscar nas mudanças"
          >
            <ng-template uiLinhaDaLista [tipo]="radar.mudancas" let-mudanca>
              <app-mudanca [mudanca]="mudanca" />
            </ng-template>
          </ui-lista-filtrada>
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
})
export class MudancasPage {
  protected readonly store = inject(RadarStore);
  protected readonly filtros: readonly FiltroLista<MudancaDoRadar>[] = [
    {
      chave: "tipo",
      rotulo: "Filtrar por tipo",
      rotuloTodos: "Todas",
      valorDe: (m) => m.tipo,
      opcoes: TIPOS_DE_MUDANCA.map((t) => [t, ROTULO_MUDANCA[t]] as const),
    },
  ];

  constructor() {
    void this.store.carregar();
  }

  protected readonly textoDe = (m: MudancaDoRadar): string => m.busca;
}
