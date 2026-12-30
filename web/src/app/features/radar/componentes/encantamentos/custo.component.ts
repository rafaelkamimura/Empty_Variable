import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { CustoTotal } from "@betel/radar";
import {
  ChipsFiltroComponent,
  type OpcaoChip,
} from "../../../../shared/ui/chips-filtro/chips-filtro.component";
import { type Contagem, contadorDeMateriais, temReceita } from "../../data/fabricacao";
import type { Oficina } from "../../data/oficina";
import { MateriaisComponent } from "./materiais.component";
import { PassosFabricacaoComponent } from "./passos-fabricacao.component";

const MODOS: readonly OpcaoChip[] = [
  { valor: "comprar", rotulo: "Comprando pronto" },
  { valor: "fabricar", rotulo: "Fabricando" },
];

/**
 * Um custo somado, com a escolha entre comprar os materiais prontos e fabricar os que têm receita.
 * A escolha vale para todas as contas da página. O conteúdo projetado, quando há, fica no lugar da
 * lista de materiais.
 */
@Component({
  selector: "app-custo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChipsFiltroComponent, MateriaisComponent, PassosFabricacaoComponent],
  template: `
    @if (fabricavel()) {
      <ui-chips-filtro
        rotulo="Como contar os materiais"
        [opcoes]="modos"
        [selecionado]="contagem().fabricando ? 'fabricar' : 'comprar'"
        (selecionadoChange)="fabricando.emit($event === 'fabricar')"
      />
    }
    <ng-content>
      <app-materiais [oficina]="oficina()" [custo]="total()" coluna data-testid="encantos-custo" />
    </ng-content>
    @if (fabricavel() && contagem().fabricando) {
      <details>
        <summary>Passo a passo da fabricação</summary>
        <app-passos-fabricacao
          [oficina]="oficina()"
          [custo]="custo()"
          [manuais]="contagem().manuais"
          (receita)="receita.emit($event)"
        />
      </details>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
    }
    summary {
      padding-block: var(--esp-3);
      font-size: var(--fs-s);
      font-weight: 600;
      color: var(--texto-suave);
      cursor: pointer;
    }
  `,
})
export class CustoComponent {
  readonly oficina = input.required<Oficina>();
  readonly custo = input.required<CustoTotal>();
  readonly contagem = input.required<Contagem>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();

  protected readonly modos = MODOS;
  protected readonly fabricavel = computed(() => temReceita(this.custo(), this.oficina().receitaDe));
  protected readonly total = computed(() =>
    contadorDeMateriais(this.oficina().receitaDe, this.contagem())(this.custo()),
  );
}
