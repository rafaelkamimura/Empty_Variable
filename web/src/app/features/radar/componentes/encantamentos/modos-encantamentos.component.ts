import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

export type ModoDosEncantamentos = "encantar" | "custo";

const MODOS: readonly { readonly id: ModoDosEncantamentos; readonly nome: string }[] = [
  { id: "encantar", nome: "Encantar" },
  { id: "custo", nome: "Meta e custo" },
];

/** O modo do endereço (`?modo=`). Sem ele, ou com um que não existe, abre o Encantar. */
export function modoDoEndereco(modo: string | undefined): ModoDosEncantamentos {
  return MODOS.find((m) => m.id === modo)?.id ?? "encantar";
}

/** Os modos da página. São links: cada um tem endereço próprio, com o mesmo sistema e a mesma peça. */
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
              [routerLink]="[]"
              [queryParams]="{ modo: m.id === 'encantar' ? null : m.id, item: null }"
              queryParamsHandling="merge"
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

  protected readonly modos = MODOS;
}
