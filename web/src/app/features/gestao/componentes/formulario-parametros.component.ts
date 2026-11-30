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
import type { ParametrosApi, VersaoParametros } from "../../../shared/dominio/cadastros";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { numeroDoEvento } from "../../../shared/utils/evento";
import {
  CAMPO_IGUAIS,
  campoParametro,
  type ChaveParametro,
  corpoParametros,
  formularioDaVersao,
  GRUPOS_PARAMETROS,
  pendenciasParametros,
  previaParametros,
} from "../data/parametros.modelos";

/** Versão nova dos parâmetros (US-02): parte da vigente, com a prévia dos pontos por rank. */
@Component({
  selector: "app-formulario-parametros",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    GrupoCamposComponent,
    TabelaDirective,
  ],
  templateUrl: "./formulario-parametros.component.html",
  styles: `
    .formulario {
      display: grid;
      gap: var(--esp-4);
    }
    h3 {
      margin: 0;
      font-size: var(--fs-m);
    }
    .mudou {
      color: var(--acento-forte);
      font-weight: 700;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class FormularioParametrosComponent {
  readonly vigente = input.required<VersaoParametros>();
  readonly enviando = input(false);
  readonly enviar = output<ParametrosApi>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly grupos = GRUPOS_PARAMETROS;
  protected readonly campo = campoParametro;
  protected readonly iguais = CAMPO_IGUAIS;
  protected readonly formulario = linkedSignal(() => formularioDaVersao(this.vigente()));
  protected readonly proxima = computed(() => this.vigente().versao + 1);
  private readonly corpo = computed(() => corpoParametros(this.formulario()));
  protected readonly previa = computed(() => previaParametros(this.vigente(), this.corpo()));
  private readonly pend = computed(() => pendenciasParametros(this.formulario(), this.vigente()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(chave: ChaveParametro, evento: Event): void {
    this.formulario.update((f) => ({ ...f, [chave]: numeroDoEvento(evento) }));
  }

  /** Volta aos valores da vigente. */
  protected desfazer(): void {
    this.formulario.set(formularioDaVersao(this.vigente()));
    this.validacao.limpar();
  }

  protected enviarSePuder(): void {
    const corpo = this.corpo();
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector) || corpo === null) return;
    this.enviar.emit(corpo);
  }
}
