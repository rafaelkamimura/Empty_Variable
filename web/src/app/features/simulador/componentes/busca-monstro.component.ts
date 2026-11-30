import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import type { Pendencia } from "../../../shared/utils/pendencias";
import { campoBusca, pendenciaBuscaNome, pendenciaIdMonstro } from "../data/formulario-estimativa";
import type { MonstroAlvo } from "../data/simulador.modelos";

/**
 * Alvo por busca: pelo nome entre os monstros guardados (D58) ou pelo ID do jogo. O erro de cada busca
 * fica no campo dela, que recebe o foco (§6.4); o erro da API chega por `erro`.
 */
@Component({
  selector: "app-busca-monstro",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    <div class="linha">
      <ui-campo rotulo="Nome do monstro" [erro]="mensagem(campo.nome)">
        <input
          uiCampo
          maxlength="80"
          placeholder="Ex.: Bafomé"
          [attr.data-campo]="campo.nome"
          [value]="busca()"
          (input)="busca.set(valor($event))"
          (keydown.enter)="$event.preventDefault(); pedirPorNome()"
        />
      </ui-campo>
      <button uiBotao type="button" [carregando]="buscando() === 'nome'" (click)="pedirPorNome()">
        Buscar pelo nome
      </button>
    </div>
    @if (encontrados(); as lista) {
      @if (lista.length) {
        <ul class="encontrados" data-testid="simulador-monstros-encontrados">
          @for (m of lista; track m.idJogo) {
            <li>
              <button uiBotao tamanho="p" type="button" (click)="escolher.emit(m)">
                {{ m.nome }} · nv. {{ m.nivel }} · ID {{ m.idJogo }}
              </button>
            </li>
          }
        </ul>
      } @else {
        <p class="dica" data-testid="simulador-monstros-encontrados" role="status">
          Nenhum monstro guardado com esse nome. Busque pelo ID do jogo.
        </p>
      }
    }
    <div class="linha">
      <ui-campo rotulo="ID do monstro no jogo" [erro]="mensagem(campo.id)">
        <input
          uiCampo
          type="number"
          inputmode="numeric"
          min="1"
          [attr.data-campo]="campo.id"
          [value]="idMonstro() ?? ''"
          (input)="idMonstro.set(numero($event))"
          (keydown.enter)="$event.preventDefault(); pedirPorId()"
        />
      </ui-campo>
      <button uiBotao type="button" [carregando]="buscando() === 'id'" (click)="pedirPorId()">
        Buscar monstro
      </button>
    </div>
    @if (!divinePride()) {
      <p class="dica">
        A busca pelo ID usa a Divine Pride e está desligada neste servidor: só os chefes já cadastrados com
        atributos respondem.
      </p>
    }
  `,
  styleUrl: "./estimativa-secao.scss",
  styles: `
    .encontrados {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class BuscaMonstroComponent {
  readonly idMonstro = model.required<number | null>();
  /** Resultado da última busca pelo nome; null antes de buscar. */
  readonly encontrados = input<readonly MonstroAlvo[] | null>(null);
  readonly buscando = input<string | null>(null);
  readonly divinePride = input(false);
  /** Erro da API para um dos campos (`campoBusca`). */
  readonly erro = input<Pendencia | null>(null);
  readonly buscarPorNome = output<string>();
  readonly buscarPorId = output<number>();
  readonly escolher = output<MonstroAlvo>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoBusca;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly busca = signal("");
  /** Erro de validação da última tentativa; some quando a pessoa tenta de novo. */
  private readonly local = signal<Pendencia | null>(null);
  private readonly erros = computed(() =>
    [this.local(), this.erro()].filter((p): p is Pendencia => p !== null),
  );

  constructor() {
    // O erro que chega de fora (da API, ou do cadastro de chefe sem ID) também leva o foco ao campo.
    effect(() => {
      const erro = this.erro();
      if (erro !== null) this.focar(erro.campo);
    });
  }

  protected mensagem(campo: string): string | undefined {
    return this.erros().find((p) => p.campo === campo)?.mensagem;
  }

  protected pedirPorNome(): void {
    if (this.validar(pendenciaBuscaNome(this.busca()))) this.buscarPorNome.emit(this.busca().trim());
  }

  protected pedirPorId(): void {
    const id = this.idMonstro();
    if (this.validar(pendenciaIdMonstro(id)) && id !== null) this.buscarPorId.emit(id);
  }

  /** Sem pendência, segue; com ela, mostra o erro no campo e o foca. */
  private validar(pendencias: Pendencia[]): boolean {
    const primeira = pendencias[0] ?? null;
    this.local.set(primeira);
    if (primeira === null) return true;
    this.focar(primeira.campo);
    return false;
  }

  private focar(campo: string): void {
    afterNextRender(() => this.host.querySelector<HTMLElement>(`[data-campo="${campo}"]`)?.focus(), {
      injector: this.injector,
    });
  }
}
