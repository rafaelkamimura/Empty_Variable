import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { type DivergenciaDoRadar, porGrupo } from "../data/conteudos";
import { LinksConteudosComponent } from "./links-conteudos.component";

/** O que muda de um servidor para outro, por assunto. */
@Component({
  selector: "app-divergencias",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinksConteudosComponent],
  template: `
    @for (g of grupos(); track g.grupo) {
      <section [attr.aria-labelledby]="'divergencia-' + $index" data-testid="radar-divergencia">
        <h2 [id]="'divergencia-' + $index">{{ g.grupo }}</h2>
        <ul>
          @for (d of g.itens; track $index) {
            <li>
              <p>{{ d.texto }}</p>
              @if (d.conteudos.length > 0) {
                <app-links-conteudos [conteudos]="d.conteudos" />
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr));
      gap: var(--esp-3);
      align-items: start;
    }
    section {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    ul {
      display: grid;
      gap: var(--esp-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: var(--esp-2);
    }
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class DivergenciasComponent {
  readonly divergencias = input.required<readonly DivergenciaDoRadar[]>();

  protected readonly grupos = computed(() => porGrupo(this.divergencias()));
}
