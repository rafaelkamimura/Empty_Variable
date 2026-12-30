import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { CustoTotal } from "@betel/radar";
import { itensDoCusto } from "../../data/fabricacao";
import { numero, zenyExato } from "../../data/numeros";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { IconeItemComponent } from "./icone-item.component";

/**
 * Um custo por extenso: o zeny e cada material. Cada material abre a ficha do item, que fica no
 * endereço da página (`?item=`).
 */
@Component({
  selector: "app-materiais",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconeItemComponent],
  template: `
    <ul [class.coluna]="coluna()">
      @if (custo().z > 0) {
        <li>
          <strong>{{ zeny() }}</strong>
        </li>
      }
      @for (m of itens(); track m.item) {
        <li>
          <a
            [routerLink]="[]"
            [queryParams]="{ item: m.item }"
            queryParamsHandling="merge"
            aria-haspopup="dialog"
          >
            <app-icone-item [icones]="oficina().icones" [item]="m.item" />
            <span>{{ m.quantidade }} {{ m.nome }}</span>
          </a>
        </li>
      } @empty {
        @if (custo().z <= 0) {
          <li class="nada">Sem custo</li>
        }
      }
    </ul>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-1) var(--esp-4);
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: var(--fs-s);
      font-variant-numeric: tabular-nums;
    }
    ul.coluna {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
    }
    li {
      min-width: 0;
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      min-height: 40px;
      color: var(--texto);
      text-decoration-color: var(--borda-forte);
      overflow-wrap: anywhere;
    }
    a:hover {
      color: var(--texto-forte);
      text-decoration-color: currentColor;
    }
    .nada {
      color: var(--texto-suave);
    }
  `,
})
export class MateriaisComponent {
  readonly oficina = input.required<Oficina>();
  readonly custo = input.required<CustoTotal>();
  /** Em colunas alinhadas, para listas longas. */
  readonly coluna = input(false, { transform: booleanAttribute });

  protected readonly zeny = computed(() => zenyExato(this.custo().z));
  protected readonly itens = computed(() =>
    itensDoCusto(this.custo()).map((i) => ({
      item: i.item,
      quantidade: numero(i.quantidade),
      nome: nomeDoItem(this.oficina(), i.item),
    })),
  );
}
