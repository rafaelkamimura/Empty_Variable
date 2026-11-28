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
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import {
  campoEntrada,
  DROP_SOLTO,
  itensDaOrigem,
  type LoteEstoque,
  novaEntrada,
  type OrigemEstoque,
  pendenciasEntrada,
  podeConferir,
  type RascunhoEntrada,
} from "../data/estoque.modelos";

/**
 * Conteúdo do painel "Nova entrada": instância, item, quantidade e preço. Só apresenta; a página
 * envia a entrada e a conferência do item (que volta pelos `itens`).
 */
@Component({
  selector: "app-formulario-entrada",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, BotaoComponent, CampoComponent, CampoControleDirective],
  templateUrl: "./formulario-entrada.component.html",
  styles: `
    :host {
      display: block;
    }
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class FormularioEntradaComponent {
  readonly origens = input.required<readonly OrigemEstoque[]>();
  readonly itens = input.required<readonly ItemCatalogo[]>();
  readonly lotes = input.required<readonly LoteEstoque[]>();
  readonly enviando = input(false);
  readonly conferindo = input(false);
  readonly enviar = output<RascunhoEntrada>();
  /** Pede para marcar o item como negociável e sem vínculo à conta. */
  readonly conferir = output<ItemCatalogo>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoEntrada;
  protected readonly dropSolto = DROP_SOLTO;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;
  protected readonly rascunho = signal<RascunhoEntrada>(novaEntrada());
  protected readonly disponiveis = computed(() =>
    itensDaOrigem(this.rascunho().origem, this.itens(), this.lotes(), this.origens()),
  );
  protected readonly item = computed(() => this.disponiveis().find((i) => i.id === this.rascunho().itemId));
  /** Quantidade e preço só abrem com o item liberado para a loja (D20). */
  protected readonly liberado = computed(() => this.item()?.motivoInelegivel === null);
  protected readonly podeConferir = podeConferir;
  private readonly pend = computed(() => pendenciasEntrada(this.rascunho(), this.item()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoEntrada>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  /** Outra origem começa a entrada de novo (os itens dela são outros). */
  protected trocarOrigem(origem: string): void {
    this.rascunho.set({ ...novaEntrada(), origem });
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
