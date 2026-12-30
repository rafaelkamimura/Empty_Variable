import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Entrada, Icones, Slot } from "@betel/radar";
import { TabelaDirective } from "../../../../shared/ui/tabela/tabela.directive";
import { linhasDaEntrada } from "../../data/meta";
import { porcentagem } from "../../data/numeros";
import { IconeItemComponent } from "./icone-item.component";

/** A chance de cada encanto no sorteio, por nível. */
@Component({
  selector: "app-tabela-chances",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconeItemComponent, TabelaDirective],
  template: `
    <table uiTabela padrao aria-label="Chances do sorteio">
      <thead>
        <tr>
          <th scope="col">Encanto</th>
          @for (n of niveis(); track n) {
            <th scope="col" class="numero">{{ niveis().length > 1 ? "Nv " + n : "Chance" }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (l of linhas(); track l.id) {
          <tr>
            <td>
              <a
                [routerLink]="[]"
                [queryParams]="{ item: l.item }"
                queryParamsHandling="merge"
                aria-haspopup="dialog"
              >
                <app-icone-item [icones]="icones()" [item]="l.item" />
                {{ l.nome }}
              </a>
            </td>
            @for (chance of l.chances; track $index) {
              <td class="numero">{{ chance }}</td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: block;
      font-size: var(--fs-s);
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      color: var(--texto);
      text-decoration-color: var(--borda-forte);
    }
  `,
})
export class TabelaChancesComponent {
  readonly icones = input.required<Icones>();
  readonly slot = input.required<Slot>();
  readonly entrada = input.required<Entrada>();

  protected readonly niveis = computed(() =>
    [...new Set((this.entrada().tab ?? []).map(([, n]) => n))].sort((a, b) => a - b),
  );
  protected readonly linhas = computed(() =>
    linhasDaEntrada(this.slot(), this.entrada()).map((l) => ({
      id: l.id,
      nome: l.nome,
      item: l.niveis[0]?.[0] ?? 0,
      chances: this.niveis().map((n) => {
        const chance = (this.entrada().tab ?? []).find((t) => t[0] === l.id && t[1] === n)?.[2];
        return chance === undefined ? "—" : porcentagem(chance / 100);
      }),
    })),
  );
}
