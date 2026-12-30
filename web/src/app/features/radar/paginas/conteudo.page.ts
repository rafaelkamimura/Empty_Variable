import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type Carregavel, pronto } from "../../../shared/utils/carregavel";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { FichaConteudoComponent } from "../componentes/ficha-conteudo.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import type { ConteudoDoRadar } from "../data/conteudos";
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
          }
        </ng-template>
      </ui-estado>
      @if (naoAchou()) {
        <a uiBotao class="voltar" routerLink="/radar/servidores">Ver todos os conteúdos</a>
      }
    </app-moldura-radar>
  `,
  styles: `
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

  constructor() {
    void this.store.carregar();
  }
}
