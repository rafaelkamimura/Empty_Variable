import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, model } from "@angular/core";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  descreverLote,
  type FiltroMovimentos,
  type MovimentoEstoque,
  origemMovimento,
  ROTULO_MOVIMENTO,
  type ResumoItemEstoque,
  TIPOS_FILTRO,
  tipoDoFiltro,
} from "../data/estoque.modelos";

/** Histórico de movimentos do estoque, com filtro por item e tipo. Nada é editado nem apagado. */
@Component({
  selector: "app-tabela-movimentos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective, DatePipe, PontosPipe, TabelaDirective, VazioComponent],
  template: `
    @let f = filtro();
    <div class="filtros">
      <ui-campo rotulo="Filtrar por item">
        <select uiCampo (change)="filtro.set({ itemId: valor($event), tipo: f.tipo })">
          <option value="" [selected]="f.itemId === ''">Todos</option>
          @for (r of itens(); track r.itemId) {
            <option [value]="r.itemId" [selected]="f.itemId === r.itemId">{{ r.nome }}</option>
          }
        </select>
      </ui-campo>
      <ui-campo rotulo="Filtrar por tipo">
        <select uiCampo (change)="filtro.set({ itemId: f.itemId, tipo: tipo(valor($event)) })">
          <option value="" [selected]="f.tipo === ''">Todos</option>
          @for (t of tipos; track t) {
            <option [value]="t" [selected]="f.tipo === t">{{ rotulos[t] }}</option>
          }
        </select>
      </ui-campo>
    </div>
    <div data-testid="estoque-movimentos">
      @if (movimentos().length === 0) {
        <ui-vazio mensagem="Nenhum movimento com esse filtro." />
      } @else {
        <table uiTabela padrao>
          <thead>
            <tr>
              <th scope="col">Quando</th>
              <th scope="col">Item</th>
              <th scope="col">Lote</th>
              <th scope="col">Tipo</th>
              <th scope="col" class="numero">Qtd.</th>
              <th scope="col" class="numero">Valor unitário</th>
              <th scope="col">Origem / motivo</th>
              <th scope="col">Por</th>
            </tr>
          </thead>
          <tbody>
            @for (m of movimentos(); track m.id) {
              <tr>
                <td>{{ m.criadoEm | date: "dd/MM/yyyy HH:mm" }}</td>
                <td>{{ m.lote.item.nome }}</td>
                <td>{{ lote(m.lote) }}</td>
                <td>{{ rotulos[m.tipo] }}</td>
                <td class="numero" [class.negativo]="m.quantidade < 0">
                  {{ m.quantidade > 0 ? "+" : "" }}{{ m.quantidade }}
                </td>
                <td class="numero">{{ m.valorUnitarioPontos | pontos }}</td>
                <td>{{ origem(m) }}</td>
                <td>{{ m.criadoPor.discordUsername }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    .filtros {
      display: grid;
      gap: var(--esp-3);
    }
    @container conteudo (min-width: 560px) {
      .filtros {
        grid-template-columns: repeat(2, minmax(0, 16rem));
      }
    }
    .negativo {
      color: var(--erro);
    }
  `,
})
export class TabelaMovimentosComponent {
  readonly movimentos = input.required<readonly MovimentoEstoque[]>();
  /** Itens do filtro (os do resumo). */
  readonly itens = input.required<readonly ResumoItemEstoque[]>();
  readonly filtro = model.required<FiltroMovimentos>();

  protected readonly tipos = TIPOS_FILTRO;
  protected readonly rotulos = ROTULO_MOVIMENTO;
  protected readonly lote = descreverLote;
  protected readonly origem = origemMovimento;
  protected readonly valor = valorDoEvento;
  protected readonly tipo = tipoDoFiltro;
}
