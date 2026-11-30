import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { Acao } from "../../../core/acao";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { TabelaUsuariosComponent } from "../componentes/tabela-usuarios.component";
import { AdminApi } from "../data/admin.api";
import {
  contagemPorPapel,
  PAPEIS,
  papelDe,
  ROTULO_PAPEL,
  type UsuarioSistema,
} from "../data/usuarios.modelos";

/** D38: o admin define quem é gestor (ou admin). Cada troca fica na auditoria. */
@Component({
  selector: "app-usuarios-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    TabelaUsuariosComponent,
  ],
  template: `
    <ui-pagina titulo="Usuários" subtitulo="Quem já entrou com o Discord e o papel de cada um.">
      <ui-como-funciona>
        <p>
          O gestor cuida dos pontos, das runs, dos jogadores e das receitas; o administrador também mexe no
          estoque e na loja. Toda troca de papel fica registrada na auditoria.
        </p>
      </ui-como-funciona>
      <ui-estado
        [valor]="estado()"
        formatoCarregando="tabela"
        mensagemVazio="Ninguém entrou ainda."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-usuarios>
          <ul class="contagem" aria-label="Usuários por papel" data-testid="admin-contagem-papeis">
            @for (p of papeis; track p) {
              <li>
                <ui-badge tom="neutro">{{ rotulo[p] }}: {{ contagem()[p] }}</ui-badge>
              </li>
            }
          </ul>
          <app-tabela-usuarios
            [usuarios]="usuarios"
            [eu]="eu()"
            (mudar)="mudar($event.usuario, $event.papel, $event.desfazer)"
          />
        </ng-template>
      </ui-estado>
    </ui-pagina>
  `,
  styles: `
    .contagem {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class UsuariosPage {
  private readonly api = inject(AdminApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);
  private readonly auth = inject(AuthService);

  protected readonly papeis = PAPEIS;
  protected readonly rotulo = ROTULO_PAPEL;
  protected readonly estado = signal<Carregavel<UsuarioSistema[]>>(carregando());
  protected readonly eu = computed(() => this.auth.usuario()?.id);
  protected readonly contagem = computed(() => {
    const e = this.estado();
    return contagemPorPapel(e.estado === "pronto" ? e.dados : []);
  });

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.usuarios()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** Dar ADMIN libera estoque e loja: pede confirmação. */
  protected async mudar(u: UsuarioSistema, valor: string, desfazer: () => void): Promise<void> {
    const papel = papelDe(valor);
    if (papel === null || papel === u.papel) return desfazer();
    if (papel === "ADMIN") {
      const dar = await this.confirmacao.perguntar({
        titulo: `Tornar ${u.discordUsername} administrador?`,
        descricao: "O administrador tem acesso total: estoque, loja e usuários.",
        confirmar: "Tornar administrador",
        perigo: true,
      });
      if (!dar) return desfazer();
    }
    const ok = await this.acao.executar(
      () => this.api.alterarPapel(u.id, papel),
      `${u.discordUsername} agora é ${ROTULO_PAPEL[papel].toLowerCase()}.`,
    );
    if (!ok) desfazer();
    await this.carregar();
  }
}
