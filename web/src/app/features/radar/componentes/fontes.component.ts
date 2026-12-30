import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Fonte } from "@betel/radar";
import { siteDe } from "../data/formato";

/** As fontes de uma afirmação, com o site de cada uma à vista. Abrem em outra aba. */
@Component({
  selector: "app-fontes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul aria-label="Fontes">
      @for (f of linhas(); track $index) {
        <li>
          <a [href]="f.u" target="_blank" rel="noopener noreferrer"
            >{{ f.t || f.site }}<span class="sr-only"> (abre em outra aba)</span></a
          >
          <span class="site">{{ f.site }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      gap: var(--esp-1);
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: var(--fs-s);
    }
    li {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: var(--esp-2);
    }
    a {
      padding-block: var(--esp-2);
      overflow-wrap: anywhere;
    }
    .site {
      font-size: var(--fs-xs);
      color: var(--texto-suave);
      overflow-wrap: anywhere;
    }
  `,
})
export class FontesComponent {
  readonly fontes = input.required<readonly Fonte[]>();

  protected readonly linhas = computed(() => this.fontes().map((f) => ({ ...f, site: siteDe(f.u) })));
}
