import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { AreaRolavelComponent } from "../../../shared/ui/area-rolavel/area-rolavel.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { COLUNAS_DE_TABELA_LARGA, type TabelaNaTela, textoSimples } from "../data/guias";
import { TrechosComponent } from "./trechos.component";

/** Tabela de um guia: a pequena vira cartões no celular; a larga rola dentro da própria área. */
@Component({
  selector: "app-tabela-guia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, AreaRolavelComponent, TabelaDirective, TrechosComponent],
  template: `
    <ng-template #corpo>
      <table uiTabela padrao [larga]="larga()" [attr.aria-label]="tabela().rotulo">
        <thead>
          <tr>
            @for (coluna of tabela().cabecalho; track $index) {
              <th scope="col" [class.numero]="numericas()[$index]"><app-trechos [trechos]="coluna" /></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (linha of linhas(); track $index) {
            <tr>
              @for (celula of linha; track $index) {
                @if (celula.texto !== null) {
                  <td [class.numero]="numericas()[$index]" [textContent]="celula.texto"></td>
                } @else {
                  <td [class.numero]="numericas()[$index]"><app-trechos [trechos]="celula.filhos" /></td>
                }
              }
            </tr>
          }
        </tbody>
      </table>
    </ng-template>
    @if (larga()) {
      <ui-area-rolavel [rotulo]="tabela().rotulo">
        <ng-container *ngTemplateOutlet="corpo" />
      </ui-area-rolavel>
    } @else {
      <ng-container *ngTemplateOutlet="corpo" />
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      font-size: var(--fs-s);
    }
  `,
})
export class TabelaGuiaComponent {
  readonly tabela = input.required<TabelaNaTela>();

  protected readonly larga = computed(() => this.tabela().cabecalho.length >= COLUNAS_DE_TABELA_LARGA);
  /** A maioria das células é só texto: elas vão direto para a célula, sem um componente cada. */
  protected readonly linhas = computed(() =>
    this.tabela().linhas.map((linha) =>
      linha.map((c) => ({ filhos: c.filhos, texto: textoSimples(c.filhos) })),
    ),
  );
  /** A coluna fica alinhada à direita quando a maior parte das células dela é número. */
  protected readonly numericas = computed(() => {
    const { cabecalho, linhas } = this.tabela();
    return cabecalho.map((_, i) => linhas.filter((l) => l[i]?.num === true).length * 2 > linhas.length);
  });
}
