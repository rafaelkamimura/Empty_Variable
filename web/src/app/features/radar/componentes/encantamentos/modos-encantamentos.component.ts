import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

interface ModoDaTela {
  readonly nome: string;
  readonly rota: string;
  /** Encantar e Meta e custo dividem a página, com o mesmo sistema e a mesma peça. */
  readonly modo?: string | null;
}
const MODOS = {
  encantar: { nome: "Encantar", rota: "/radar/encantamentos", modo: null },
  custo: { nome: "Meta e custo", rota: "/radar/encantamentos", modo: "custo" },
  crafts: { nome: "Crafts e materiais", rota: "/radar/encantamentos/crafts" },
  grau: { nome: "Grau", rota: "/radar/encantamentos/grau" },
} satisfies Record<string, ModoDaTela>;

export type ModoDosEncantamentos = keyof typeof MODOS;

/** Os modos dos encantamentos. São links: cada um tem endereço próprio. */
@Component({
  selector: "app-modos-encantamentos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav aria-label="O que fazer" data-testid="encantos-modos">
      <ul>
        @for (m of modos; track m.id) {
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
export class ModosEncantamentosComponent {
  readonly atual = input.required<ModoDosEncantamentos>();

  protected readonly modos = Object.entries<ModoDaTela>(MODOS).map(([id, m]) => ({
    ...m,
    id,
    parametros: m.modo === undefined ? null : { modo: m.modo, item: null },
  }));
}
