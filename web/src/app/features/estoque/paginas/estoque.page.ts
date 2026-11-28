import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from "@angular/core";
import { MatTabsModule } from "@angular/material/tabs";
import { Acao } from "../../../core/acao";
import { mensagemDeErro } from "../../../core/modelos";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioAjusteComponent } from "../componentes/formulario-ajuste.component";
import { FormularioEntradaComponent } from "../componentes/formulario-entrada.component";
import { FormularioPrecoComponent } from "../componentes/formulario-preco.component";
import { TabelaMovimentosComponent } from "../componentes/tabela-movimentos.component";
import { TabelaResumoComponent } from "../componentes/tabela-resumo.component";
import { EstoqueApi } from "../data/estoque.api";
import {
  corpoAjuste,
  corpoEntrada,
  type FiltroMovimentos,
  type LoteEstoque,
  type MovimentoEstoque,
  type OrigemEstoque,
  type RascunhoAjuste,
  type RascunhoEntrada,
  type ResumoItemEstoque,
  SEM_FILTRO,
} from "../data/estoque.modelos";

interface DadosEstoque {
  readonly resumo: ResumoItemEstoque[];
  readonly itens: ItemCatalogo[];
  readonly lotes: LoteEstoque[];
  readonly origens: OrigemEstoque[];
}

type Painel = "entrada" | "ajuste" | "preco";

/** Estoque do grupo (/admin/estoque): saldo por item, entradas, ajustes e histórico (US-09). */
@Component({
  selector: "app-estoque-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatTabsModule,
    BotaoComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    PainelLateralComponent,
    VazioComponent,
    FormularioAjusteComponent,
    FormularioEntradaComponent,
    FormularioPrecoComponent,
    TabelaMovimentosComponent,
    TabelaResumoComponent,
  ],
  templateUrl: "./estoque.page.html",
  styles: `
    .aba {
      display: grid;
      gap: var(--esp-3);
      padding-top: var(--esp-3);
    }
  `,
})
export class EstoquePage {
  private readonly api = inject(EstoqueApi);
  private readonly acao = inject(Acao);
  protected readonly estado = signal<Carregavel<DadosEstoque>>(carregando());
  protected readonly movimentos = signal<Carregavel<MovimentoEstoque[]>>(carregando());
  protected readonly filtro = signal<FiltroMovimentos>(SEM_FILTRO);
  /** paineis §5: criar e corrigir abrem no painel lateral; a página mostra o estoque. */
  protected readonly painel = signal<Painel | null>(null);
  protected readonly itemPreco = signal<ResumoItemEstoque | null>(null);
  protected readonly enviando = signal(false);
  protected readonly conferindo = signal(false);
  protected readonly nuncaVazio = (): boolean => false;
  /** Só a resposta do último pedido de movimentos vale (o filtro pode mudar no meio). */
  private versaoMovimentos = 0;

  constructor() {
    void this.carregar();
    effect(() => {
      const filtro = this.filtro();
      untracked(() => void this.carregarMovimentos(filtro));
    });
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      const [resumo, itens, lotes, origens] = await Promise.all([
        this.api.resumo(),
        this.api.itens(),
        this.api.lotes(),
        this.api.origens(),
      ]);
      this.estado.set(pronto({ resumo, itens, lotes, origens }));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  async carregarMovimentos(filtro = this.filtro()): Promise<void> {
    const versao = ++this.versaoMovimentos;
    if (this.movimentos().estado !== "pronto") this.movimentos.set(carregando());
    try {
      const lista = await this.api.movimentos(filtro);
      if (versao === this.versaoMovimentos) this.movimentos.set(pronto(lista));
    } catch (erro) {
      if (versao === this.versaoMovimentos) this.movimentos.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected abrir(painel: Painel): void {
    this.painel.set(painel);
  }

  protected abrirPreco(item: ResumoItemEstoque): void {
    this.itemPreco.set(item);
    this.painel.set("preco");
  }

  /** D20: o admin confirma no jogo que o item é negociável e sem vínculo; a lista de itens recarrega. */
  protected async conferir(item: ItemCatalogo): Promise<void> {
    this.conferindo.set(true);
    await this.acao.executar(async () => {
      await this.api.alterarItem(item.id, { negociavel: true, vinculadoConta: false });
      const itens = await this.api.itens();
      this.estado.update((e) => (e.estado === "pronto" ? pronto({ ...e.dados, itens }) : e));
    }, "Conferência do item registrada.");
    this.conferindo.set(false);
  }

  protected entrar(r: RascunhoEntrada): Promise<void> {
    return this.salvar(() => this.api.entrada(corpoEntrada(r)), "Entrada registrada.");
  }

  protected ajustar(r: RascunhoAjuste): Promise<void> {
    return this.salvar(() => this.api.ajuste(corpoAjuste(r)), "Ajuste registrado.");
  }

  protected precificar(item: ResumoItemEstoque, preco: number): Promise<void> {
    return this.salvar(() => this.api.definirPreco(item.itemId, preco), "Preço de venda salvo.");
  }

  /** Envia; deu certo, fecha o painel. Recarrega o estoque e o histórico em qualquer caso. */
  private async salvar(enviar: () => Promise<unknown>, sucesso: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(enviar, sucesso);
    this.enviando.set(false);
    if (ok) this.painel.set(null);
    await Promise.all([this.carregar(), this.carregarMovimentos()]);
  }
}
