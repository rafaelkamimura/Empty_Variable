import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type Params, RouterLink } from "@angular/router";

export interface ModoDaTela {
  readonly id: string;
  readonly nome: string;
  readonly rota: string;
  /** Só para modos da mesma página: o resto do endereço continua como está. */
  readonly parametros?: Params;
}

/** Os modos de uma tela, em pílulas. São links: cada um tem endereço próprio. */
@Component({
  selector: "app-modos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav [attr.aria-label]="rotulo()">
      <ul>
        @for (m of modos(); track m.id) {
          <li>
            <a
              [routerLink]="m.rota"
              [queryParams]="m.parametros"
              [queryParamsHandling]="m.parametros ? 'merge' : ''"
              [attr.aria-current]="m.id === atual() ? 'page' : null"
              >{{ m.nome }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding: 0 var(--esp-4);
      border: 1px solid var(--borda-campo);
      border-radius: var(--raio-total);
      color: var(--texto);
      font-size: var(--fs-s);
      font-weight: 600;
      text-decoration: none;
    }
    a:hover {
      background: var(--acento-fundo);
    }
    a[aria-current] {
      border-color: var(--acento);
      background: var(--acento-fundo);
      color: var(--texto-forte);
    }
  `,
})
export class ModosComponent {
  /** Nome do grupo para leitores de tela. */
  readonly rotulo = input.required<string>();
  readonly modos = input.required<readonly ModoDaTela[]>();
  readonly atual = input.required<string>();
}
