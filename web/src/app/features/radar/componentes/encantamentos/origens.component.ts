import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Origem } from "@betel/radar";
import { BadgeComponent } from "../../../../shared/ui/badge/badge.component";
import { enderecoNaDivinePride } from "../../data/ficha-item";
import { siteDe } from "../../data/formato";
import { idDaSecao } from "../../data/guias";

/** Até quantos monstros a lista já aparece aberta. */
const MONSTROS_A_VISTA = 5;

/** De onde um item vem: drop, instância, missão, troca, caixa ou loja, com a chance e a fonte. */
@Component({
  selector: "app-origens",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BadgeComponent],
  template: `
    <ul>
      @for (o of lista(); track $index) {
        <li>
          <ui-badge>{{ o.k }}</ui-badge>
          <p>
            {{ o.t }}
            @if (o.p) {
              <strong>{{ o.p }}</strong>
            }
          </p>
          @if (o.monstros.length > 0) {
            <details [open]="o.monstros.length <= aVista">
              <summary>{{ o.monstros.length === 1 ? "1 monstro" : o.monstros.length + " monstros" }}</summary>
              <ul class="monstros">
                @for (m of o.monstros; track m.url) {
                  <li>
                    <a [href]="m.url" target="_blank" rel="noopener noreferrer"
                      >{{ m.nome }}<span class="sr-only"> (abre em outra aba)</span></a
                    >
                    {{ m.chance }}
                  </li>
                }
              </ul>
            </details>
          }
          @if (o.g; as g) {
            <a [routerLink]="['/radar/guias', g[0]]" [fragment]="secao(g[1])">Ler no guia</a>
          }
          @if (o.u; as u) {
            <a [href]="u" target="_blank" rel="noopener noreferrer"
              >Fonte: {{ site(u) }}<span class="sr-only"> (abre em outra aba)</span></a
            >
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    ul > li {
      padding-block: var(--esp-2);
      border-block-start: 1px solid var(--borda);
      font-size: var(--fs-s);
    }
    ul > li:first-child {
      border-block-start: 0;
    }
    p {
      margin: var(--esp-1) 0 0;
      overflow-wrap: anywhere;
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      margin-inline-end: var(--esp-3);
    }
    summary {
      padding-block: var(--esp-3);
      font-weight: 600;
      color: var(--texto-suave);
      cursor: pointer;
    }
    .monstros li {
      padding-block: 0;
      border: 0;
    }
  `,
})
export class OrigensComponent {
  readonly origens = input.required<readonly Origem[]>();

  protected readonly aVista = MONSTROS_A_VISTA;
  protected readonly secao = idDaSecao;
  protected readonly site = siteDe;
  protected readonly lista = computed(() =>
    this.origens().map((o) => ({
      ...o,
      monstros: (o.m ?? []).map(([id, nome, chance]) => ({
        nome,
        chance,
        url: enderecoNaDivinePride("monster", id),
      })),
    })),
  );
}
