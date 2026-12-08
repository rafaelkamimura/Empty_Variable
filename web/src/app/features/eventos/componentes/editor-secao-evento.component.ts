import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  model,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { valorDoEvento } from "../../../shared/utils/evento";
import {
  alterado,
  BLOCOS,
  type ItemEditavel,
  itemNovo,
  MAX_ITENS,
  movido,
  type SecaoEditavel,
  type Tom,
  TONS,
} from "../data/eventos.modelos";

/**
 * Uma seção do evento no editor: título, atalho, introdução, os itens do bloco (cada bloco mostra
 * só os campos que usa) e as notas. O tipo do bloco é escolhido ao criar a seção e não muda.
 */
@Component({
  selector: "app-editor-secao-evento",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  templateUrl: "./editor-secao-evento.component.html",
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    .ajuda {
      margin: 0;
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
  `,
})
export class EditorSecaoEventoComponent {
  readonly secao = model.required<SecaoEditavel>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly bloco = computed(() => BLOCOS[this.secao().tipo]);
  protected readonly tons = TONS;
  protected readonly maximo = MAX_ITENS;
  protected readonly valor = valorDoEvento;
  protected readonly tom = (evento: Event): Tom => valorDoEvento(evento) as Tom;

  protected mudar(parte: Partial<SecaoEditavel>): void {
    this.secao.update((s) => ({ ...s, ...parte }));
  }

  protected mudarItem(n: number, parte: Partial<ItemEditavel>): void {
    this.mudar({ itens: alterado(this.secao().itens, n, parte) });
  }

  protected moverItem(n: number, direcao: -1 | 1): void {
    this.mudar({ itens: movido(this.secao().itens, n, direcao) });
  }

  protected adicionarItem(): void {
    this.mudar({ itens: [...this.secao().itens, itemNovo()] });
    focarDepois(this.injector, () => primeiroControle(this.linhas().at(-1)));
  }

  protected removerItem(n: number): void {
    this.mudar({ itens: this.secao().itens.filter((_, i) => i !== n) });
    focarAposRemover(
      this.injector,
      () => this.linhas(),
      n,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar]"),
    );
  }

  private linhas(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-linha]"));
  }
}
