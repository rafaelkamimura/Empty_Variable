import { booleanAttribute, ChangeDetectionStrategy, Component, input } from "@angular/core";

/** Efeitos de uma peça ou de um encanto, cada um com a condição para valer. */
@Component({
  selector: "app-efeitos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl [class.colunas]="colunas()">
      @for (e of efeitos(); track $index) {
        <div>
          <dt>{{ e[0] }}</dt>
          <dd>{{ e[1] }}</dd>
        </div>
      }
    </dl>
  `,
  styles: `
    dl {
      display: grid;
      gap: var(--esp-1);
      margin: 0;
      font-size: var(--fs-s);
    }
    div {
      display: grid;
      grid-template-columns: minmax(88px, 30%) minmax(0, 1fr);
      gap: var(--esp-3);
      padding-block: var(--esp-1);
      border-block-end: 1px solid var(--borda);
    }
    dl.colunas {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      column-gap: var(--esp-5);
    }
    dt {
      font-weight: 600;
      color: var(--texto-suave);
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class EfeitosComponent {
  readonly efeitos = input.required<readonly (readonly [condicao: string, efeito: string])[]>();
  /** Em mais de uma coluna quando a largura deixa. */
  readonly colunas = input(false, { transform: booleanAttribute });
}
