import { ChangeDetectionStrategy, Component } from "@angular/core";
import { TabelaDirective } from "../tabela/tabela.directive";
import { AreaRolavelComponent } from "./area-rolavel.component";

/** Exemplo do catálogo: ui-area-rolavel com uma tabela de 12 colunas. */
@Component({
  selector: "ui-area-rolavel-catalogo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AreaRolavelComponent, TabelaDirective],
  template: `
    <ui-area-rolavel rotulo="Bônus por refino">
      <table uiTabela padrao larga>
        <thead>
          <tr>
            <th scope="col">Peça</th>
            @for (r of refinos; track r) {
              <th scope="col" class="numero">+{{ r }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (peca of pecas; track peca) {
            <tr>
              <td>{{ peca }}</td>
              @for (r of refinos; track r) {
                <td class="numero">{{ r * 12 }}%</td>
              }
            </tr>
          }
        </tbody>
      </table>
    </ui-area-rolavel>
  `,
})
export class AreaRolavelCatalogoComponent {
  protected readonly refinos = Array.from({ length: 11 }, (_, i) => i + 5);
  protected readonly pecas = ["Armadura de Exemplo", "Capa de Exemplo", "Bota de Exemplo"];
}
