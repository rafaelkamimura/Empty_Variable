import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  campoJogador,
  jogadorVazio,
  pendenciasJogador,
  type RascunhoJogador,
} from "../data/cadastros.modelos";

/** Cadastro de jogador com os personagens dele (o vínculo com o Discord vem depois, pela solicitação). */
@Component({
  selector: "app-formulario-jogador",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    @let e = validacao.erros();
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ui-campo rotulo="Apelido" [erro]="e.get(campo.apelido)">
        <input
          uiCampo
          maxlength="32"
          [attr.data-campo]="campo.apelido"
          [value]="rascunho().apelido"
          (input)="mudar({ apelido: valor($event) })"
        />
      </ui-campo>
      <ui-campo
        rotulo="Personagens (opcional)"
        dica="Separe os nomes por vírgula."
        [erro]="e.get(campo.personagens)"
      >
        <input
          uiCampo
          [attr.data-campo]="campo.personagens"
          [value]="rascunho().personagens"
          (input)="mudar({ personagens: valor($event) })"
        />
      </ui-campo>
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">Cadastrar</button>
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
export class FormularioJogadorComponent {
  readonly enviando = input(false);
  readonly enviar = output<RascunhoJogador>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoJogador;
  protected readonly valor = valorDoEvento;
  protected readonly rascunho = signal(jogadorVazio());
  private readonly pend = computed(() => pendenciasJogador(this.rascunho()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoJogador>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
