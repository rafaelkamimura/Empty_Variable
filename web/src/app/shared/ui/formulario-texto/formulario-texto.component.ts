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
} from "@angular/core";
import { BotaoComponent } from "../botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../campo/campo.component";
import { ValidacaoFormulario } from "../formulario/validacao-formulario";
import { valorDoEvento } from "../../utils/evento";
import type { Pendencia } from "../../utils/pendencias";

/**
 * Formulário de um campo de texto só, para painéis curtos (apelido, nome, motivo de rejeição ou de
 * cancelamento). A regra chega pronta em `pendencias`, com o id do campo; o erro aparece no campo,
 * que recebe o foco (diretrizes §6.4). Conteúdo projetado entra acima do campo (contexto).
 *
 * @nivel molecula
 */
@Component({
  selector: "ui-formulario-texto",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ng-content />
      <ui-campo [rotulo]="rotulo()" [dica]="dica()" [erro]="validacao.erros().get(campo())">
        <input
          uiCampo
          [attr.maxlength]="maximo()"
          [attr.data-campo]="campo()"
          [value]="texto()"
          (input)="texto.set(valor($event))"
        />
      </ui-campo>
      <div>
        <button
          uiBotao
          [variante]="perigo() ? 'perigo' : 'principal'"
          type="submit"
          [carregando]="enviando()"
        >
          {{ acao() }}
        </button>
      </div>
    </form>
  `,
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class FormularioTextoComponent {
  readonly rotulo = input.required<string>();
  readonly dica = input<string>();
  /** Id do campo (`data-campo`), o mesmo das pendências. */
  readonly campo = input.required<string>();
  readonly inicial = input("");
  readonly maximo = input(80);
  readonly acao = input.required<string>();
  readonly perigo = input(false);
  readonly enviando = input(false);
  readonly pendencias = input<(texto: string) => Pendencia[]>(() => []);
  readonly enviar = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly valor = valorDoEvento;
  protected readonly texto = linkedSignal(() => this.inicial());
  private readonly pend = computed(() => this.pendencias()(this.texto()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.texto().trim());
  }
}
