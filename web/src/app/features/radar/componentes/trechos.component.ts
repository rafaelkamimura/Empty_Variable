import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Trecho } from "@betel/radar";

/**
 * Texto de um guia com a formatação e os links dele. O texto entra por `textContent`, e não por
 * interpolação, para o compilador não acrescentar espaço entre um pedaço e outro.
 */
@Component({
  selector: "app-trechos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @for (t of trechos(); track $index) {
      @if (typeof t === "string") {
        <span [textContent]="t"></span>
      } @else {
        @switch (t.tipo) {
          @case ("negrito") {
            <strong><app-trechos [trechos]="t.filhos" /></strong>
          }
          @case ("italico") {
            <em><app-trechos [trechos]="t.filhos" /></em>
          }
          @case ("riscado") {
            <del><app-trechos [trechos]="t.filhos" /></del>
          }
          @case ("codigo") {
            <code><app-trechos [trechos]="t.filhos" /></code>
          }
          @case ("quebra") {
            <br />
          }
          @case ("link") {
            <a [href]="t.url" target="_blank" rel="noopener noreferrer"
              ><app-trechos [trechos]="t.filhos" /><span class="sr-only"> (abre em outra aba)</span></a
            >
          }
          @case ("guia") {
            <a [routerLink]="['/radar/guias', t.guia]"><app-trechos [trechos]="t.filhos" /></a>
          }
        }
      }
    }
  `,
  styles: `
    strong {
      color: var(--texto-forte);
    }
    code {
      padding: 0 var(--esp-1);
      border-radius: var(--raio-p);
      background: var(--elevado);
      font-size: 0.9em;
    }
    a {
      overflow-wrap: anywhere;
    }
  `,
})
export class TrechosComponent {
  readonly trechos = input.required<readonly Trecho[]>();
}
