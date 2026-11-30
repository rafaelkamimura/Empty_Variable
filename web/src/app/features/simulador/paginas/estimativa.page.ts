import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/erro";
import { type PersonagemResumo } from "../../../shared/dominio/vinculo";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import type { Pendencia } from "../../../shared/utils/pendencias";
import { AtaqueEstimativaComponent } from "../componentes/ataque-estimativa.component";
import { AtributosAlvoComponent } from "../componentes/atributos-alvo.component";
import { BonusEstimativaComponent } from "../componentes/bonus-estimativa.component";
import { BuscaMonstroComponent } from "../componentes/busca-monstro.component";
import { ChefeEstimativaComponent } from "../componentes/chefe-estimativa.component";
import { LimitesEstimativaComponent } from "../componentes/limites-estimativa.component";
import { PersonagemEstimativaComponent } from "../componentes/personagem-estimativa.component";
import { ResultadoBuildComponent } from "../componentes/resultado-build.component";
import { ResultadoSimulacaoComponent } from "../componentes/resultado-simulacao.component";
import type { RespostaBuild, RespostaSimulacao } from "../data/estimativa.modelos";
import {
  alvoDoChefe,
  alvoDoMonstro,
  type AlvoFormulario,
  alvoVazio,
  atacanteVazio,
  ataqueInicial,
  bonusFisicoZerado,
  bonusMagicoZerado,
  campoBusca,
  corpoDaBuild,
  corpoDaSimulacao,
  type FormularioEstimativa,
  pendenciaIdMonstro,
  preencherPelaFicha,
  type TipoDano,
} from "../data/formulario-estimativa";
import { SimuladorApi } from "../data/simulador.api";
import type { ChefeAlvo, InstanciaAlvo, MonstroAlvo } from "../data/simulador.modelos";

interface DadosEstimativa {
  readonly personagens: PersonagemResumo[];
  readonly divinePride: boolean;
}

/**
 * D57: estimativa de dano contra um chefe de instância ou outro monstro. D59: com a build da ficha,
 * a API calcula os efeitos dos itens pelo motor da latam-tools; à mão, só entram os bônus digitados.
 */
@Component({
  selector: "app-estimativa-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    BotaoComponent,
    CartaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    PaginaComponent,
    RouterLink,
    AtaqueEstimativaComponent,
    AtributosAlvoComponent,
    BonusEstimativaComponent,
    BuscaMonstroComponent,
    ChefeEstimativaComponent,
    LimitesEstimativaComponent,
    PersonagemEstimativaComponent,
    ResultadoBuildComponent,
    ResultadoSimulacaoComponent,
  ],
  templateUrl: "./estimativa.page.html",
  styleUrl: "./estimativa.page.scss",
})
export class EstimativaPage {
  /** `?personagem=<id>` já parte da build dessa ficha. */
  readonly personagem = input<string>();

  private readonly api = inject(SimuladorApi);
  private readonly confirmacao = inject(Confirmacao);
  private readonly auth = inject(AuthService);

  protected readonly estado = signal<Carregavel<DadosEstimativa>>(carregando());
  protected readonly gestor = computed(() => {
    const papel = this.auth.usuario()?.papel;
    return papel === "ADMIN" || papel === "GESTOR";
  });

  // Formulário
  protected readonly personagemId = signal("");
  /** D59: calcular com os efeitos dos itens da ficha (só com um personagem escolhido). */
  protected readonly comEfeitos = signal(false);
  protected readonly modoBuild = computed(() => this.personagemId() !== "" && this.comEfeitos());
  protected readonly notaDaBuild = signal<string | null>(null);
  /** Habilidades de ataque da classe, conhecidas depois da primeira simulação da build. */
  protected readonly habilidades = signal<{ valor: string; nome: string }[]>([]);
  /** Habilidade escolhida para a build, no formato do simulador; vazio usa a da ficha. */
  protected readonly habilidade = signal("");
  protected readonly tipo = signal<TipoDano>("FISICO");
  protected readonly atacante = signal(atacanteVazio());
  protected readonly ataque = signal(ataqueInicial());
  protected readonly bonusFisico = signal(bonusFisicoZerado());
  protected readonly bonusMagico = signal(bonusMagicoZerado());
  protected readonly alvo = signal(alvoVazio());

  // Alvo
  protected readonly instancias = signal<InstanciaAlvo[]>([]);
  protected readonly instanciaId = signal("");
  protected readonly chefeId = signal<number | null>(null);
  protected readonly idMonstro = signal<number | null>(null);
  protected readonly nomeNovoChefe = signal("");
  protected readonly notaDoAlvo = signal<string | null>(null);
  /** Resultado da última busca pelo nome; null antes de buscar. */
  protected readonly encontrados = signal<MonstroAlvo[] | null>(null);
  protected readonly erroBusca = signal<Pendencia | null>(null);

  // Ações e resultados
  protected readonly acao = signal<"nome" | "id" | "cadastrar" | "remover" | "simular" | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly resultado = signal<RespostaSimulacao | null>(null);
  /** D59: resultado da simulação com os efeitos da build. */
  protected readonly resultadoBuild = signal<RespostaBuild | null>(null);

  private readonly formulario = computed<FormularioEstimativa>(() => ({
    tipo: this.tipo(),
    atacante: this.atacante(),
    ataque: this.ataque(),
    bonusFisico: this.bonusFisico(),
    bonusMagico: this.bonusMagico(),
    alvo: this.alvo(),
  }));
  private readonly instancia = computed(() => this.instancias().find((i) => i.id === this.instanciaId()));
  private readonly chefe = computed(() =>
    this.instancia()?.chefes.find((c) => c.idMonstro === this.chefeId()),
  );

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.estado.set(carregando());
    try {
      const [situacao, alvos] = await Promise.all([this.api.vinculo(), this.api.alvos()]);
      const personagens = (situacao.jogador?.personagens ?? []).filter((p) => p.ativo);
      this.instancias.set(alvos.instancias);
      this.estado.set(pronto({ personagens, divinePride: alvos.divinePride }));
      const pedido = this.personagem();
      if (pedido && personagens.some((p) => p.id === pedido)) this.escolherPersonagem(pedido);
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** Outra ficha: preenche o atacante com a build dela; vazio volta a preencher à mão. */
  protected escolherPersonagem(id: string): void {
    this.personagemId.set(id);
    this.habilidades.set([]);
    this.habilidade.set("");
    const p = this.dados()?.personagens.find((personagem) => personagem.id === id);
    if (p === undefined) {
      this.comEfeitos.set(false);
      this.notaDaBuild.set(null);
      return;
    }
    const ficha = preencherPelaFicha(p);
    this.atacante.set(ficha.atacante);
    this.ataque.update((a) => ({
      ...a,
      refinoArma: ficha.refinoArma,
      elemento: ficha.elemento ?? a.elemento,
    }));
    this.comEfeitos.set(ficha.comEfeitos);
    this.notaDaBuild.set(ficha.nota);
  }

  /** O chefe escolhido vira o alvo. */
  protected escolherChefe(idMonstro: number | null): void {
    this.chefeId.set(idMonstro);
    const chefe = this.chefe();
    if (chefe === undefined) return;
    this.idMonstro.set(chefe.idMonstro);
    this.aplicarAlvo(alvoDoChefe(chefe));
  }

  /** D58: procura pelo nome entre os monstros guardados. */
  protected async buscarPorNome(busca: string): Promise<void> {
    const buscar = async () => this.encontrados.set(await this.api.monstros(busca));
    await this.executar("nome", buscar, campoBusca.nome);
  }

  protected async buscarPorId(id: number): Promise<void> {
    const buscar = async () => {
      this.aplicarAlvo(alvoDoMonstro(await this.api.monstro(id)));
      if (this.chefe()?.idMonstro !== id) this.chefeId.set(null);
    };
    await this.executar("id", buscar, campoBusca.id);
  }

  protected escolherEncontrado(monstro: MonstroAlvo): void {
    this.idMonstro.set(monstro.idJogo);
    this.aplicarAlvo(alvoDoMonstro(monstro));
    if (this.chefe()?.idMonstro !== monstro.idJogo) this.chefeId.set(null);
    this.encontrados.set(null);
  }

  /** Gestor: o monstro buscado vira chefe da instância escolhida. */
  protected async cadastrarChefe(nome: string): Promise<void> {
    const instancia = this.instancia();
    const idMonstro = this.idMonstro();
    if (instancia === undefined || this.acao() !== null) return;
    if (idMonstro === null || pendenciaIdMonstro(idMonstro).length > 0) {
      this.erroBusca.set({
        campo: campoBusca.id,
        mensagem: "Busque o monstro pelo ID antes de cadastrá-lo como chefe.",
      });
      return;
    }
    await this.executar("cadastrar", async () => {
      await this.api.cadastrarChefe(instancia.id, { idMonstro, ...(nome ? { nome } : {}) });
      this.nomeNovoChefe.set("");
      await this.recarregarAlvos();
      this.escolherChefe(idMonstro);
    });
  }

  /** Gestor: tira o chefe da instância para todos, depois de confirmar (§6.3). */
  protected async removerChefe(chefe: ChefeAlvo): Promise<void> {
    const instancia = this.instancia();
    if (instancia === undefined || this.acao() !== null) return;
    const remover = await this.confirmacao.perguntar({
      titulo: `Remover ${chefe.nome} de ${instancia.nome}?`,
      descricao: "O chefe sai da lista de alvos da instância para todos os membros.",
      confirmar: "Remover",
      perigo: true,
    });
    if (!remover) return;
    await this.executar("remover", async () => {
      await this.api.removerChefe(instancia.id, chefe.idMonstro);
      this.chefeId.set(null);
      await this.recarregarAlvos();
    });
  }

  /** Simula com os efeitos da build quando ela está ligada; senão, à mão. Erro limpa os resultados. */
  protected async simular(): Promise<void> {
    const f = this.formulario();
    const ok = await this.executar("simular", async () => {
      const build = this.modoBuild()
        ? await this.api.simularBuild(
            corpoDaBuild(f, this.personagemId(), this.idMonstro(), this.habilidade()),
          )
        : null;
      this.resultado.set(build ? null : await this.api.simular(corpoDaSimulacao(f)));
      this.resultadoBuild.set(build);
      if (build) this.habilidades.set(build.habilidadesDisponiveis);
    });
    if (!ok && this.acao() === null) [this.resultado, this.resultadoBuild].forEach((r) => r.set(null));
  }

  private dados(): DadosEstimativa | null {
    const e = this.estado();
    return e.estado === "pronto" ? e.dados : null;
  }

  private aplicarAlvo({ alvo, nota }: { alvo: AlvoFormulario; nota: string }): void {
    this.alvo.set(alvo);
    this.notaDoAlvo.set(nota);
  }

  private async recarregarAlvos(): Promise<void> {
    this.instancias.set((await this.api.alvos()).instancias);
  }

  /**
   * Roda uma ação com a tela ocupada e devolve se deu certo. O erro vai para o campo indicado (nas
   * buscas do monstro) ou para o aviso acima de "Simular".
   */
  private async executar(
    acao: NonNullable<ReturnType<typeof this.acao>>,
    fazer: () => Promise<void>,
    campoDoErro?: string,
  ): Promise<boolean> {
    if (this.acao() !== null) return false;
    this.acao.set(acao);
    this.erro.set(null);
    this.erroBusca.set(null);
    try {
      await fazer();
      return true;
    } catch (erro) {
      if (campoDoErro === undefined) this.erro.set(mensagemDeErro(erro));
      else this.erroBusca.set({ campo: campoDoErro, mensagem: mensagemDeErro(erro) });
      return false;
    } finally {
      this.acao.set(null);
    }
  }
}
