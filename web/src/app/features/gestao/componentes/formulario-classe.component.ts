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
import { campoClasse, classeVazia, pendenciasClasse, type RascunhoClasse } from "../data/cadastros.modelos";

/** Cadastro de uma classe do jogo (US-01): nome oficial e, opcionalmente, o apelido no grupo. */
@Component({
  selector: "app-formulario-classe",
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
      <ui-campo rotulo="Nome oficial" [erro]="e.get(campo.nome)">
        <input
          uiCampo
          maxlength="60"
          [attr.data-campo]="campo.nome"
          [value]="rascunho().nomeOficial"
          (input)="mudar({ nomeOficial: valor($event) })"
        />
      </ui-campo>
      <ui-campo rotulo="Apelido no grupo (opcional)" dica="Como o grupo chama a classe, ex.: MTK.">
        <input
          uiCampo
          maxlength="40"
          [value]="rascunho().apelidoGrupo"
          (input)="mudar({ apelidoGrupo: valor($event) })"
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
export class FormularioClasseComponent {
  readonly enviando = input(false);
  readonly enviar = output<RascunhoClasse>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoClasse;
  protected readonly valor = valorDoEvento;
  protected readonly rascunho = signal(classeVazia());
  private readonly pend = computed(() => pendenciasClasse(this.rascunho()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoClasse>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
