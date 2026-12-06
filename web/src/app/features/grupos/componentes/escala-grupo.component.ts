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
  linkedSignal,
  output,
} from "@angular/core";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { PendenciasComponent } from "../../../shared/ui/pendencias/pendencias.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import { focarDepois } from "../../../shared/ui/formulario/foco";
import {
  candidatos,
  comComposicao,
  type Composicao,
  comVaga,
  faltamObrigatorias,
  type Grupo,
  type OpcoesGrupos,
  pendenciasComposicao,
  preenchidas,
  ROTULO_TIPO_VAGA,
  TOTAL_VAGAS,
  type Vaga,
} from "../data/grupos.modelos";
import { ComposicaoVagaComponent } from "./composicao-vaga.component";

/**
 * Escala de um grupo já criado: quem ocupa cada uma das 12 vagas. "Editar classes" abre a
 * composição (tipo, classe e importância) de cada vaga, que é salva junto com a escala; uma reserva
 * sem classe ou sem importância não salva, e o foco vai ao primeiro campo que falta. "Fechar grupo"
 * exige as obrigatórias preenchidas: sem elas, mostra quantas faltam e leva o foco à primeira (§6.4).
 * "Cancelar grupo" só avisa quem usa (`cancelar`), e vale também para o grupo já fechado.
 */
@Component({
  selector: "app-escala-grupo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    AvisoComponent,
    BadgeComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    GrupoCamposComponent,
    PendenciasComponent,
    ComposicaoVagaComponent,
  ],
  templateUrl: "./escala-grupo.component.html",
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    .quando {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
      margin: 0;
      color: var(--texto-suave);
    }
    .vagas {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
      gap: var(--esp-3);
    }
    .requisito {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
      overflow-wrap: anywhere;
    }
    .obrigatoria {
      --borda: var(--acento);
    }
    .editar {
      justify-self: start;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class EscalaGrupoComponent {
  readonly grupo = input.required<Grupo>();
  readonly opcoes = input.required<OpcoesGrupos>();
  readonly salvando = input(false);
  readonly salvar = output<{ vagas: readonly Vaga[]; fechar: boolean }>();
  /** Pedido de cancelar o grupo; quem usa confirma e faz a chamada. */
  readonly cancelar = output();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly rotuloTipo = ROTULO_TIPO_VAGA;
  protected readonly totalVagas = TOTAL_VAGAS;
  protected readonly valor = valorDoEvento;
  /**
   * As vagas salvas do grupo. Só muda com outra lista de vagas (outro grupo ou escala salva): mudar
   * só a data e hora do grupo mantém a mesma lista, e as escolhas não salvas continuam na tela.
   */
  private readonly vagasSalvas = computed(() => this.grupo().vagas);
  /** Cópia editável da escala; volta à do grupo quando ela muda (outro grupo ou salvo). */
  protected readonly vagas = linkedSignal<readonly Vaga[]>(() => this.vagasSalvas());
  protected readonly tentouFechar = linkedSignal(() => (this.vagasSalvas(), false));
  /** A composição das vagas está aberta para edição; fecha quando a escala muda (outro grupo ou salvo). */
  protected readonly editando = linkedSignal(() => (this.vagasSalvas(), false));
  protected readonly tentouSalvar = linkedSignal(() => (this.vagasSalvas(), false));
  /** Quem saiu de uma vaga porque a classe dela mudou ("Ana-MTK (vaga 1)"), até salvar. */
  protected readonly saidas = linkedSignal<readonly string[]>(() => (this.vagasSalvas(), []));
  protected readonly pendencias = computed(() => pendenciasComposicao(this.vagas()));
  /** Erros da composição por campo, visíveis depois de tentar salvar. */
  protected readonly erros = computed(
    () => new Map(this.tentouSalvar() ? this.pendencias().map((p) => [p.campo, p.mensagem]) : []),
  );
  /** Há escolha diferente da escala salva (para perguntar antes de descartar). */
  readonly alterado = computed(() => JSON.stringify(this.vagas()) !== JSON.stringify(this.grupo().vagas));
  /** Avisa quem usa quando passa a ter (ou deixa de ter) alteração não salva. */
  readonly alteracao = output<boolean>();
  protected readonly fechado = computed(() => this.grupo().fechadoEm !== null);
  protected readonly cancelado = computed(() => this.grupo().canceladoEm !== null);
  /** Fechado ou cancelado: a escala e as classes não mudam mais. */
  protected readonly encerrado = computed(() => this.fechado() || this.cancelado());
  protected readonly total = computed(() => preenchidas(this.vagas()));
  protected readonly faltam = computed(() => faltamObrigatorias(this.vagas()));
  private readonly nomes = computed(() => new Map(this.opcoes().classes.map((c) => [c.id, c.nomeOficial])));
  private readonly disponiveis = computed(() => new Set(this.opcoes().personagens.map((p) => p.id)));
  private readonly candidatosPorVaga = computed(() =>
    this.vagas().map((_, i) => candidatos(this.vagas(), i, this.opcoes().personagens)),
  );

  constructor() {
    effect(() => this.alteracao.emit(this.alterado()));
  }

  protected nomeClasse(id: string): string {
    return this.nomes().get(id) ?? "Classe indisponível";
  }
  protected disponivel(id: string): boolean {
    return this.disponiveis().has(id);
  }
  protected candidatosDe(i: number) {
    return this.candidatosPorVaga()[i] ?? [];
  }
  protected erroVaga(i: number): string | undefined {
    const v = this.vagas()[i];
    return this.tentouFechar() && v?.tipo === "OBRIGATORIA" && !v.personagemId
      ? "Obrigatória: escolha quem ocupa a vaga para fechar o grupo."
      : undefined;
  }

  protected ocupar(i: number, personagemId: string): void {
    this.vagas.update((vagas) => comVaga(vagas, i, { personagemId: personagemId || null }));
  }

  /** Troca o que a vaga pede; se quem a ocupava não é da classe nova, sai e a tela avisa. */
  protected recompor(i: number, parte: Partial<Composicao>): void {
    const antes = this.vagas()[i]?.personagemId ?? null;
    const novas = comComposicao(this.vagas(), i, parte, this.opcoes().personagens);
    this.vagas.set(novas);
    if (antes !== null && novas[i]?.personagemId === null) {
      const nome = this.opcoes().personagens.find((p) => p.id === antes)?.nome ?? "Personagem indisponível";
      this.saidas.update((lista) => [...lista, `${nome} (vaga ${i + 1})`]);
    }
  }

  /** Fecha a edição das classes só sem pendência; com pendência, mostra o que falta. */
  protected alternarEdicao(): void {
    if (this.editando() && this.focarPendencia()) return;
    this.editando.update((aberta) => !aberta);
  }

  /** Salva a escala (e fecha o grupo, se pedido), depois de conferir a composição e as obrigatórias. */
  protected enviar(fechar: boolean): void {
    if (this.salvando() || this.focarPendencia()) return;
    const primeira = fechar ? this.vagas().findIndex((v) => v.tipo === "OBRIGATORIA" && !v.personagemId) : -1;
    if (primeira < 0) {
      this.salvar.emit({ vagas: this.vagas(), fechar });
      return;
    }
    this.tentouFechar.set(true);
    focarDepois(this.injector, () => this.host.querySelector<HTMLElement>(`[data-vaga="${primeira}"]`));
  }

  /** Com pendência na composição: abre a edição, mostra os erros, foca o primeiro campo e devolve true. */
  private focarPendencia(): boolean {
    const campo = this.pendencias()[0]?.campo;
    if (campo === undefined) return false;
    this.editando.set(true);
    this.tentouSalvar.set(true);
    focarDepois(this.injector, () => this.host.querySelector<HTMLElement>(`[data-campo="${campo}"]`));
    return true;
  }
}
