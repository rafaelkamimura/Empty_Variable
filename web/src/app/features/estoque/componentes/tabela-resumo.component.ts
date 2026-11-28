import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { ImagemItemComponent } from "../../../shared/dominio/imagem-item.component";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import type { ResumoItemEstoque } from "../data/estoque.modelos";

/** Resumo do estoque por item: grupo, reserva, consignado, disponível e preço de venda. */
@Component({
  selector: "app-tabela-resumo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, ImagemItemComponent, PontosPipe, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="estoque-resumo">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col" class="numero">Grupo</th>
          <th scope="col" class="numero">Reserva</th>
          <th scope="col" class="numero">Consignado</th>
          <th scope="col" class="numero">Disponível</th>
          <th scope="col">Preço de venda</th>
        </tr>
      </thead>
      <tbody>
        @for (r of resumo(); track r.itemId) {
          <tr>
            <td>
              <span class="com-imagem">
                <app-imagem-item [idJogo]="r.idJogo ?? null" [nome]="r.nome" [tamanho]="24" />
                {{ r.nome }}
              </span>
              @if (r.motivoInelegivel) {
                <div class="bloqueado">{{ r.motivoInelegivel }}</div>
              }
            </td>
            <td class="numero">{{ r.grupo }}</td>
            <td class="numero">{{ r.reservaMinima }}</td>
            <td class="numero">{{ r.consignado }}</td>
            <td class="numero">
              <strong>{{ r.disponivel }}</strong>
            </td>
            <td>
              <span class="preco">
                {{ r.precoVigente === null ? "Sem preço" : (r.precoVigente | pontos) }}
                <button
                  uiBotao
                  tamanho="p"
                  type="button"
                  [attr.aria-label]="
                    (r.precoVigente === null ? 'Definir preço de ' : 'Editar preço de ') + r.nome
                  "
                  (click)="precificar.emit(r)"
                >
                  {{ r.precoVigente === null ? "Definir" : "Editar" }}
                </button>
              </span>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .com-imagem,
    .preco {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      flex-wrap: wrap;
    }
    .bloqueado {
      margin-top: var(--esp-1);
      font-size: var(--fs-xs);
      color: var(--texto-suave);
    }
  `,
})
export class TabelaResumoComponent {
  readonly resumo = input.required<readonly ResumoItemEstoque[]>();
  /** Abrir o painel de preço de venda do item. */
  readonly precificar = output<ResumoItemEstoque>();
}
