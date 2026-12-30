import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { type MudancaDoRadar, ROTULO_MUDANCA } from "../data/conteudos";
import { FontesComponent } from "./fontes.component";
import { LinksConteudosComponent } from "./links-conteudos.component";

/** Uma novidade no LATAM, no roadmap, no cliente ou no próprio Radar. */
@Component({
  selector: "app-mudanca",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, FontesComponent, LinksConteudosComponent],
  template: `
    @let m = mudanca();
    <article data-testid="radar-mudanca">
      <div class="meta">
        <time class="tabular" [attr.datetime]="m.data">{{ m.quando }}</time>
        <ui-badge [tom]="m.tipo === 'correcao' ? 'alerta' : m.tipo === 'lancamento' ? 'sucesso' : 'neutro'">
          {{ tipo() }}
        </ui-badge>
      </div>
      <h2>{{ m.titulo }}</h2>
      <p>{{ m.texto }}</p>
      @if (m.conteudos.length > 0) {
        <app-links-conteudos [conteudos]="m.conteudos" />
      }
      @if (m.fontes.length > 0) {
        <app-fontes [fontes]="m.fontes" />
      }
    </article>
  `,
  styles: `
    article {
      display: grid;
      gap: var(--esp-2);
      padding: var(--esp-4);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    h2,
    p {
      margin: 0;
      max-width: 80ch;
      overflow-wrap: anywhere;
    }
    h2 {
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
  `,
})
export class MudancaComponent {
  readonly mudanca = input.required<MudancaDoRadar>();

  protected readonly tipo = computed(() => ROTULO_MUDANCA[this.mudanca().tipo]);
}
