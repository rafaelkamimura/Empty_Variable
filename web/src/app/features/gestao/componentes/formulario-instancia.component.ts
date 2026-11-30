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
import {
  type DificuldadeInstancia,
  type ModoInstancia,
  type ReferenciaInstancia,
  type RetornoInstancia,
  ROTULO_DIFICULDADE,
  ROTULO_MODO,
  ROTULO_RETORNO,
} from "../../../shared/dominio/instancias";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import {
  campoInstancia,
  deReferencia,
  instanciaVazia,
  type NovaInstancia,
  pendenciasNovaInstancia,
} from "../data/instancia.modelos";
import { type EncontroEditavel, novoEncontro } from "../data/versao-instancia";
import { EditorEncontrosComponent } from "./editor-encontros.component";

/** Cadastro da instância nova (D43): dados da browiki (opcional) e os encontros com o multiplicador. */
@Component({
  selector: "app-formulario-instancia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    EditorEncontrosComponent,
    GrupoCamposComponent,
  ],
  templateUrl: "./formulario-instancia.component.html",
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-4);
    }
    h3 {
      margin: 0;
      font-size: var(--fs-m);
    }
    .dica {
      margin: 0;
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
  `,
})
export class FormularioInstanciaComponent {
  /** Linhas da browiki ainda não configuradas. */
  readonly referencias = input.required<readonly ReferenciaInstancia[]>();
  readonly enviando = input(false);
  readonly enviar = output<{ instancia: NovaInstancia; encontros: readonly EncontroEditavel[] }>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoInstancia;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly retornos = Object.keys(ROTULO_RETORNO) as RetornoInstancia[];
  protected readonly modos = Object.keys(ROTULO_MODO) as ModoInstancia[];
  protected readonly dificuldades = Object.keys(ROTULO_DIFICULDADE) as DificuldadeInstancia[];
  protected readonly rotuloRetorno = ROTULO_RETORNO;
  protected readonly rotuloModo = ROTULO_MODO;
  protected readonly rotuloDificuldade = ROTULO_DIFICULDADE;
  protected readonly rascunho = signal<NovaInstancia>(instanciaVazia());
  protected readonly encontros = signal<readonly EncontroEditavel[]>([novoEncontro("Chefe")]);
  private readonly pend = computed(() => pendenciasNovaInstancia(this.rascunho(), this.encontros()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<NovaInstancia>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected usarReferencia(nome: string): void {
    const r = this.referencias().find((ref) => ref.nome === nome);
    if (r) this.rascunho.set(deReferencia(r));
  }

  /** Opção escolhida, se for uma da lista; a vazia ("—") vira null. */
  protected escolha<T extends string>(lista: readonly T[], evento: Event): T | null {
    const v = valorDoEvento(evento);
    return lista.find((o) => o === v) ?? null;
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit({ instancia: this.rascunho(), encontros: this.encontros() });
  }
}
