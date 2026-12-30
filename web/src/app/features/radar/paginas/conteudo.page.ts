import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type Carregavel, pronto } from "../../../shared/utils/carregavel";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { FichaConteudoComponent } from "../componentes/ficha-conteudo.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { PesquisaComponent } from "../componentes/pesquisa.component";
import type { ConteudoDoRadar, PesquisaDoRadar } from "../data/conteudos";
import { RadarStore } from "../data/radar.store";

/** A ficha de um conteúdo, com endereço próprio. */
@Component({
  selector: "app-conteudo-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FichaConteudoComponent,
    MolduraRadarComponent,
    PesquisaComponent,
  ],
  template: `
    <app-moldura-radar [titulo]="titulo()" [resumo]="store.resumo()">
      <ui-estado
        [valor]="estado()"
        [quantidadeCarregando]="6"
        mensagemVazio="O Radar não tem esse conteúdo. O endereço pode ter mudado."
        (tentarNovamente)="store.carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-conteudo>
          @if (conteudo) {
            <app-ficha-conteudo [conteudo]="conteudo" />
            <section class="pesquisas" aria-labelledby="conteudo-pesquisas">
              <h2 id="conteudo-pesquisas">Pesquisas</h2>
              <ui-estado
                [valor]="pesquisas()"
                mensagemVazio="Nenhuma pesquisa cita este conteúdo."
                (tentarNovamente)="store.carregarPesquisas()"
              >
                <ng-template uiEstadoPronto [tipo]="pesquisas()" let-lista>
                  <ul data-testid="conteudo-pesquisas">
                    @for (p of lista; track p.id) {
                      <li><app-pesquisa [pesquisa]="p" semConteudos /></li>
                    }
                  </ul>
                </ng-template>
              </ui-estado>
            </section>
          }
        </ng-template>
      </ui-estado>
      @if (naoAchou()) {
        <a uiBotao class="voltar" routerLink="/radar" [queryParams]="{ modo: 'lista' }"
          >Ver todos os conteúdos</a
        >
      }
    </app-moldura-radar>
  `,
  styles: `
    .pesquisas {
      display: grid;
      gap: var(--esp-3);
      margin-block-start: var(--esp-5);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-xl);
      color: var(--texto-forte);
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr));
      gap: var(--esp-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      min-width: 0;
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    .voltar {
      justify-self: center;
      align-self: center;
    }
  `,
})
export class ConteudoPage {
  /** Id do conteúdo, do endereço. */
  readonly id = input.required<string>();

  protected readonly store = inject(RadarStore);
  protected readonly estado = computed((): Carregavel<ConteudoDoRadar | null> => {
    const r = this.store.radar();
    return r.estado === "pronto" ? pronto(r.dados.conteudos.find((c) => c.id === this.id()) ?? null) : r;
  });
  protected readonly titulo = computed(() => {
    const e = this.estado();
    return (e.estado === "pronto" && e.dados?.titulo) || "Conteúdo do Radar";
  });
  protected readonly naoAchou = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" && e.dados === null;
  });

  /** As pesquisas que citam este conteúdo. Vêm depois da ficha e têm o próprio carregamento. */
  protected readonly pesquisas = computed((): Carregavel<PesquisaDoRadar[]> => {
    const p = this.store.pesquisas();
    return p.estado === "pronto" ? pronto(p.dados.filter((x) => x.nos.includes(this.id()))) : p;
  });

  constructor() {
    void this.store.carregarPesquisas();
  }
}
