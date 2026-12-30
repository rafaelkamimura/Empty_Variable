import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { CustoTotal } from "@betel/radar";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { passosDaFabricacao } from "../../data/fabricacao";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { MateriaisComponent } from "./materiais.component";

/** Cada item a fabricar para pagar um custo, com o que ele gasta. */
@Component({
  selector: "app-passos-fabricacao",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, MateriaisComponent],
  template: `
    <ul data-testid="encantos-passos">
      @for (p of passos(); track p.item) {
        <li [class.fora]="!p.naConta">
          <app-materiais [oficina]="oficina()" [custo]="p.produto" />
          <span class="de">{{ p.naConta ? "usa" : "usaria" }}</span>
          <app-materiais [oficina]="oficina()" [custo]="p.custo" />
          @if (p.receita.manual; as porque) {
            <p>
              {{ porque }}
              <button
                uiBotao
                tamanho="p"
                [attr.aria-pressed]="p.naConta"
                [attr.aria-label]="'Somar na conta a fabricação de ' + p.nome"
                (click)="receita.emit(p.item)"
              >
                {{ p.naConta ? "Tirar da conta" : "Somar na conta" }}
              </button>
            </p>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-1) var(--esp-3);
      align-items: center;
      padding-block: var(--esp-2);
      border-block-start: 1px solid var(--borda);
    }
    .de,
    p {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    p {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
    }
    .fora {
      border-block-start-style: dashed;
    }
    @container conteudo (min-width: 761px) {
      li {
        grid-template-columns: minmax(0, 2fr) auto minmax(0, 3fr);
      }
    }
  `,
})
export class PassosFabricacaoComponent {
  readonly oficina = input.required<Oficina>();
  readonly custo = input.required<CustoTotal>();
  /** Receitas opcionais que estão na conta. */
  readonly manuais = input.required<readonly number[]>();
  /** Pôr ou tirar da conta uma receita opcional. */
  readonly receita = output<number>();

  protected readonly passos = computed(() =>
    passosDaFabricacao(this.custo(), this.oficina().receitaDe, this.manuais()).map((p) => ({
      ...p,
      nome: nomeDoItem(this.oficina(), p.item),
      produto: { z: 0, [p.item]: p.quantidade },
    })),
  );
}
