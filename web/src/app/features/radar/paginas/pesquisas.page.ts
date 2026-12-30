import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { CONFIANCAS } from "@betel/radar";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import {
  LinhaDaListaDirective,
  ListaFiltradaComponent,
} from "../../../shared/ui/lista-filtrada/lista-filtrada.component";
import type { FiltroLista } from "../../../shared/utils/filtro-lista";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { PesquisaComponent } from "../componentes/pesquisa.component";
import { type PesquisaDoRadar, ROTULO_CONFIANCA } from "../data/conteudos";
import { RadarStore } from "../data/radar.store";

/** As perguntas investigadas para montar o Radar. */
@Component({
  selector: "app-pesquisas-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EstadoComponent,
    EstadoProntoDirective,
    LinhaDaListaDirective,
    ListaFiltradaComponent,
    MolduraRadarComponent,
    PesquisaComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Pesquisas"
      subtitulo="Cada pergunta investigada: a resposta, como foi verificada, o que ficou em aberto e as fontes."
      [resumo]="store.resumo()"
    >
      <ui-estado
        [valor]="store.pesquisas()"
        [quantidadeCarregando]="6"
        (tentarNovamente)="store.carregarPesquisas()"
      >
        <ng-template uiEstadoPronto [tipo]="store.pesquisas()" let-pesquisas>
          <h2 class="sr-only">Perguntas investigadas</h2>
          <ui-lista-filtrada
            [itens]="pesquisas"
            [textoDe]="textoDe"
            [filtros]="filtros"
            rotuloBusca="Buscar nas pesquisas"
            [buscaInicial]="q() ?? ''"
          >
            <ng-template uiLinhaDaLista [tipo]="pesquisas" let-pesquisa>
              <app-pesquisa [pesquisa]="pesquisa" />
            </ng-template>
          </ui-lista-filtrada>
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
})
export class PesquisasPage {
  /** A busca com que a tela abre, quando se chega por um link de outra. */
  readonly q = input<string>();

  protected readonly store = inject(RadarStore);
  protected readonly filtros: readonly FiltroLista<PesquisaDoRadar>[] = [
    {
      chave: "confianca",
      rotulo: "Filtrar por confiança",
      rotuloTodos: "Todas",
      valorDe: (p) => p.confianca,
      opcoes: CONFIANCAS.map((c) => [c, ROTULO_CONFIANCA[c]] as const),
    },
  ];

  constructor() {
    void this.store.carregarPesquisas();
  }

  protected readonly textoDe = (p: PesquisaDoRadar): string => p.busca;
}
