import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { diasDesde, entregaAtrasada } from "../data/admin-loja.modelos";
import { type Compra, origemCompra, ROTULO_STATUS_COMPRA, TOM_STATUS_COMPRA } from "../data/loja.modelos";

/** Fila de compras do admin (US-12): entregar no jogo ou cancelar com motivo. */
@Component({
  selector: "app-tabela-fila-compras",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, BotaoComponent, DatePipe, PontosPipe, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="loja-fila-compras">
      <thead>
        <tr>
          <th scope="col">Quando</th>
          <th scope="col">Comprador</th>
          <th scope="col">Item</th>
          <th scope="col" class="numero">Qtd.</th>
          <th scope="col" class="numero">Total</th>
          <th scope="col">Vendido por</th>
          <th scope="col">Situação</th>
          <th scope="col"><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        @for (c of compras(); track c.id) {
          <tr>
            <td>
              {{ c.criadaEm | date: "dd/MM/yyyy HH:mm" }}
              @if (atrasada(c.status, c.criadaEm)) {
                <div class="atrasada">há {{ dias(c.criadaEm) }} dias</div>
              }
            </td>
            <td>{{ c.comprador.apelido }}</td>
            <td>{{ c.item.nome }}</td>
            <td class="numero">{{ c.quantidade }}</td>
            <td class="numero">{{ c.total | pontos }}</td>
            <td>{{ origem(c) }}</td>
            <td>
              <ui-badge [tom]="tom[c.status]">{{ rotulo[c.status] }}</ui-badge>
              @if (c.entreguePor) {
                <div class="meta">por {{ c.entreguePor.discordUsername }}</div>
              }
              @if (c.motivoCancelamento) {
                <div class="meta">{{ c.motivoCancelamento }}</div>
              }
            </td>
            <td>
              @if (c.status === "PENDENTE_ENTREGA") {
                <span class="acoes">
                  <button
                    uiBotao
                    variante="principal"
                    tamanho="p"
                    type="button"
                    [attr.aria-label]="
                      'Entregue: ' + c.quantidade + '× ' + c.item.nome + ' para ' + c.comprador.apelido
                    "
                    [carregando]="emAndamento() === c.id"
                    (click)="entregar.emit(c)"
                  >
                    Entregue
                  </button>
                  <button
                    uiBotao
                    tamanho="p"
                    type="button"
                    [attr.aria-label]="'Cancelar a compra de ' + c.comprador.apelido"
                    (click)="cancelar.emit(c)"
                  >
                    Cancelar
                  </button>
                </span>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .atrasada {
      font-size: var(--fs-xs);
      font-weight: 600;
      color: var(--erro);
    }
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
export class TabelaFilaComprasComponent {
  readonly compras = input.required<readonly Compra[]>();
  readonly emAndamento = input<string | null>(null);
  readonly entregar = output<Compra>();
  readonly cancelar = output<Compra>();

  protected readonly rotulo = ROTULO_STATUS_COMPRA;
  protected readonly tom = TOM_STATUS_COMPRA;
  protected readonly origem = origemCompra;
  protected readonly dias = (quando: string) => diasDesde(quando);
  protected readonly atrasada = (status: Compra["status"], quando: string) => entregaAtrasada(status, quando);
}
