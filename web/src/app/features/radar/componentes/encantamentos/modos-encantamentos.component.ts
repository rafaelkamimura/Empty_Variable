import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type ModoDaTela, ModosComponent } from "../modos.component";

/** Encantar e Meta e custo dividem a página, com o mesmo sistema e a mesma peça. */
const PAGINA = "/radar/encantamentos";
const MODOS = {
  encantar: { nome: "Encantar", rota: PAGINA, parametros: { modo: null, item: null } },
  custo: { nome: "Meta e custo", rota: PAGINA, parametros: { modo: "custo", item: null } },
  crafts: { nome: "Crafts e materiais", rota: `${PAGINA}/crafts` },
  grau: { nome: "Grau", rota: `${PAGINA}/grau` },
} satisfies Record<string, Omit<ModoDaTela, "id">>;

export type ModoDosEncantamentos = keyof typeof MODOS;

/** Os modos dos encantamentos, cada um com endereço próprio. */
@Component({
  selector: "app-modos-encantamentos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModosComponent],
  template: `
    <app-modos rotulo="O que fazer" [modos]="modos" [atual]="atual()" data-testid="encantos-modos" />
  `,
})
export class ModosEncantamentosComponent {
  readonly atual = input.required<ModoDosEncantamentos>();

  protected readonly modos = Object.entries(MODOS).map(([id, m]) => ({ ...m, id }));
}
