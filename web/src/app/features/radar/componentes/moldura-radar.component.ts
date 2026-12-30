import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { ResumoDoRadar } from "@betel/radar";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { fraseDaConferencia } from "../data/conteudos";
import { AbasRadarComponent } from "./abas-radar.component";

/**
 * O que toda tela do Radar tem em volta do conteúdo: título, abas, de quando são os dados e de onde
 * eles vêm. A data da conferência fica sempre à vista, no alto (D65).
 */
@Component({
  selector: "app-moldura-radar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaginaComponent, AbasRadarComponent],
  template: `
    <ui-pagina [titulo]="titulo()" [subtitulo]="subtitulo()">
      <app-abas-radar slot="abas" [contagens]="resumo()?.contagens ?? null" />
      @if (conferencia(); as frase) {
        <p class="conferencia" data-testid="radar-conferencia">
          {{ frase }}
          @if (versao(); as v) {
            <span
              >Versão <code>{{ v }}</code>.</span
            >
          }
        </p>
      }
      <ng-content />
      <p class="origem">
        Página de fã, sem vínculo com a Gravity ou a GnJoy. Fontes: avisos oficiais do LATAM, notas oficiais
        de kRO, jRO, twRO, iRO e thRO, bROWiki, Divine Pride, fóruns e imprensa. Cada conteúdo cita as suas.
      </p>
    </ui-pagina>
  `,
  styles: `
    .conferencia,
    .origem {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .origem {
      max-width: 80ch;
      padding-block-start: var(--esp-3);
      border-block-start: 1px solid var(--borda);
    }
  `,
})
export class MolduraRadarComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>();
  /** De quando são os dados; null enquanto não chegam. */
  readonly resumo = input<ResumoDoRadar | null>(null);

  protected readonly conferencia = computed(() => {
    const r = this.resumo();
    return r ? fraseDaConferencia(r) : null;
  });
  /** Começo do commit do Radar de onde saíram os dados. */
  protected readonly versao = computed(() => this.resumo()?.commit?.slice(0, 7) ?? null);
}
