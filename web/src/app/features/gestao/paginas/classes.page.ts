import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Acao } from "../../../core/acao";
import { mensagemDeErro } from "../../../core/modelos";
import type { Classe } from "../../../shared/dominio/cadastros";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioClasseComponent } from "../componentes/formulario-classe.component";
import { FormularioTextoComponent } from "../../../shared/ui/formulario-texto/formulario-texto.component";
import { corpoApelido, corpoNovaClasse, type RascunhoClasse } from "../data/cadastros.modelos";
import { GestaoApi } from "../data/gestao.api";

type Painel = { tipo: "nova" } | { tipo: "apelido"; classe: Classe };

/**
 * US-01: classes do jogo (globais). Desde o Épico IV (D45), as funções e os ranks de cada classe são
 * de cada instância e versionados: ficam em Gestão → Instâncias.
 */
@Component({
  selector: "app-classes-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    BotaoComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioClasseComponent,
    FormularioTextoComponent,
    PaginaComponent,
    PainelLateralComponent,
    RouterLink,
    TabelaDirective,
  ],
  templateUrl: "./classes.page.html",
  styles: `
    .inativa td:not(:last-child) {
      color: var(--texto-suave);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class ClassesPage {
  private readonly api = inject(GestaoApi);
  private readonly acao = inject(Acao);

  protected readonly estado = signal<Carregavel<Classe[]>>(carregando());
  protected readonly painel = signal<Painel | null>(null);
  protected readonly enviando = signal(false);
  protected readonly alternando = signal<string | null>(null);
  protected readonly classeDoPainel = computed(() => {
    const p = this.painel();
    return p?.tipo === "apelido" ? p.classe : null;
  });
  protected readonly tituloPainel = computed(() => {
    const c = this.classeDoPainel();
    return c === null ? "Nova classe" : `Apelido de ${c.nomeOficial}`;
  });

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.classes()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected criar(r: RascunhoClasse): Promise<void> {
    return this.salvar(() => this.api.criarClasse(corpoNovaClasse(r)), "Classe cadastrada.");
  }

  protected renomear(c: Classe, apelido: string): Promise<void> {
    return this.salvar(() => this.api.alterarClasse(c.id, corpoApelido(apelido)), "Apelido atualizado.");
  }

  protected async alternarAtiva(c: Classe): Promise<void> {
    this.alternando.set(c.id);
    await this.acao.executar(
      () => this.api.alterarClasse(c.id, { ativa: !c.ativa }),
      c.ativa ? "Classe desativada." : "Classe reativada.",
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
