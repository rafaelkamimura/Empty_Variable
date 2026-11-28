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
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import {
  campoAjuste,
  descreverLote,
  type LoteEstoque,
  novoAjuste,
  type OperacaoAjuste,
  pendenciasAjuste,
  type RascunhoAjuste,
  variacaoDoAjuste,
} from "../data/estoque.modelos";

/** Conteúdo do painel "Ajuste de lote": soma ou retira unidades de um lote, com motivo. */
@Component({
  selector: "app-formulario-ajuste",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective],
  template: `
    @let e = validacao.erros();
    @let r = rascunho();
    <p class="meta">Adicione ou retire unidades de um lote. O motivo fica no histórico.</p>
    <form
      class="formulario"
      novalidate
      (submit)="$event.preventDefault(); enviarSePuder()"
      (focusout)="validacao.sair($event)"
    >
      <ui-campo rotulo="Lote" [erro]="e.get(campo.lote)">
        <select uiCampo [attr.data-campo]="campo.lote" (change)="mudar({ loteId: valor($event) })">
          <option value="" disabled [selected]="r.loteId === ''">Escolha o lote</option>
          @for (l of ativos(); track l.id) {
            <option [value]="l.id" [selected]="r.loteId === l.id">
              {{ l.item.nome }} · {{ descrever(l) }} · {{ l.quantidade }} un.
            </option>
          }
        </select>
      </ui-campo>
      <ui-campo rotulo="Operação">
        <select uiCampo (change)="mudar({ operacao: operacao($event) })">
          <option value="adicionar" [selected]="r.operacao === 'adicionar'">Adicionar unidades</option>
          <option value="retirar" [selected]="r.operacao === 'retirar'">Retirar unidades</option>
        </select>
      </ui-campo>
      <ui-campo rotulo="Quantidade do ajuste" [erro]="e.get(campo.quantidade)">
        <input
          uiCampo
          type="number"
          inputmode="numeric"
          min="1"
          max="1000000"
          step="1"
          [attr.data-campo]="campo.quantidade"
          [value]="r.quantidade ?? ''"
          (input)="mudar({ quantidade: numero($event) })"
        />
      </ui-campo>
      @if (saldoApos(); as saldo) {
        @if (saldo.valor >= 0) {
          <p class="saldo" role="status">Saldo do lote após o ajuste: {{ saldo.valor }} un.</p>
        }
      }
      <ui-campo rotulo="Motivo" [erro]="e.get(campo.motivo)">
        <input
          uiCampo
          maxlength="300"
          [attr.data-campo]="campo.motivo"
          [value]="r.motivo"
          (input)="mudar({ motivo: valor($event) })"
        />
      </ui-campo>
      <div>
        <button uiBotao variante="principal" type="submit" [carregando]="enviando()">Registrar ajuste</button>
      </div>
    </form>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    .meta,
    .saldo {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class FormularioAjusteComponent {
  readonly lotes = input.required<readonly LoteEstoque[]>();
  readonly enviando = input(false);
  readonly enviar = output<RascunhoAjuste>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoAjuste;
  protected readonly descrever = descreverLote;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly rascunho = signal<RascunhoAjuste>(novoAjuste());
  protected readonly ativos = computed(() => this.lotes().filter((l) => l.ativo));
  private readonly lote = computed(() => this.ativos().find((l) => l.id === this.rascunho().loteId));
  /** Objeto para o `@if` mostrar também o saldo zero. */
  protected readonly saldoApos = computed(() => {
    const lote = this.lote();
    return lote === undefined ? null : { valor: lote.quantidade + variacaoDoAjuste(this.rascunho()) };
  });
  private readonly pend = computed(() => pendenciasAjuste(this.rascunho(), this.lote()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoAjuste>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected operacao(evento: Event): OperacaoAjuste {
    return valorDoEvento(evento) === "retirar" ? "retirar" : "adicionar";
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
