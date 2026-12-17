import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import type { ContaRun } from "../data/contas-run";

/** Quanto cada conta ganha na run: a participação e os créditos dos pós (D64), em colunas próprias. */
@Component({
  selector: "app-contas-run",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PontosPipe, TabelaDirective],
  template: `
    <table uiTabela padrao aria-label="Ganho por conta" data-testid="runs-ganho-por-jogador">
      <thead>
        <tr>
          <th scope="col">Conta</th>
          <th scope="col">Personagens</th>
          <th scope="col" class="numero">Participação</th>
          <th scope="col" class="numero">Créditos dos pós</th>
        </tr>
      </thead>
      <tbody>
        @for (c of contas(); track c.jogadorId) {
          <tr>
            <td>{{ c.jogador }}</td>
            <td>{{ c.personagens.length > 0 ? c.personagens.join(", ") : "Só emprestou item" }}</td>
            <td class="numero">{{ c.participacao | pontos }}</td>
            <td class="numero">{{ c.creditoPo | pontos }}</td>
          </tr>
        }
      </tbody>
    </table>
    <p data-testid="runs-total-contas">
      {{ contas().length }} {{ contas().length === 1 ? "conta" : "contas" }} · participação
      <strong>{{ totais().participacao | pontos }}</strong> · créditos dos pós
      <strong>{{ totais().creditoPo | pontos }}</strong>
    </p>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-2);
    }
    p {
      margin: 0;
      color: var(--texto);
    }
  `,
})
export class ContasRunComponent {
  readonly contas = input.required<readonly ContaRun[]>();
  protected readonly totais = computed(() => ({
    participacao: this.contas().reduce((soma, c) => soma + c.participacao, 0),
    creditoPo: this.contas().reduce((soma, c) => soma + c.creditoPo, 0),
  }));
}
