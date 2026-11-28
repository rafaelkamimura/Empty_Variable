import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { Acao } from "../../../core/acao";
import { mensagemDeErro } from "../../../core/modelos";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ChipsFiltroComponent, type OpcaoChip } from "../../../shared/ui/chips-filtro/chips-filtro.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioItemComponent } from "../componentes/formulario-item.component";
import { FormularioLojaComponent } from "../componentes/formulario-loja.component";
import {
  type AlteracaoItem,
  TabelaItensComponent,
  type VisaoItens,
} from "../componentes/tabela-itens.component";
import { EstoqueApi } from "../data/estoque.api";
import {
  corpoNovoItem,
  itemAConferir,
  mudancasItem,
  mudancasLoja,
  type RascunhoItem,
  type RascunhoLoja,
} from "../data/itens.modelos";

type Painel = { tipo: "novo" } | { tipo: "editar" | "loja"; item: ItemCatalogo };

const TITULO_PAINEL: Record<Painel["tipo"], string> = {
  novo: "Novo item",
  editar: "Editar item",
  loja: "Item na loja",
};

const A_CONFERIR = "a-conferir";

/** Catálogo de itens (/admin/itens): o que cai nas runs e as regras de cada item na loja (D20–D26). */
@Component({
  selector: "app-itens-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    ChipsFiltroComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    PainelLateralComponent,
    VazioComponent,
    FormularioItemComponent,
    FormularioLojaComponent,
    TabelaItensComponent,
  ],
  templateUrl: "./itens.page.html",
  styles: `
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-3) var(--esp-5);
    }
  `,
})
export class ItensPage {
  private readonly api = inject(EstoqueApi);
  private readonly acao = inject(Acao);
  protected readonly estado = signal<Carregavel<ItemCatalogo[]>>(carregando());
  /** paineis §5: a tabela larga virou duas visões, uma por assunto. */
  protected readonly visao = signal<VisaoItens>("catalogo");
  protected readonly opcoesVisao: readonly OpcaoChip[] = [
    { valor: "catalogo", rotulo: "Catálogo" },
    { valor: "loja", rotulo: "Loja" },
  ];
  protected readonly filtros = signal<readonly string[]>([]);
  protected readonly opcoesFiltro = computed<readonly OpcaoChip[]>(() => {
    const e = this.estado();
    const total = e.estado === "pronto" ? e.dados.filter(itemAConferir).length : undefined;
    return [{ valor: A_CONFERIR, rotulo: "A conferir", contagem: total }];
  });
  protected readonly painel = signal<Painel | null>(null);
  protected readonly itemDoPainel = computed(() => {
    const p = this.painel();
    return p === null || p.tipo === "novo" ? null : p.item;
  });
  protected readonly tituloPainel = computed(() => TITULO_PAINEL[this.painel()?.tipo ?? "novo"]);
  protected readonly enviando = signal(false);
  protected readonly salvando = signal<string | null>(null);

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.itens()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected visiveis(itens: readonly ItemCatalogo[]): readonly ItemCatalogo[] {
    return this.filtros().includes(A_CONFERIR) ? itens.filter(itemAConferir) : itens;
  }

  protected mudarVisao(valor: string): void {
    this.visao.set(valor === "loja" ? "loja" : "catalogo");
  }

  protected async alterar({ item, dados }: AlteracaoItem): Promise<void> {
    this.salvando.set(item.id);
    await this.acao.executar(() => this.api.alterarItem(item.id, dados), "Item atualizado.");
    this.salvando.set(null);
    await this.carregar();
  }

  protected cadastrar(r: RascunhoItem): Promise<void> {
    return this.salvar(() => this.api.criarItem(corpoNovoItem(r)), "Item cadastrado.");
  }

  protected editar(item: ItemCatalogo, r: RascunhoItem): Promise<void> {
    const dados = mudancasItem(item, r);
    return this.salvar(
      async () => (Object.keys(dados).length === 0 ? undefined : this.api.alterarItem(item.id, dados)),
      "Item atualizado.",
    );
  }

  /** D21: o preço vira uma versão nova; reserva e limite vão no PATCH do item. Só o que mudou. */
  protected configurarLoja(item: ItemCatalogo, r: RascunhoLoja): Promise<void> {
    const { preco, item: dados } = mudancasLoja(item, r);
    return this.salvar(async () => {
      if (preco !== undefined) await this.api.definirPreco(item.id, preco);
      if (Object.keys(dados).length > 0) await this.api.alterarItem(item.id, dados);
    }, "Regras da loja salvas.");
  }

  private async salvar(enviar: () => Promise<unknown>, sucesso: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(enviar, sucesso);
    this.enviando.set(false);
    if (ok) this.painel.set(null);
    await this.carregar();
  }
}
