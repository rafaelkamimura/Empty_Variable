import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
} from "@angular/core";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarDepois } from "../../../shared/ui/formulario/foco";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  CAMPO_REAGENDAMENTO,
  type Grupo,
  horarioDe,
  partidaDe,
  pendenciasReagendamento,
} from "../data/grupos.modelos";

/**
 * Mudança da data e hora de um grupo já criado. Começa como o botão "Mudar data e hora"; aberto,
 * mostra o campo com o horário atual. Quem usa recebe o novo horário (ISO com fuso) em `reagendar`
 * e faz a chamada; quando o horário do grupo muda, o formulário fecha e o foco volta ao botão.
 */
@Component({
  selector: "app-reagendar-grupo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    @if (aberto()) {
      <form
        class="formulario"
        novalidate
        aria-label="Mudar data e hora do grupo"
        (submit)="$event.preventDefault(); enviar()"
        (focusout)="validacao.sair($event)"
      >
        <ui-campo
          rotulo="Nova data e hora (São Paulo)"
          dica="Quem já está no grupo continua nele."
          [erro]="validacao.erros().get(campo)"
        >
          <input
            uiCampo
            type="datetime-local"
            required
            data-testid="grupos-novo-horario"
            [attr.data-campo]="campo"
            [value]="horario()"
            [disabled]="salvando()"
            (input)="horario.set(valor($event))"
          />
        </ui-campo>
        @if (erroEnvio(); as msg) {
          <ui-aviso tom="erro" titulo="A data e hora não foram alteradas">{{ msg }}</ui-aviso>
        }
        <div class="acoes">
          <button uiBotao type="submit" data-testid="grupos-salvar-horario" [carregando]="salvando()">
            Salvar data e hora
          </button>
          <button uiBotao variante="fantasma" [disabled]="salvando()" (click)="fechar()">Desistir</button>
        </div>
      </form>
    } @else {
      <button uiBotao tamanho="p" data-testid="grupos-reagendar" [disabled]="salvando()" (click)="abrir()">
        Mudar data e hora
      </button>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .formulario {
      display: grid;
      grid-template-columns: minmax(0, 24rem);
      gap: var(--esp-3);
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class ReagendarGrupoComponent {
  readonly grupo = input.required<Grupo>();
  readonly salvando = input(false);
  /** Erro da última tentativa, para ficar na tela junto do campo. */
  readonly erroEnvio = input<string | null>(null);
  /** Novo horário, ISO com fuso de São Paulo. */
  readonly reagendar = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = CAMPO_REAGENDAMENTO;
  protected readonly valor = valorDoEvento;
  /** Grupo e horário salvos: mudando um deles (outro grupo ou horário salvo), o formulário recomeça. */
  private readonly salvo = computed(() => `${this.grupo().id}|${this.grupo().agendadoEm}`);
  protected readonly aberto = linkedSignal(() => (this.salvo(), false));
  protected readonly horario = linkedSignal(() => (this.salvo(), horarioDe(this.grupo().agendadoEm)));
  /** Relógio da pendência "no futuro": atualizado a cada tentativa de salvar. */
  private readonly agora = signal(Date.now());
  private readonly pend = computed(() =>
    pendenciasReagendamento(this.horario(), this.grupo().agendadoEm, this.agora()),
  );
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected abrir(): void {
    this.validacao.limpar();
    this.horario.set(horarioDe(this.grupo().agendadoEm));
    this.aberto.set(true);
    focarDepois(this.injector, () => this.host.querySelector<HTMLElement>("input"));
  }

  protected fechar(): void {
    this.aberto.set(false);
    focarDepois(this.injector, () => this.host.querySelector<HTMLElement>("button"));
  }

  protected enviar(): void {
    this.agora.set(Date.now());
    if (this.salvando() || !this.validacao.enviar(this.host, this.injector)) return;
    const partida = partidaDe(this.horario());
    if (partida !== null) this.reagendar.emit(partida);
  }
}
