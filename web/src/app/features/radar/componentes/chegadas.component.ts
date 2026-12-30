import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type Chegada, textoDaEspera } from "../data/conteudos";

/**
 * Quando o conteúdo chegou a cada servidor e quanto isso demorou desde a estreia no kRO. A barra só
 * reforça o texto ao lado.
 */
@Component({
  selector: "app-chegadas",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl>
      @for (c of chegadas(); track c.servidor) {
        <div class="linha" [class.latam]="c.servidor === 'LATAM'">
          <dt>{{ c.servidor }}</dt>
          <dd>
            @if (c.texto) {
              <span class="data">{{ c.texto }}</span>
              @if (c.parte) {
                <span class="nota">só uma parte</span>
              }
              @if (c.prevista) {
                <span class="nota">previsão do roadmap</span>
              }
              @if (espera(c.meses); as texto) {
                <span class="nota">{{ texto }}</span>
              }
            } @else {
              <span class="nota">sem data</span>
            }
          </dd>
          @if (c.espera > 0) {
            <span class="trilho" aria-hidden="true"><span [style.inline-size.%]="c.espera"></span></span>
          }
        </div>
      }
    </dl>
  `,
  styles: `
    dl {
      display: grid;
      gap: var(--esp-2);
      margin: 0;
    }
    .linha {
      display: grid;
      grid-template-columns: 4.5rem minmax(0, 1fr);
      gap: var(--esp-1) var(--esp-2);
      align-items: baseline;
    }
    dt {
      font-weight: 600;
      color: var(--texto-suave);
    }
    .latam dt {
      color: var(--texto-forte);
    }
    dd {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: var(--esp-2);
      margin: 0;
    }
    .data {
      font-variant-numeric: tabular-nums;
      color: var(--texto-forte);
    }
    .nota {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .trilho {
      grid-column: 2;
      block-size: 4px;
      border-radius: var(--raio-total);
      background: var(--borda);
    }
    .trilho span {
      display: block;
      block-size: 100%;
      border-radius: inherit;
      background: var(--acento-suave);
    }
  `,
})
export class ChegadasComponent {
  readonly chegadas = input.required<readonly Chegada[]>();

  protected readonly espera = textoDaEspera;
}
