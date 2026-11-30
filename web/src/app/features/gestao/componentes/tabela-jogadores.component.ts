import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Jogador, nomeDiscord, type PersonagemResumo } from "../data/cadastros.modelos";

/** Jogadores, o vínculo com o Discord e os personagens de cada um (ativos e inativos). */
@Component({
  selector: "app-tabela-jogadores",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="gestao-jogadores">
      <thead>
        <tr>
          <th scope="col">Apelido</th>
          <th scope="col">Discord</th>
          <th scope="col">Personagens</th>
          <th scope="col"><span class="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        @for (j of jogadores(); track j.id) {
          <tr>
            <td>{{ j.apelido }}</td>
            <td>{{ j.usuario ? discord(j.usuario) : "sem vínculo" }}</td>
            <td>
              <ul class="personagens">
                @for (p of j.personagens; track p.id) {
                  <li [class.inativo]="!p.ativo">
                    <span>{{ p.nome }}{{ p.ativo ? "" : " (inativo)" }}</span>
                    <button
                      uiBotao
                      variante="fantasma"
                      tamanho="p"
                      type="button"
                      [attr.aria-label]="(p.ativo ? 'Desativar ' : 'Reativar ') + p.nome"
                      [carregando]="alternando() === p.id"
                      (click)="alternar.emit(p)"
                    >
                      {{ p.ativo ? "Desativar" : "Reativar" }}
                    </button>
                  </li>
                } @empty {
                  <li class="inativo">Sem personagens</li>
                }
              </ul>
            </td>
            <td>
              <button
                uiBotao
                tamanho="p"
                type="button"
                [attr.aria-label]="'Adicionar personagem de ' + j.apelido"
                (click)="adicionar.emit(j)"
              >
                Adicionar personagem
              </button>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    .personagens {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-1) var(--esp-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .personagens li {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-1);
    }
    .inativo span,
    li.inativo {
      color: var(--texto-suave);
    }
  `,
})
export class TabelaJogadoresComponent {
  readonly jogadores = input.required<readonly Jogador[]>();
  /** Personagem sendo ativado ou desativado agora. */
  readonly alternando = input<string | null>(null);
  readonly alternar = output<PersonagemResumo>();
  readonly adicionar = output<Jogador>();

  protected readonly discord = nomeDiscord;
}
