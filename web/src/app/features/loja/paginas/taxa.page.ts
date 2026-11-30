import { DatePipe } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
} from "@angular/core";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { numeroDoEvento } from "../../../shared/utils/evento";
import { CAMPO_TAXA, pendenciasTaxa, taxaParaBp, textoTaxa } from "../data/admin-loja.modelos";
import { LojaApi } from "../data/loja.api";
import type { VersaoConfigLoja } from "../data/loja.modelos";

/** D22: taxa retida das vendas consignadas. Saiu de Parâmetros para a Administração (paineis §3). */
@Component({
  selector: "app-taxa-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    ComoFuncionaComponent,
    DatePipe,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    TabelaDirective,
  ],
  templateUrl: "./taxa.page.html",
  styles: `
    .vigente {
      margin: 0;
    }
    .formulario {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: var(--esp-2) var(--esp-3);
    }
    .formulario ui-campo {
      flex: 0 1 14rem;
    }
  `,
})
export class TaxaPage {
  private readonly api = inject(LojaApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly estado = signal<Carregavel<VersaoConfigLoja[]>>(carregando());
  protected readonly semVersoes = (h: VersaoConfigLoja[]) => h.length === 0;
  protected readonly campo = CAMPO_TAXA;
  protected readonly texto = textoTaxa;
  protected readonly numero = numeroDoEvento;
  protected readonly novaTaxa = signal<number | null>(null);
  protected readonly enviando = signal(false);
  private readonly vigenteBp = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" ? (e.dados[0]?.taxaConsignacaoBp ?? null) : null;
  });
  private readonly pend = computed(() => pendenciasTaxa(this.novaTaxa(), this.vigenteBp()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      this.estado.set(pronto(await this.api.taxas()));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** A versão nova vale para as próximas compras; as antigas guardam a taxa da época. */
  protected async salvar(): Promise<void> {
    const bp = taxaParaBp(this.novaTaxa());
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector) || bp === null) return;
    const criar = await this.confirmacao.perguntar({
      titulo: `Mudar a taxa para ${textoTaxa(bp)}?`,
      descricao: "A taxa nova vale para as compras feitas daqui em diante.",
      confirmar: "Criar nova versão",
    });
    if (!criar) return;
    this.enviando.set(true);
    const ok = await this.acao.executar(() => this.api.criarTaxa(bp), "Taxa da loja atualizada.");
    this.enviando.set(false);
    if (ok) {
      this.novaTaxa.set(null);
      this.validacao.limpar();
    }
    await this.carregar();
  }
}
