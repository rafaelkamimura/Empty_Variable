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
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento } from "../../../shared/utils/evento";
import { campoPreco, pendenciasPreco, type ResumoItemEstoque } from "../data/estoque.modelos";

/** Conteúdo do painel "Preço de venda" do estoque: o preço único do item na loja (D21). */
@Component({
  selector: "app-formulario-preco",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, PontosPipe],
  template: `
    <p class="item">{{ item().nome }}</p>
    @if (item().ultimoValorUnitarioPontos; as ultimo) {
      <p class="meta">Valor unitário da última entrada: {{ ultimo | pontos }}</p>
    }
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ui-campo rotulo="Preço por unidade (pts)" [erro]="validacao.erros().get(campo)">
        <input
          uiCampo
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          [attr.data-campo]="campo"
          [value]="preco() ?? ''"
          (input)="preco.set(numero($event))"
        />
      </ui-campo>
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">Salvar preço</button>
      </div>
    </form>
  `,
  styles: `
    :host,
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    .item {
      margin: 0;
      font-weight: 600;
    }
    .meta {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class FormularioPrecoComponent {
  readonly item = input.required<ResumoItemEstoque>();
  readonly enviando = input(false);
  readonly enviar = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoPreco;
  protected readonly numero = numeroDoEvento;
  /** Começa no preço vigente; outro item recomeça. */
  protected readonly preco = linkedSignal(() => this.item().precoVigente);
  private readonly pend = computed(() => pendenciasPreco(this.preco()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected enviarSePuder(): void {
    const preco = this.preco();
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector) || preco === null) return;
    this.enviar.emit(preco);
  }
}
