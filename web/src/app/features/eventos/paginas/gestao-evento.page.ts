import { DatePipe } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/erro";
import type { ComAlteracaoNaoSalva } from "../../../core/sair-sem-salvar.guard";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import type { OpcoesConfirmacao } from "../../../shared/ui/confirmacao/confirmacao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { valorDoEvento } from "../../../shared/utils/evento";
import { ConteudoEventoComponent } from "../componentes/conteudo-evento.component";
import { EditorCabecalhoEventoComponent } from "../componentes/editor-cabecalho-evento.component";
import { EditorSecaoEventoComponent } from "../componentes/editor-secao-evento.component";
import { EventosApi } from "../data/eventos.api";
import {
  alterado,
  BLOCOS,
  type ConteudoEditavel,
  conteudoNovo,
  type Evento,
  MAX_SECOES,
  movido,
  paraConteudo,
  paraEdicao,
  pendenciasDoCabecalho,
  type SecaoEditavel,
  secaoNova,
  TIPOS_SECAO,
  type TipoSecao,
} from "../data/eventos.modelos";

type Envio = "salvar" | "publicar" | "despublicar" | "excluir";

/**
 * Editor de evento da gestão (/gestao/eventos/novo e /gestao/eventos/:id): cabeçalho, destaques e
 * seções em blocos, com pré-visualização. Salvar manda o conteúdo inteiro; publicar e voltar para
 * rascunho mudam só quem vê a página.
 */
@Component({
  selector: "app-gestao-evento-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    AvisoComponent,
    BadgeComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    CartaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    ConteudoEventoComponent,
    EditorCabecalhoEventoComponent,
    EditorSecaoEventoComponent,
  ],
  templateUrl: "./gestao-evento.page.html",
  styleUrl: "./gestao-evento.page.scss",
})
export class GestaoEventoPage implements ComAlteracaoNaoSalva {
  private readonly api = inject(EventosApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Parâmetro da rota; ausente em /gestao/eventos/novo. */
  readonly id = input<string>();

  protected readonly carga = signal<Carregavel<true>>(carregando());
  /** O evento como está no servidor (null enquanto ainda não foi criado). */
  protected readonly salvo = signal<Evento | null>(null);
  /** Cópia em edição; só vai para a API ao salvar. */
  protected readonly rascunho = signal<ConteudoEditavel | null>(null);
  protected readonly previa = signal(false);
  protected readonly tentou = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly enviando = signal<Envio | null>(null);
  protected readonly tipoNovo = signal<TipoSecao>("passos");

  protected readonly blocos = BLOCOS;
  protected readonly tipos = TIPOS_SECAO;
  protected readonly maximoSecoes = MAX_SECOES;
  protected readonly nunca = (): boolean => false;
  protected readonly tipo = (evento: Event): TipoSecao => valorDoEvento(evento) as TipoSecao;

  protected readonly conteudo = computed(() => paraConteudo(this.rascunho() ?? conteudoNovo()));
  protected readonly pendencias = computed(() => pendenciasDoCabecalho(this.rascunho() ?? conteudoNovo()));
  /** Conteúdo como foi carregado ou salvo, para saber se há alteração por salvar. */
  private readonly base = signal("");
  /** Depois de excluir não há mais o que salvar: a guarda de saída não deve perguntar. */
  private readonly excluido = signal(false);
  readonly alterado = computed(
    () => !this.excluido() && this.rascunho() !== null && JSON.stringify(this.conteudo()) !== this.base(),
  );

  constructor() {
    effect(() => void this.carregar(this.id()));
  }

  confirmacaoDeSaida(): OpcoesConfirmacao {
    return {
      titulo: "Sair sem salvar?",
      descricao: "As mudanças neste evento serão perdidas.",
      confirmar: "Descartar mudanças",
      perigo: true,
    };
  }

  async carregar(id: string | undefined): Promise<void> {
    this.carga.set(carregando());
    this.erro.set(null);
    if (id === undefined) {
      this.salvo.set(null);
      this.editar(conteudoNovo());
      this.carga.set(pronto(true));
      return;
    }
    try {
      this.aplicar(await this.api.paraEditar(id));
      this.carga.set(pronto(true));
    } catch (e) {
      this.carga.set(comErro(mensagemDeErro(e)));
    }
  }

  private aplicar(evento: Evento): void {
    this.salvo.set(evento);
    this.editar(paraEdicao(evento));
  }

  private editar(edicao: ConteudoEditavel): void {
    this.rascunho.set(edicao);
    this.base.set(JSON.stringify(paraConteudo(edicao)));
    this.tentou.set(false);
  }

  private mudar(parte: Partial<ConteudoEditavel>): void {
    this.rascunho.update((r) => (r ? { ...r, ...parte } : r));
  }

  private secoes(): readonly SecaoEditavel[] {
    return this.rascunho()?.secoes ?? [];
  }

  protected mudarSecao(i: number, secao: SecaoEditavel): void {
    this.mudar({ secoes: alterado(this.secoes(), i, secao) });
  }

  protected moverSecao(i: number, direcao: -1 | 1): void {
    this.mudar({ secoes: movido(this.secoes(), i, direcao) });
  }

  protected adicionarSecao(): void {
    this.mudar({ secoes: [...this.secoes(), secaoNova(this.tipoNovo())] });
    focarDepois(this.injector, () => primeiroControle(this.cartoesDeSecao().at(-1)));
  }

  protected removerSecao(i: number): void {
    this.mudar({ secoes: this.secoes().filter((_, n) => n !== i) });
    focarAposRemover(
      this.injector,
      () => this.cartoesDeSecao(),
      i,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar-secao]"),
    );
  }

  private cartoesDeSecao(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-secao]"));
  }

  /** Salva o conteúdo; `publicado` muda a visibilidade (sem ele, fica como está). */
  protected async salvar(publicado?: boolean): Promise<void> {
    if (!this.rascunho() || this.enviando()) return;
    this.tentou.set(true);
    if (this.pendencias().titulo) {
      this.previa.set(false);
      focarDepois(this.injector, () => this.host.querySelector<HTMLElement>("[data-campo=titulo]"));
      return;
    }
    const atual = this.salvo();
    const corpo = { ...this.conteudo(), ...(publicado === undefined ? {} : { publicado }) };
    this.erro.set(null);
    this.enviando.set(publicado === undefined ? "salvar" : publicado ? "publicar" : "despublicar");
    try {
      if (atual === null) {
        const criado = await this.api.criar(corpo);
        this.aplicar(criado);
        this.acao.avisar(criado.publicadoEm ? "Evento publicado." : "Rascunho salvo.");
        await this.router.navigate(["/gestao/eventos", criado.id], { replaceUrl: true });
        return;
      }
      this.aplicar(await this.api.salvar(atual.id, { ...corpo, versao: atual.atualizadoEm }));
      this.acao.avisar(
        publicado === true
          ? "Evento publicado."
          : publicado === false
            ? "Evento voltou para rascunho."
            : "Evento salvo.",
      );
    } catch (e) {
      // O snackbar some em 4 s: o erro fica na tela até a próxima tentativa (§7).
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(null);
    }
  }

  protected async excluir(): Promise<void> {
    const atual = this.salvo();
    if (atual === null || this.enviando()) return;
    const confirmou = await this.confirmacao.perguntar({
      titulo: "Excluir o evento?",
      descricao: `A página “${atual.titulo}” deixa de existir para todos. Não dá para desfazer.`,
      confirmar: "Excluir evento",
      perigo: true,
    });
    if (!confirmou) return;
    this.erro.set(null);
    this.enviando.set("excluir");
    try {
      await this.api.excluir(atual.id);
      this.excluido.set(true);
      this.acao.avisar("Evento excluído.");
      await this.router.navigateByUrl("/eventos");
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(null);
    }
  }
}
