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
import { marcadoDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import {
  anuncioVazio,
  campoAnuncio,
  MAXIMO_MENSAGEM_ANUNCIO,
  MAXIMO_TITULO_ANUNCIO,
  pendenciasAnuncio,
  type RascunhoAnuncio,
} from "../data/anuncios.modelos";

/** Anúncio novo para o canal do Discord: título, mensagem e a escolha de avisar todos. */
@Component({
  selector: "app-formulario-anuncio",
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
      <ui-campo rotulo="Título" [erro]="e.get(campo.titulo)">
        <input
          uiCampo
          [attr.maxlength]="maximoTitulo"
          [attr.data-campo]="campo.titulo"
          [value]="rascunho().titulo"
          (input)="mudar({ titulo: valor($event) })"
        />
      </ui-campo>
      <ui-campo
        rotulo="Mensagem"
        [dica]="restante() + ' caracteres restantes. Aceita a formatação do Discord, como **negrito**.'"
        [erro]="e.get(campo.mensagem)"
      >
        <textarea
          uiCampo
          rows="10"
          [attr.data-campo]="campo.mensagem"
          [value]="rascunho().mensagem"
          (input)="mudar({ mensagem: valor($event) })"
        ></textarea>
      </ui-campo>
      <label class="marcar">
        <input
          type="checkbox"
          data-testid="anuncio-mencionar-todos"
          [checked]="rascunho().mencionarTodos"
          (change)="mudar({ mencionarTodos: marcado($event) })"
        />
        Notificar todos os membros (&#64;everyone)
      </label>
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">
          Publicar no Discord
        </button>
      </div>
    </form>
  `,
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    textarea {
      resize: vertical;
    }
    .marcar {
      display: flex;
      align-items: center;
      gap: var(--esp-2);
      min-height: 40px;
      font-size: var(--fs-s);
      color: var(--texto);
    }
    .marcar input {
      flex: none;
      width: 18px;
      height: 18px;
      accent-color: var(--acento);
    }
  `,
})
export class FormularioAnuncioComponent {
  readonly enviando = input(false);
  readonly enviar = output<RascunhoAnuncio>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoAnuncio;
  protected readonly maximoTitulo = MAXIMO_TITULO_ANUNCIO;
  protected readonly valor = valorDoEvento;
  protected readonly marcado = marcadoDoEvento;
  protected readonly rascunho = signal(anuncioVazio());
  protected readonly restante = computed(
    () => MAXIMO_MENSAGEM_ANUNCIO - this.rascunho().mensagem.trim().length,
  );
  private readonly pend = computed(() => pendenciasAnuncio(this.rascunho()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoAnuncio>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
