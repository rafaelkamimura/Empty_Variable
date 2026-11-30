import { DOCUMENT } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/erro";
import { type PersonagemResumo } from "../../../shared/dominio/vinculo";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { AlvoSimuladorComponent } from "../componentes/alvo-simulador.component";
import { FichaSimuladorComponent } from "../componentes/ficha-simulador.component";
import { LinkSimuladorComponent } from "../componentes/link-simulador.component";
import { QuadroSimuladorComponent } from "../componentes/quadro-simulador.component";
import { ArmazenamentoSimulador } from "../data/armazenamento-simulador";
import {
  buildDoRascunho,
  CHAVE_BUILD,
  CHAVE_COMPARACAO,
  CHAVE_MONSTRO,
  CHAVE_PERSONAGEM_ABERTO,
  chefeInicial,
  enderecoDoSimulador,
  type InstanciaDoHub,
  instanciasComChefes,
  INTERVALO_DO_QUADRO_MS,
  notaBuildSalva,
  PASTA_DO_SIMULADOR,
  personagemInicial,
  PRAZO_DO_QUADRO_MS,
  retornoDoLink,
  retornoErro,
  type RetornoHub,
  retornoInfo,
  tokenValido,
} from "../data/hub.modelos";
import { lerLinkColado } from "../data/link-simulador";
import { SimuladorApi } from "../data/simulador.api";

interface DadosHub {
  readonly personagens: PersonagemResumo[];
  readonly instancias: InstanciaDoHub[];
}

/**
 * D61: simulador de dano completo dentro do sistema. A interface é a do simulador da latam-tools
 * (adsonpleal/latam-ro-calc, licença MIT), servida pelo próprio sistema num iframe de mesma
 * origem. Esta tela é a ponte com os dados do grupo: abre no simulador a build guardada na ficha
 * de um personagem do membro, aponta um chefe de instância como alvo e grava de volta na ficha a
 * build mudada. A troca é pelo armazenamento do navegador, que o simulador já usa para o rascunho.
 *
 * D62: a tela também abre no simulador a build de um link de compartilhamento do simulador público.
 * A API confere o link e devolve o token, e a interface o lê do próprio endereço.
 */
@Component({
  selector: "app-simulador-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    CartaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    RouterLink,
    AlvoSimuladorComponent,
    FichaSimuladorComponent,
    LinkSimuladorComponent,
    QuadroSimuladorComponent,
  ],
  host: { "(window:storage)": "aoMudarArmazenamento($event)" },
  templateUrl: "./simulador.page.html",
  styleUrl: "./simulador.page.scss",
})
export class SimuladorPage {
  /** `?personagem=<id>` já abre a build dessa ficha. */
  readonly personagem = input<string>();

  private readonly api = inject(SimuladorApi);
  private readonly armazenamento = inject(ArmazenamentoSimulador);
  private readonly confirmacao = inject(Confirmacao);
  private readonly base = inject(DOCUMENT).baseURI;
  private recargas = 0;
  /** Rascunho do simulador que não guarda trabalho do membro: o inicial da interface ou o já gravado. */
  private rascunhoSemPerda: string | null = null;
  /** Prazo para a interface abrir a build de um link; os testes o encurtam. */
  prazoDoQuadroMs = PRAZO_DO_QUADRO_MS;

  protected readonly estado = signal<Carregavel<DadosHub>>(carregando());
  protected readonly nuncaVazio = (): boolean => false;
  protected readonly endereco = signal<string | null>(null);
  protected readonly semImagens = signal(true);
  protected readonly personagemId = signal("");
  protected readonly instanciaId = signal("");
  protected readonly chefeId = signal(0);
  /** Ação em andamento: só uma por vez, porque todas mexem no rascunho do simulador. */
  protected readonly acao = signal<"abrir" | "salvar" | "link" | null>(null);
  protected readonly retorno = signal<RetornoHub | null>(null);
  protected readonly link = signal("");
  protected readonly erroDoLink = signal("");

  constructor() {
    this.recarregar();
    void this.lerOrigem();
    void this.carregar();
  }

  /** Carrega as fichas do membro e os chefes das instâncias. */
  async carregar(): Promise<void> {
    this.estado.set(carregando());
    try {
      const [situacao, alvos] = await Promise.all([this.api.vinculo(), this.api.alvos()]);
      const personagens = (situacao.jogador?.personagens ?? []).filter((p) => p.ativo);
      const instancias = instanciasComChefes(alvos);
      const primeira = instancias[0];
      if (primeira !== undefined) {
        this.instanciaId.set(primeira.id);
        this.chefeId.set(chefeInicial(primeira.chefes));
      }
      const pedido = this.personagem() ?? null;
      const inicial = personagemInicial(personagens, pedido, this.armazenamento.ler(CHAVE_PERSONAGEM_ABERTO));
      this.personagemId.set(inicial);
      this.estado.set(pronto({ personagens, instancias }));
      if (pedido !== null && pedido === inicial) await this.abrir();
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** Busca a build da ficha escolhida, grava no rascunho do simulador e o recarrega com ela. */
  async abrir(): Promise<void> {
    const id = this.personagemId();
    if (id === "" || this.acao() !== null) return;
    await this.executar("abrir", async () => {
      const aberta = await this.api.abrirBuild(id);
      if (!this.armazenamento.gravar(CHAVE_BUILD, JSON.stringify(aberta.build)))
        throw new Error("O navegador não deixou gravar a build para o simulador (armazenamento bloqueado).");
      this.armazenamento.remover(CHAVE_COMPARACAO);
      this.armazenamento.gravar(CHAVE_PERSONAGEM_ABERTO, id);
      this.recarregar();
      return retornoInfo(`Build de ${aberta.personagem.nome} aberta no simulador.`, aberta.avisos);
    });
  }

  /**
   * Grava na ficha escolhida a build que está no simulador. Se ela veio de outro personagem (ou de
   * nenhum), pede confirmação antes.
   */
  async salvar(): Promise<void> {
    const personagem = this.personagemEscolhido();
    if (personagem === undefined || this.acao() !== null) return;
    const rascunho = this.armazenamento.ler(CHAVE_BUILD);
    const build = buildDoRascunho(rascunho);
    if (build === null) {
      this.retorno.set(
        retornoErro(
          "O simulador ainda não tem uma build para gravar. Mude alguma coisa nele e tente de novo.",
        ),
      );
      return;
    }
    if (this.armazenamento.ler(CHAVE_PERSONAGEM_ABERTO) !== personagem.id) {
      const gravar = await this.confirmacao.perguntar({
        titulo: `Gravar na ficha de ${personagem.nome}?`,
        descricao: `A build que está no simulador não foi aberta da ficha de ${personagem.nome}. A ficha passa a ter esta build.`,
        confirmar: "Gravar na ficha",
      });
      if (!gravar) return;
    }
    await this.executar("salvar", async () => {
      const salva = await this.api.salvarBuild(personagem.id, build);
      this.armazenamento.gravar(CHAVE_PERSONAGEM_ABERTO, personagem.id);
      this.rascunhoSemPerda = rascunho;
      return retornoInfo(notaBuildSalva(salva), salva.avisos);
    });
  }

  /**
   * D62: abre no simulador a build de um link do simulador público. A API confere o link (e resolve
   * o curto) e devolve o token; a interface o lê do próprio endereço e passa a guardá-lo como
   * rascunho. A build não fica ligada a nenhuma ficha. Se o simulador tem trabalho que não foi
   * gravado, pergunta antes de trocar.
   */
  async importar(): Promise<void> {
    const colado = lerLinkColado(this.link());
    this.erroDoLink.set("erro" in colado ? colado.erro : "");
    if ("erro" in colado || this.acao() !== null) return;
    const anterior = this.armazenamento.ler(CHAVE_BUILD);
    if (anterior !== null && anterior !== this.rascunhoSemPerda) {
      const trocar = await this.confirmacao.perguntar({
        titulo: "Trocar a build do simulador?",
        descricao:
          "A build do link entra no lugar da que está no simulador, e o que não foi gravado numa ficha se perde.",
        confirmar: "Abrir o link",
        perigo: true,
      });
      if (!trocar) return;
    }
    this.acao.set("link");
    this.retorno.set(null);
    try {
      const importado = await this.api.importarLink(colado.link);
      if (!tokenValido(importado.token))
        throw new Error("A resposta do sistema não trouxe uma build. Tente de novo.");
      const comparacao = this.armazenamento.ler(CHAVE_COMPARACAO);
      this.armazenamento.remover(CHAVE_BUILD);
      this.armazenamento.remover(CHAVE_COMPARACAO);
      this.recarregar(importado.token);
      const aberto = await this.armazenamento.aguardar(
        CHAVE_BUILD,
        this.prazoDoQuadroMs,
        INTERVALO_DO_QUADRO_MS,
      );
      if (aberto === null) {
        if (anterior !== null) this.armazenamento.gravar(CHAVE_BUILD, anterior);
        if (comparacao !== null) this.armazenamento.gravar(CHAVE_COMPARACAO, comparacao);
        this.recarregar();
        throw new Error(
          "O simulador não abriu a build do link, e a que estava nele foi mantida. Tente de novo.",
        );
      }
      this.rascunhoSemPerda = aberto;
      this.armazenamento.remover(CHAVE_PERSONAGEM_ABERTO);
      this.link.set("");
      this.retorno.set(retornoDoLink((this.dados()?.personagens.length ?? 0) > 0, importado.personalizados));
    } catch (erro) {
      this.erroDoLink.set(erro instanceof Error ? erro.message : mensagemDeErro(erro));
    } finally {
      this.acao.set(null);
    }
  }

  /** Aponta o chefe escolhido como alvo do simulador e o recarrega; a build aberta continua. */
  usarAlvo(): void {
    const instancia = this.dados()?.instancias.find((i) => i.id === this.instanciaId());
    const chefe = instancia?.chefes.find((c) => c.idMonstro === this.chefeId());
    if (!chefe?.noSimulador) {
      this.retorno.set(retornoErro("Escolha um chefe que o simulador conhece."));
      return;
    }
    if (!this.armazenamento.gravar(CHAVE_MONSTRO, String(chefe.idMonstro))) {
      this.retorno.set(
        retornoErro("O navegador não deixou gravar o alvo para o simulador (armazenamento bloqueado)."),
      );
      return;
    }
    this.recarregar();
    this.retorno.set(retornoInfo(`Alvo do simulador: ${chefe.nome}.`));
  }

  /**
   * Anota o primeiro rascunho que a interface grava num navegador sem rascunho: é o inicial dela,
   * sem trabalho do membro, e trocá-lo por um link não precisa de confirmação.
   */
  aoMudarArmazenamento(evento: StorageEvent): void {
    if (evento.key === CHAVE_BUILD && evento.oldValue === null && evento.newValue !== null)
      this.rascunhoSemPerda = evento.newValue;
  }

  private dados(): DadosHub | null {
    const e = this.estado();
    return e.estado === "pronto" ? e.dados : null;
  }

  private personagemEscolhido(): PersonagemResumo | undefined {
    return this.dados()?.personagens.find((p) => p.id === this.personagemId());
  }

  /** Roda uma ação com a tela ocupada e mostra o retorno dela, ou o erro. */
  private async executar(acao: "abrir" | "salvar", fazer: () => Promise<RetornoHub>): Promise<void> {
    this.acao.set(acao);
    this.retorno.set(null);
    try {
      this.retorno.set(await fazer());
    } catch (erro) {
      this.retorno.set(retornoErro(erro instanceof Error ? erro.message : mensagemDeErro(erro)));
    } finally {
      this.acao.set(null);
    }
  }

  private async lerOrigem(): Promise<void> {
    try {
      const origem = await this.api.origem(new URL(`${PASTA_DO_SIMULADOR}origem.json`, this.base).href);
      this.semImagens.set(!origem.imagens);
    } catch {
      this.semImagens.set(true);
    }
  }

  /** Carrega (ou recarrega) a interface do simulador; com token, ela abre a build do link. */
  private recarregar(token?: string): void {
    this.recargas += 1;
    this.endereco.set(enderecoDoSimulador(this.base, this.recargas, token));
  }
}
