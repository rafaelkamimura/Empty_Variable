import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
} from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { focarAposRemover, focarDepois, primeiroControle } from "../../../shared/ui/formulario/foco";
import { GrupoCamposComponent } from "../../../shared/ui/grupo-campos/grupo-campos.component";
import { numeroDoEvento, valorDoEvento } from "../../../shared/utils/evento";
import { campoEncontro, type EncontroEditavel, novoEncontro } from "../data/versao-instancia";

/**
 * Encontros de uma versão (D44): chefe ou modo, cada um com o multiplicador dos pontos. Sempre fica
 * ao menos um. Ao adicionar, o foco vai para a linha nova; ao remover, para a seguinte.
 */
@Component({
  selector: "app-editor-encontros",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, GrupoCamposComponent],
  template: `
    @let e = erros();
    @for (enc of encontros(); track enc.chave; let i = $index) {
      <ui-grupo-campos [legenda]="'Encontro ' + (i + 1)" larguraCampo="p" data-linha>
        <ui-campo rotulo="Encontro" [erro]="e.get(campo(enc.chave, 'nome'))">
          <input
            uiCampo
            maxlength="40"
            [attr.data-campo]="campo(enc.chave, 'nome')"
            [value]="enc.nome"
            (input)="mudar(i, { nome: valor($event) })"
          />
        </ui-campo>
        <ui-campo rotulo="Multiplicador (×)" [erro]="e.get(campo(enc.chave, 'multiplicador'))">
          <input
            uiCampo
            type="number"
            inputmode="decimal"
            min="0.01"
            step="0.01"
            [attr.data-campo]="campo(enc.chave, 'multiplicador')"
            [value]="enc.multiplicador ?? ''"
            (input)="mudar(i, { multiplicador: numero($event) })"
          />
        </ui-campo>
        @if (encontros().length > 1) {
          <button
            uiBotao
            slot="acoes"
            variante="fantasma"
            tamanho="p"
            type="button"
            data-acao="remover"
            [attr.aria-label]="'Remover encontro ' + (enc.nome || i + 1)"
            (click)="remover(i)"
          >
            Remover
          </button>
        }
      </ui-grupo-campos>
    }
    <div>
      <button uiBotao type="button" data-acao="adicionar" (click)="adicionar()">Adicionar encontro</button>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
  `,
})
export class EditorEncontrosComponent {
  readonly encontros = model.required<readonly EncontroEditavel[]>();
  /** Mensagem de erro visível por campo (`data-campo`). */
  readonly erros = input<ReadonlyMap<string, string>>(new Map());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly campo = campoEncontro;
  protected readonly valor = valorDoEvento;
  protected readonly numero = numeroDoEvento;

  protected mudar(i: number, parte: Partial<EncontroEditavel>): void {
    this.encontros.update((lista) => lista.map((e, n) => (n === i ? { ...e, ...parte } : e)));
  }

  protected adicionar(): void {
    this.encontros.update((lista) => [...lista, novoEncontro()]);
    focarDepois(this.injector, () => primeiroControle(this.linhas().at(-1)));
  }

  protected remover(i: number): void {
    this.encontros.update((lista) => lista.filter((_, n) => n !== i));
    focarAposRemover(
      this.injector,
      () => this.linhas(),
      i,
      () => this.host.querySelector<HTMLElement>("[data-acao=adicionar]"),
    );
  }

  private linhas(): Element[] {
    return Array.from(this.host.querySelectorAll("[data-linha]"));
  }
}
