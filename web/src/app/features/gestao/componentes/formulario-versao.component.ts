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
import type { Classe } from "../../../shared/dominio/cadastros";
import type { Instancia } from "../../../shared/dominio/instancias";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import {
  edicaoDaVigente,
  type EncontroEditavel,
  type FuncaoEditavel,
  pendenciasEncontros,
  pendenciasFuncoes,
} from "../data/versao-instancia";
import { EditorEncontrosComponent } from "./editor-encontros.component";
import { EditorFuncoesComponent } from "./editor-funcoes.component";

/** Versão nova da instância (D46): parte da vigente e substitui encontros, funções e ranks inteiros. */
@Component({
  selector: "app-formulario-versao",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, EditorEncontrosComponent, EditorFuncoesComponent],
  template: `
    @let e = validacao.erros();
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <h3>Encontros</h3>
      <app-editor-encontros [(encontros)]="encontros" [erros]="e" />
      <h3>Funções e ranks</h3>
      <app-editor-funcoes [(funcoes)]="funcoes" [classes]="classes()" [erros]="e" />
      <div class="acoes">
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">
          Criar versão v{{ proxima() }}
        </button>
        <button uiBotao variante="fantasma" type="button" (click)="cancelar.emit()">Cancelar</button>
      </div>
    </form>
  `,
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-4);
    }
    h3 {
      margin: 0;
      font-size: var(--fs-m);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class FormularioVersaoComponent {
  readonly instancia = input.required<Instancia>();
  readonly classes = input.required<readonly Classe[]>();
  readonly enviando = input(false);
  readonly enviar = output<{ encontros: readonly EncontroEditavel[]; funcoes: readonly FuncaoEditavel[] }>();
  readonly cancelar = output();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly edicao = computed(() => edicaoDaVigente(this.instancia()));
  protected readonly encontros = linkedSignal<readonly EncontroEditavel[]>(() => this.edicao().encontros);
  protected readonly funcoes = linkedSignal<readonly FuncaoEditavel[]>(() => this.edicao().funcoes);
  protected readonly proxima = computed(() => (this.instancia().vigente?.versao ?? 0) + 1);
  private readonly pend = computed(() => [
    ...pendenciasEncontros(this.encontros()),
    ...pendenciasFuncoes(this.funcoes()),
  ]);
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit({ encontros: this.encontros(), funcoes: this.funcoes() });
  }
}
