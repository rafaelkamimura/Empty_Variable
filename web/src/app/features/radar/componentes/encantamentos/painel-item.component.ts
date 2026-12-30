import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from "@angular/core";
import { PainelLateralComponent } from "../../../../shared/ui/painel-lateral/painel-lateral.component";
import { fichaDoItem } from "../../data/ficha-item";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { FichaItemComponent } from "./ficha-item.component";

/** O painel com a ficha do item aberto no endereço (`?item=`), e o caminho de volta entre fichas. */
@Component({
  selector: "app-painel-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FichaItemComponent, PainelLateralComponent],
  template: `
    <ui-painel-lateral
      [titulo]="ficha()?.nome ?? 'Item'"
      [aberto]="ficha() !== null"
      (fechar)="fechar.emit()"
    >
      @if (ficha(); as f) {
        <app-ficha-item [oficina]="oficina()" [ficha]="f" [anterior]="anterior()" />
      }
    </ui-painel-lateral>
  `,
})
export class PainelItemComponent {
  readonly oficina = input.required<Oficina>();
  /** Id do item, como veio do endereço. */
  readonly item = input.required<string | undefined>();
  readonly fechar = output();

  protected readonly ficha = computed(() => {
    const item = Number(this.item());
    return item ? fichaDoItem(this.oficina(), item) : null;
  });
  /** Os itens abertos em sequência, para dar para voltar. */
  private readonly trilha = signal<readonly number[]>([]);
  protected readonly anterior = computed(() => {
    const item = this.trilha().at(-2);
    return item === undefined ? null : { item, nome: nomeDoItem(this.oficina(), item) };
  });

  constructor() {
    effect(() => {
      const item = this.ficha()?.item;
      this.trilha.update((t) => {
        if (item === undefined) return [];
        if (t.at(-1) === item) return t;
        return t.at(-2) === item ? t.slice(0, -1) : [...t, item];
      });
    });
  }
}
