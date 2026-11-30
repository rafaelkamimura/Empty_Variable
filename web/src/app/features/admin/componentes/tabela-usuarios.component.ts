import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { bloqueioPapel, PAPEIS, ROTULO_PAPEL, type UsuarioSistema } from "../data/usuarios.modelos";

/** Usuários do sistema com o papel de cada um; quem pode ser trocado ganha um select. */
@Component({
  selector: "app-tabela-usuarios",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CampoControleDirective, DatePipe, TabelaDirective],
  template: `
    <table uiTabela padrao data-testid="admin-usuarios">
      <thead>
        <tr>
          <th scope="col">Usuário</th>
          <th scope="col">Jogador</th>
          <th scope="col">Último acesso</th>
          <th scope="col">Papel</th>
        </tr>
      </thead>
      <tbody>
        @for (u of usuarios(); track u.id) {
          <tr [class.inativo]="!u.ativo">
            <td>
              <strong>{{ u.globalName ?? u.discordUsername }}</strong>
              <div class="meta">{{ u.discordUsername }}{{ u.ativo ? "" : " · desativado" }}</div>
            </td>
            <td>{{ u.jogador?.apelido ?? "sem vínculo" }}</td>
            <td>{{ u.ultimoLogin ? (u.ultimoLogin | date: "dd/MM/yyyy HH:mm") : "—" }}</td>
            <td>
              @if (bloqueio(u); as motivo) {
                {{ rotulo[u.papel] }}
                <div class="meta">{{ motivo }}</div>
              } @else {
                <ui-campo class="papel" [rotulo]="'Papel de ' + u.discordUsername" rotuloOculto>
                  <select uiCampo [value]="u.papel" (change)="escolher(u, $event)">
                    @for (p of papeis; track p) {
                      <option [value]="p" [selected]="p === u.papel">{{ rotulo[p] }}</option>
                    }
                  </select>
                </ui-campo>
              }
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
    .papel {
      display: block;
      max-width: 12rem;
    }
    .inativo {
      color: var(--texto-suave);
    }
  `,
})
export class TabelaUsuariosComponent {
  readonly usuarios = input.required<readonly UsuarioSistema[]>();
  /** Id do usuário logado: não muda o próprio papel. */
  readonly eu = input<string | undefined>(undefined);
  /** `desfazer` volta o select ao papel atual (troca não confirmada ou com erro). */
  readonly mudar = output<{ usuario: UsuarioSistema; papel: string; desfazer: () => void }>();

  protected readonly papeis = PAPEIS;
  protected readonly rotulo = ROTULO_PAPEL;
  protected escolher(usuario: UsuarioSistema, evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    this.mudar.emit({ usuario, papel: select.value, desfazer: () => (select.value = usuario.papel) });
  }
  protected bloqueio(u: UsuarioSistema): string | null {
    return bloqueioPapel(u, this.eu());
  }
}
