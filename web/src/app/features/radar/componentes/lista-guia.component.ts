import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { ListaDoGuia } from "@betel/radar";
import { TrechosComponent } from "./trechos.component";

/** Lista de um guia, numerada ou não, com listas dentro dos itens. */
@Component({
  selector: "app-lista-guia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, TrechosComponent],
  template: `
    <ng-template #itens>
      @for (item of lista().itens; track $index) {
        <li>
          <app-trechos [trechos]="item.filhos" />
          @if (item.lista) {
            <app-lista-guia [lista]="item.lista" />
          }
        </li>
      }
    </ng-template>
    @if (lista().ordenada) {
      <ol>
        <ng-container *ngTemplateOutlet="itens" />
      </ol>
    } @else {
      <ul>
        <ng-container *ngTemplateOutlet="itens" />
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    ul,
    ol {
      display: grid;
      gap: var(--esp-1);
      margin: 0;
      padding-inline-start: var(--esp-5);
    }
    li {
      max-width: 80ch;
      overflow-wrap: anywhere;
    }
    li > app-lista-guia {
      margin-block-start: var(--esp-1);
    }
  `,
})
export class ListaGuiaComponent {
  readonly lista = input.required<ListaDoGuia>();
}
