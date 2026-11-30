import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Oferta, ROTULO_STATUS_OFERTA, TOM_STATUS_OFERTA } from "../data/loja.modelos";

export type AcaoOferta = "aprovar" | "rejeitar" | "concluir";

/** Fila de ofertas do admin (T-36): aprovar ao receber, rejeitar com motivo e concluir retiradas. */
@Component({
  selector: "app-tabela-fila-ofertas",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, BotaoComponent, DatePipe, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="loja-fila-ofertas">
      <thead>
        <tr>
          <th scope="col">Quando</th>
          <th scope="col">Jogador</th>
          <th scope="col">Item</th>
          <th scope="col" class="numero">Qtd.</th>
          <th scope="col">Situação</th>
          <th scope="col"><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        @for (o of ofertas(); track o.id) {
          <tr>
            <td>{{ o.criadaEm | date: "dd/MM/yyyy HH:mm" }}</td>
            <td>{{ o.jogador.apelido }}</td>
            <td>{{ o.item.nome }}</td>
            <td class="numero">{{ o.quantidade }}</td>
            <td>
              <ui-badge [tom]="tom[o.status]">{{ rotulo[o.status] }}</ui-badge>
              @if (o.motivo) {
                <div class="meta">{{ o.motivo }}</div>
              }
            </td>
            <td>
              <span class="acoes">
                @if (o.status === "PENDENTE") {
                  <button
                    uiBotao
                    variante="principal"
                    tamanho="p"
                    type="button"
                    [carregando]="emAndamento() === o.id"
                    (click)="acao.emit({ oferta: o, acao: 'aprovar' })"
                  >
                    Recebi, aprovar
                  </button>
                  <button
                    uiBotao
                    tamanho="p"
                    type="button"
                    [attr.aria-label]="'Rejeitar a oferta de ' + o.jogador.apelido"
                    (click)="acao.emit({ oferta: o, acao: 'rejeitar' })"
                  >
                    Rejeitar
                  </button>
                }
                @if (o.status === "RETIRADA_SOLICITADA") {
                  <button
                    uiBotao
                    variante="principal"
                    tamanho="p"
                    type="button"
                    [carregando]="emAndamento() === o.id"
                    (click)="acao.emit({ oferta: o, acao: 'concluir' })"
                  >
                    Devolvi, concluir
                  </button>
                }
              </span>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .meta {
      margin-top: var(--esp-1);
      font-size: var(--fs-xs);
      color: var(--texto-suave);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class TabelaFilaOfertasComponent {
  readonly ofertas = input.required<readonly Oferta[]>();
  readonly emAndamento = input<string | null>(null);
  readonly acao = output<{ oferta: Oferta; acao: AcaoOferta }>();

  protected readonly rotulo = ROTULO_STATUS_OFERTA;
  protected readonly tom = TOM_STATUS_OFERTA;
}
