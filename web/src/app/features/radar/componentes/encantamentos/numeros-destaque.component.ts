import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export interface NumeroEmDestaque {
  readonly valor: string;
  readonly rotulo: string;
}

/** Os números que resumem uma conta. Uma mudança neles é anunciada pelo leitor de tela. */
@Component({
  selector: "app-numeros-destaque",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "status" },
  template: `
    @for (n of numeros(); track $index) {
      <p>
        <strong>{{ n.valor }}</strong> {{ n.rotulo }}
      </p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-3) var(--esp-5);
    }
    p {
      max-width: 30ch;
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    strong {
      display: block;
      font-size: var(--fs-xl);
      font-variant-numeric: tabular-nums;
      color: var(--texto-forte);
    }
  `,
})
export class NumerosDestaqueComponent {
  readonly numeros = input.required<readonly NumeroEmDestaque[]>();
}
