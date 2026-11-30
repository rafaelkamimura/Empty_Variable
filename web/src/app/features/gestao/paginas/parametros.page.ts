import { DatePipe, DecimalPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { MatTabsModule } from "@angular/material/tabs";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import type { ParametrosApi, VersaoParametros } from "../../../shared/dominio/cadastros";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioParametrosComponent } from "../componentes/formulario-parametros.component";
import { GestaoApi } from "../data/gestao.api";
import { GRUPOS_PARAMETROS, textoParametro } from "../data/parametros.modelos";

/**
 * US-02: versão vigente, histórico e criação de nova versão (nunca edita uma versão existente).
 * paineis §5: abas Vigente e Histórico; a nova versão abre no painel lateral, com a prévia.
 */
@Component({
  selector: "app-parametros-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    MatTabsModule,
    BotaoComponent,
    CartaoComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioParametrosComponent,
    PaginaComponent,
    PainelLateralComponent,
    TabelaDirective,
  ],
  templateUrl: "./parametros.page.html",
  styleUrl: "./parametros.page.scss",
})
export class ParametrosPage {
  private readonly api = inject(GestaoApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly estado = signal<Carregavel<VersaoParametros[]>>(carregando());
  protected readonly editando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly grupos = GRUPOS_PARAMETROS;
  protected readonly texto = textoParametro;
  protected readonly semVersoes = (h: VersaoParametros[]) => h.length === 0;

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.parametros()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** A versão nova vale para as runs registradas depois dela; confirma antes de criar. */
  protected async criar(vigente: VersaoParametros, corpo: ParametrosApi): Promise<void> {
    const proxima = vigente.versao + 1;
    const criar = await this.confirmacao.perguntar({
      titulo: `Criar a versão v${proxima} dos parâmetros?`,
      descricao: "Ela passa a valer para as próximas runs; as runs já registradas mantêm os pontos delas.",
      confirmar: `Criar v${proxima}`,
    });
    if (!criar) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(() => this.api.criarParametros(corpo), `Versão v${proxima} criada.`);
    this.enviando.set(false);
    if (ok) this.editando.set(false);
    await this.carregar();
  }
}
