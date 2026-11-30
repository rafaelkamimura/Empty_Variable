import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { nomeDiscord, type Solicitacao } from "../data/cadastros.modelos";

/** Solicitações de vínculo pendentes (D12): quem pediu, para qual jogador e com quais personagens. */
@Component({
  selector: "app-tabela-solicitacoes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, DatePipe, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="gestao-solicitacoes">
      <thead>
        <tr>
          <th scope="col">Discord</th>
          <th scope="col">Jogador</th>
          <th scope="col">Personagens novos</th>
          <th scope="col">Enviada</th>
          <th scope="col"><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        @for (s of solicitacoes(); track s.id) {
          <tr>
            <td>{{ discord(s.usuario) }}</td>
            <td>
              @if (s.jogador; as j) {
                {{ j.apelido }} <span class="meta">(existente: {{ nomes(j.personagens) }})</span>
              } @else {
                {{ s.apelidoProposto }} <span class="meta">(novo)</span>
              }
            </td>
            <td>{{ s.personagensNovos.join(", ") || "—" }}</td>
            <td>{{ s.criadaEm | date: "dd/MM HH:mm" }}</td>
            <td>
              <span class="acoes">
                <button
                  uiBotao
                  variante="principal"
                  tamanho="p"
                  type="button"
                  [attr.aria-label]="'Aprovar o vínculo de ' + discord(s.usuario)"
                  [carregando]="emAndamento() === s.id"
                  (click)="aprovar.emit(s)"
                >
                  Aprovar
                </button>
                <button
                  uiBotao
                  tamanho="p"
                  type="button"
                  [attr.aria-label]="'Rejeitar o vínculo de ' + discord(s.usuario)"
                  (click)="rejeitar.emit(s)"
                >
                  Rejeitar
                </button>
              </span>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .meta {
      color: var(--texto-suave);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class TabelaSolicitacoesComponent {
  readonly solicitacoes = input.required<readonly Solicitacao[]>();
  /** Solicitação sendo aprovada agora. */
  readonly emAndamento = input<string | null>(null);
  readonly aprovar = output<Solicitacao>();
  /** Pede o motivo (a página abre o painel). */
  readonly rejeitar = output<Solicitacao>();

  protected readonly discord = nomeDiscord;

  protected nomes(personagens: readonly { nome: string }[]): string {
    return personagens.map((p) => p.nome).join(", ") || "sem personagens";
  }
}
