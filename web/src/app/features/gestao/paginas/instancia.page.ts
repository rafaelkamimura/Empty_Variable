import { DatePipe } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { MatTabsModule } from "@angular/material/tabs";
import { RouterLink } from "@angular/router";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import type { Classe } from "../../../shared/dominio/cadastros";
import {
  type Instancia,
  ROTULO_DIFICULDADE,
  ROTULO_MODO,
  ROTULO_RETORNO,
  situacaoInstancia,
  textoMultiplicador,
  type VersaoHistorico,
} from "../../../shared/dominio/instancias";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioVersaoComponent } from "../componentes/formulario-versao.component";
import { GestaoApi } from "../data/gestao.api";
import { classesSemPadrao, pontosPrevia, tomDaSituacao } from "../data/instancia.modelos";
import { corpoVersao, type EncontroEditavel, type FuncaoEditavel } from "../data/versao-instancia";

interface DadosInstancia {
  readonly instancia: Instancia;
  readonly historico: VersaoHistorico[];
  readonly classes: Classe[];
}

/** Detalhe da instância (D44 a D46): encontros, funções e ranks e o histórico de versões. */
@Component({
  selector: "app-instancia-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatTabsModule,
    RouterLink,
    AvisoComponent,
    BadgeComponent,
    BotaoComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioVersaoComponent,
    PaginaComponent,
    PainelLateralComponent,
    TabelaDirective,
  ],
  templateUrl: "./instancia.page.html",
  styleUrl: "./instancia.page.scss",
})
export class InstanciaPage {
  /** Id da instância (rota /gestao/instancias/:id). */
  readonly id = input.required<string>();

  private readonly api = inject(GestaoApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly estado = signal<Carregavel<DadosInstancia>>(carregando());
  protected readonly editando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly alternando = signal(false);
  protected readonly rotuloRetorno = ROTULO_RETORNO;
  protected readonly rotuloModo = ROTULO_MODO;
  protected readonly rotuloDificuldade = ROTULO_DIFICULDADE;
  protected readonly multiplicador = textoMultiplicador;
  protected readonly situacao = situacaoInstancia;
  protected readonly tom = tomDaSituacao;
  protected readonly semPadrao = classesSemPadrao;
  protected readonly titulo = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" ? e.dados.instancia.nome : "Instância";
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.carregar(id));
    });
  }

  async carregar(id = this.id()): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      const [instancia, historico, classes] = await Promise.all([
        this.api.instancia(id),
        this.api.versoes(id),
        this.api.classes(id),
      ]);
      this.estado.set(pronto({ instancia, historico, classes }));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected previa(multiplicadorCentesimos: number): string {
    const pontos = pontosPrevia(5, multiplicadorCentesimos / 100);
    return pontos === null ? "—" : `${pontos} pts`;
  }

  /** D46: a versão nova vale para as próximas runs; confirma antes de criar. */
  protected async criarVersao(
    i: Instancia,
    v: { encontros: readonly EncontroEditavel[]; funcoes: readonly FuncaoEditavel[] },
  ): Promise<void> {
    const proxima = (i.vigente?.versao ?? 0) + 1;
    const criar = await this.confirmacao.perguntar({
      titulo: `Criar a versão v${proxima} de ${i.nome}?`,
      descricao:
        "Ela vale para as runs registradas daqui em diante; as runs antigas mantêm a versão e os pontos.",
      confirmar: `Criar v${proxima}`,
    });
    if (!criar) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(
      () => this.api.criarVersao(i.id, corpoVersao(v.encontros, v.funcoes)),
      `Versão v${proxima} criada.`,
    );
    this.enviando.set(false);
    if (ok) this.editando.set(false);
    await this.carregar(i.id);
  }

  protected async alternarAtiva(i: Instancia): Promise<void> {
    this.alternando.set(true);
    await this.acao.executar(
      () => this.api.alterarInstancia(i.id, { ativa: !i.ativa }),
      i.ativa ? "Instância desativada: ela some do registro de runs." : "Instância ativada.",
    );
    this.alternando.set(false);
    await this.carregar(i.id);
  }
}
