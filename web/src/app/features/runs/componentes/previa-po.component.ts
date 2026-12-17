import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { valorDoEvento } from "../../../shared/utils/evento";
import type { PreviaPo } from "../data/previa-po";

/** Os pós da run com o preço usado (D64) e as decisões que a divisão dos créditos pede ao gestor. */
@Component({
  selector: "app-previa-po",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PontosPipe,
    AvisoComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    TabelaDirective,
  ],
  template: `
    @let po = previa();
    <h2>Pós de Meteorito</h2>
    <table uiTabela padrao aria-label="Pós de Meteorito e preços" data-testid="runs-pos">
      <thead>
        <tr>
          <th scope="col">Pó</th>
          <th scope="col" class="numero">Quantidade</th>
          <th scope="col" class="numero">Preço</th>
          <th scope="col" class="numero">Valor</th>
        </tr>
      </thead>
      <tbody>
        @for (p of po.pos; track p.itemId) {
          <tr>
            <td>{{ p.nome }}</td>
            <td class="numero">{{ p.quantidade }}</td>
            <td class="numero">{{ p.precoUnitario | pontos }}</td>
            <td class="numero">{{ p.total | pontos }}</td>
          </tr>
        }
      </tbody>
    </table>
    @if (po.antesDaRegra) {
      <ui-aviso
        tom="alerta"
        titulo="Esta run foi registrada antes dos créditos dos pós"
        data-testid="runs-po-antes-da-regra"
      >
        @if (gerar()) {
          A correção vai gerar os créditos. Confirme que eles ainda não foram pagos por ajuste manual.
        } @else {
          A correção não vai gerar créditos, para não pagar de novo o que já tenha sido acertado à mão.
        }
        <button slot="acoes" uiBotao tamanho="p" (click)="gerarChange.emit(!gerar())">
          {{ gerar() ? "Não gerar créditos" : "Gerar créditos dos pós" }}
        </button>
      </ui-aviso>
    }
    @if (po.pedeDecisao) {
      <ui-aviso
        tom="alerta"
        titulo="A divisão dos pós não fecha com créditos iguais por rank"
        data-testid="runs-po-diferenca"
      >
        @if (po.diferenca > 0) {
          Sobram {{ po.diferenca | pontos }}. Escolha quem recebe para poder registrar.
        } @else {
          A diferença vai para o personagem escolhido.
        }
      </ui-aviso>
      <ui-campo rotulo="Quem recebe a diferença">
        <select uiCampo (change)="destinoChange.emit(valor($event) || null)">
          <option value="" [selected]="po.diferenca > 0">Escolha</option>
          @for (c of po.candidatos; track c.id) {
            <option [value]="c.id" [selected]="po.diferenca === 0 && c.id === destino()">{{ c.nome }}</option>
          }
        </select>
      </ui-campo>
    }
    @if (po.erro; as e) {
      <ui-aviso tom="erro" titulo="Não dá para dividir os créditos dos pós">{{ e }}</ui-aviso>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-3);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-m);
      font-weight: 600;
      color: var(--texto-forte);
    }
  `,
})
export class PreviaPoComponent {
  readonly previa = input.required<PreviaPo>();
  /** Id do personagem que recebe a diferença, ou null. */
  readonly destino = input<string | null>(null);
  /** Na correção de uma run de antes da regra: gerar os créditos. */
  readonly gerar = input(false);
  readonly destinoChange = output<string | null>();
  readonly gerarChange = output<boolean>();
  protected readonly valor = valorDoEvento;
}
