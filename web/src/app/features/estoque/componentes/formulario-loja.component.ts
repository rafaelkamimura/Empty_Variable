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
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { ValidacaoFormulario } from "../../../shared/ui/formulario/validacao-formulario";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { numeroDoEvento } from "../../../shared/utils/evento";
import { campoLoja, pendenciasLoja, type RascunhoLoja, rascunhoDaLoja } from "../data/itens.modelos";

/** Conteúdo do painel "Loja" de um item: preço (D21), reserva (D26) e limite por membro (D24). */
@Component({
  selector: "app-formulario-loja",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  templateUrl: "./formulario-loja.component.html",
  styles: `
    :host {
      display: block;
    }
    .formulario {
      display: grid;
      gap: var(--esp-3);
    }
    .item {
      margin: 0;
      font-weight: 600;
    }
  `,
})
export class FormularioLojaComponent {
  readonly item = input.required<ItemCatalogo>();
  readonly enviando = input(false);
  readonly enviar = output<RascunhoLoja>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoLoja;
  protected readonly numero = numeroDoEvento;
  protected readonly rascunho = linkedSignal(() => rascunhoDaLoja(this.item()));
  private readonly pend = computed(() => pendenciasLoja(this.rascunho()));
  protected readonly validacao = new ValidacaoFormulario(this.pend);

  protected mudar(parte: Partial<RascunhoLoja>): void {
    this.rascunho.update((r) => ({ ...r, ...parte }));
  }

  protected enviarSePuder(): void {
    if (this.enviando() || !this.validacao.enviar(this.host, this.injector)) return;
    this.enviar.emit(this.rascunho());
  }
}
