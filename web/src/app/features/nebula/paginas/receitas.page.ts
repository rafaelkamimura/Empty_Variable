import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { ChipsFiltroComponent, type OpcaoChip } from "../../../shared/ui/chips-filtro/chips-filtro.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { type AcaoReceita, CartaoReceitaComponent } from "../componentes/cartao-receita.component";
import { FormularioComponentesComponent } from "../componentes/formulario-componentes.component";
import { FormularioPrecoReceitaComponent } from "../componentes/formulario-preco-receita.component";
import { NebulaApi } from "../data/nebula.api";
import type { Receita } from "../data/nebula.modelos";
import {
  type corpoComponentes,
  corpoLimite,
  corpoPreco,
  type RascunhoLimite,
  type RascunhoPreco,
} from "../data/receitas.modelos";

interface DadosReceitas {
  readonly receitas: Receita[];
  readonly itens: ItemCatalogo[];
}

type Painel = { tipo: "preco" | "limite" | "componentes"; receita: Receita };

const TITULO: Record<Painel["tipo"], string> = {
  preco: "Preço de",
  limite: "Limite de",
  componentes: "Componentes de",
};

const SO_A_VALIDAR = "a-validar";

/**
 * US-16 (T-42): receitas da Nebula. As da fonte entram "a validar": o gestor confere com o jogo,
 * ajusta os componentes se preciso, define os dois preços (D32) e ativa. Limite opcional (D35).
 */
@Component({
  selector: "app-receitas-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CartaoReceitaComponent,
    ChipsFiltroComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioComponentesComponent,
    FormularioPrecoReceitaComponent,
    PaginaComponent,
    PainelLateralComponent,
    VazioComponent,
  ],
  templateUrl: "./receitas.page.html",
  styles: `
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-3) var(--esp-5);
    }
    .lista {
      display: grid;
      gap: var(--esp-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class ReceitasPage {
  private readonly api = inject(NebulaApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly estado = signal<Carregavel<DadosReceitas>>(carregando());
  /** paineis §5: as Nebulosas (solicitáveis) e as peças Astrais (só ingrediente) em visões separadas. */
  protected readonly visao = signal<"nebulosas" | "pecas">("nebulosas");
  protected readonly filtros = signal<readonly string[]>([]);
  protected readonly painel = signal<Painel | null>(null);
  protected readonly enviando = signal(false);
  protected readonly alternando = signal<string | null>(null);
  private readonly receitas = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" ? e.dados.receitas : [];
  });
  protected readonly opcoesVisao = computed<readonly OpcaoChip[]>(() => [
    {
      valor: "nebulosas",
      rotulo: "Nebulosas",
      contagem: this.receitas().filter((r) => r.solicitavel).length,
    },
    {
      valor: "pecas",
      rotulo: "Peças Astrais",
      contagem: this.receitas().filter((r) => !r.solicitavel).length,
    },
  ]);
  protected readonly opcoesFiltro: readonly OpcaoChip[] = [{ valor: SO_A_VALIDAR, rotulo: "Só a validar" }];
  protected readonly visiveis = computed(() => {
    const soAValidar = this.filtros().includes(SO_A_VALIDAR);
    return this.receitas().filter(
      (r) => r.solicitavel === (this.visao() === "nebulosas") && (!soAValidar || !r.ativa),
    );
  });
  protected readonly tituloPainel = computed(() => {
    const p = this.painel();
    return p === null ? "" : `${TITULO[p.tipo]} ${p.receita.nome}`;
  });

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      const [receitas, itens] = await Promise.all([this.api.receitas(), this.api.itens()]);
      this.estado.set(pronto({ receitas, itens }));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected mudarVisao(valor: string): void {
    this.visao.set(valor === "pecas" ? "pecas" : "nebulosas");
  }

  protected agir(receita: Receita, acao: AcaoReceita): void {
    if (acao === "ativar") void this.alternarAtiva(receita);
    else this.painel.set({ tipo: acao, receita });
  }

  protected salvarComponentes(r: Receita, corpo: ReturnType<typeof corpoComponentes>): Promise<void> {
    return this.salvar(() => this.api.salvarComponentes(r.id, corpo), "Componentes atualizados.");
  }

  protected definirPreco(r: Receita, p: RascunhoPreco): Promise<void> {
    return this.salvar(() => this.api.definirPreco(r.id, corpoPreco(p)), "Nova versão de preço criada.");
  }

  protected definirLimite(r: Receita, l: RascunhoLimite): Promise<void> {
    return this.salvar(() => this.api.alterarReceita(r.id, corpoLimite(l)), "Limite atualizado.");
  }

  /** Ativar abre a receita aos membros: confirma antes que ela foi conferida no jogo. */
  private async alternarAtiva(r: Receita): Promise<void> {
    if (!r.ativa) {
      const ativar = await this.confirmacao.perguntar({
        titulo: `Ativar ${r.nome}?`,
        descricao:
          "Confirme que a receita foi conferida no jogo. Com preço, ela passa a aparecer para os membros.",
        confirmar: "Ativar",
      });
      if (!ativar) return;
    }
    this.alternando.set(r.id);
    await this.acao.executar(
      () => this.api.alterarReceita(r.id, { ativa: !r.ativa }),
      r.ativa ? "Receita desativada." : "Receita ativada.",
    );
    this.alternando.set(null);
    await this.carregar();
  }

  private async salvar(enviar: () => Promise<unknown>, sucesso: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(enviar, sucesso);
    this.enviando.set(false);
    if (ok) this.painel.set(null);
    await this.carregar();
  }
}
