import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Acao } from "../../../core/acao";
import { mensagemDeErro } from "../../../core/modelos";
import type { Instancia, ReferenciaInstancia } from "../../../shared/dominio/instancias";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { CartaoInstanciaComponent } from "../componentes/cartao-instancia.component";
import { FormularioInstanciaComponent } from "../componentes/formulario-instancia.component";
import { GestaoApi } from "../data/gestao.api";
import { corpoNovaInstancia, type NovaInstancia, referenciasLivres } from "../data/instancia.modelos";
import type { EncontroEditavel } from "../data/versao-instancia";

/** Gestão → Instâncias (D43): as que o grupo faz, cada uma com encontros e funções próprios. */
@Component({
  selector: "app-instancias-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CartaoInstanciaComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioInstanciaComponent,
    PaginaComponent,
    PainelLateralComponent,
  ],
  template: `
    <ui-pagina
      titulo="Instâncias"
      subtitulo="Onde o grupo pontua: cada uma com os próprios encontros, funções e ranks."
    >
      <button uiBotao variante="principal" type="button" (click)="abrirCadastro()">Nova instância</button>
      <ui-como-funciona>
        <p>
          Pontos de uma participação = B × peso do rank da função × multiplicador do encontro × status ×
          fração. B, o peso dos ranks e o status são os Parâmetros (iguais para todas); o encontro (chefe ou
          modo) e as funções com seus ranks são de cada instância.
        </p>
        <p>
          A instância nasce inativa e sem funções. Cadastre as funções e os ranks numa versão nova e ative: só
          então ela aparece no registro de runs. Mudar algo sempre cria outra versão, e as runs antigas mantêm
          a delas.
        </p>
      </ui-como-funciona>
      <ui-estado
        [valor]="estado()"
        formatoCarregando="cartoes"
        mensagemVazio="Nenhuma instância cadastrada ainda. Cadastre a primeira."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-lista>
          <ul class="grade" data-testid="gestao-instancias">
            @for (i of lista; track i.id) {
              <li><app-cartao-instancia [instancia]="i" /></li>
            }
          </ul>
        </ng-template>
      </ui-estado>
      <ui-painel-lateral titulo="Nova instância" [aberto]="cadastrando()" (fechar)="cadastrando.set(false)">
        <!-- Recriado a cada abertura: o cadastro começa vazio. -->
        @if (cadastrando()) {
          <app-formulario-instancia
            [referencias]="livres()"
            [enviando]="enviando()"
            (enviar)="criar($event)"
          />
        }
      </ui-painel-lateral>
    </ui-pagina>
  `,
  styles: `
    .grade {
      display: grid;
      gap: var(--esp-4);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class InstanciasPage {
  private readonly api = inject(GestaoApi);
  private readonly acao = inject(Acao);
  private readonly router = inject(Router);

  protected readonly estado = signal<Carregavel<Instancia[]>>(carregando());
  protected readonly referencia = signal<ReferenciaInstancia[]>([]);
  protected readonly cadastrando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly livres = computed(() => {
    const e = this.estado();
    return referenciasLivres(e.estado === "pronto" ? e.dados : [], this.referencia());
  });

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.instancias()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** Abre o cadastro; a lista da browiki é buscada na primeira vez (sem ela, o cadastro é manual). */
  protected async abrirCadastro(): Promise<void> {
    this.cadastrando.set(true);
    if (this.referencia().length > 0) return;
    try {
      this.referencia.set(await this.api.referencia());
    } catch {
      return;
    }
  }

  /** Instância criada: abre o detalhe dela, para cadastrar as funções. */
  protected async criar(r: {
    instancia: NovaInstancia;
    encontros: readonly EncontroEditavel[];
  }): Promise<void> {
    this.enviando.set(true);
    const resultado: { criada?: Instancia } = {};
    await this.acao.executar(async () => {
      resultado.criada = await this.api.criarInstancia(corpoNovaInstancia(r.instancia, r.encontros));
    }, "Instância cadastrada. Agora cadastre as funções e os ranks.");
    this.enviando.set(false);
    if (resultado.criada === undefined) return;
    this.cadastrando.set(false);
    await this.router.navigate(["/gestao/instancias", resultado.criada.id]);
  }
}
