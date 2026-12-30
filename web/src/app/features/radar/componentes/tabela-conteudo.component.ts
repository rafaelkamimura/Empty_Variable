import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { TabelaDoConteudo } from "@betel/radar";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { colunasNumericas } from "../data/conteudos";

/** Uma tabela da ficha, com a nota que explica de onde saíram os números. */
@Component({
  selector: "app-tabela-conteudo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabelaDirective],
  template: `
    <h3>{{ tabela().titulo }}</h3>
    <table uiTabela padrao [attr.aria-label]="tabela().titulo">
      <thead>
        <tr>
          @for (coluna of tabela().colunas; track $index) {
            <th scope="col" [class.numero]="numericas()[$index]">{{ coluna }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (linha of tabela().linhas; track $index) {
          <tr>
            @for (celula of linha; track $index) {
              <td [class.numero]="numericas()[$index]">{{ celula }}</td>
            }
          </tr>
        }
      </tbody>
    </table>
    @if (tabela().nota; as nota) {
      <p class="nota">{{ nota }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-2);
      min-width: 0;
    }
    h3 {
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    .nota {
      margin: 0;
      max-width: 80ch;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class TabelaConteudoComponent {
  readonly tabela = input.required<TabelaDoConteudo>();

  protected readonly numericas = computed(() =>
    colunasNumericas(this.tabela().linhas, this.tabela().colunas.length),
  );
}
