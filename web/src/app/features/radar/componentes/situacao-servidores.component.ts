import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { Servidor } from "@betel/radar";

/** Nível máximo e episódio atual de cada servidor. */
@Component({
  selector: "app-situacao-servidores",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul aria-label="Situação de cada servidor" data-testid="radar-servidores">
      @for (s of servidores(); track s.id) {
        <li [class.latam]="s.id === 'LATAM'">
          <strong>{{ s.id }}</strong>
          <span class="nivel"><span class="sr-only">Nível máximo </span>{{ s.nivel }}</span>
          <span class="episodio">{{ s.episodio }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 160px), 1fr));
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: var(--esp-1) var(--esp-2);
      align-content: start;
      padding: var(--esp-3);
      border: 1px solid var(--borda);
      border-radius: var(--raio-m);
      background: var(--cartao);
    }
    .latam {
      border-color: var(--acento);
    }
    strong {
      color: var(--texto-forte);
    }
    .nivel {
      font-variant-numeric: tabular-nums;
      color: var(--texto-forte);
    }
    .episodio {
      grid-column: 1 / -1;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class SituacaoServidoresComponent {
  readonly servidores = input.required<readonly Servidor[]>();
}
