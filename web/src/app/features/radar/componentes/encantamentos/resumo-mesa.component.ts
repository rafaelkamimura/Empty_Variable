import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { custoDe, type Variante } from "@betel/radar";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import type { Contagem } from "../../data/fabricacao";
import type { AcaoDaMesa, Mesa } from "../../data/mesa";
import { contar, porcentagem } from "../../data/numeros";
import type { Oficina } from "../../data/oficina";
import { CustoComponent } from "./custo.component";
import { IconeItemComponent } from "./icone-item.component";
import { MateriaisComponent } from "./materiais.component";

/** O que já foi gasto na peça, os últimos resultados e como recomeçar. */
@Component({
  selector: "app-resumo-mesa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CustoComponent, IconeItemComponent, MateriaisComponent],
  template: `
    <section aria-labelledby="encantos-gasto">
      <h3 id="encantos-gasto">Gasto até aqui</h3>
      @if (gastou()) {
        <p data-testid="encantos-tentativas">{{ frase() }}</p>
        <app-custo
          [oficina]="oficina()"
          [custo]="mesa().gasto"
          [contagem]="contagem()"
          (fabricando)="fabricando.emit($event)"
          (receita)="receita.emit($event)"
        />
      } @else {
        <p>Nada ainda. Comece pelo slot {{ primeiro() }}.</p>
      }
      <div class="acoes">
        @if (variante().reset) {
          <button uiBotao [disabled]="vazia()" (click)="acao.emit({ tipo: 'resetar' })">
            {{ rotuloDoReset() }}
          </button>
          <app-materiais [oficina]="oficina()" [custo]="custoDoReset()" />
        } @else {
          <button uiBotao [disabled]="vazia()" (click)="acao.emit({ tipo: 'outra-peca' })">
            Começar em outra peça
          </button>
          <span class="nota">Este sistema não tem reset.</span>
        }
        <button uiBotao variante="fantasma" [disabled]="!gastou()" (click)="acao.emit({ tipo: 'zerar' })">
          Zerar tudo
        </button>
      </div>
    </section>
    <section aria-labelledby="encantos-registros">
      <h3 id="encantos-registros">Últimos resultados</h3>
      <ul role="log" aria-live="polite" aria-relevant="additions" data-testid="encantos-registros">
        @for (r of mesa().registros; track r.id) {
          <li [class.bom]="r.tom === 'bom'" [class.ruim]="r.tom === 'ruim'">
            @if (r.item) {
              <app-icone-item [icones]="oficina().icones" [item]="r.item" />
            }
            {{ r.texto }}
          </li>
        } @empty {
          <li class="nota">Os resultados aparecem aqui.</li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
      gap: var(--esp-4);
      align-items: start;
    }
    section {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h3 {
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    p {
      margin: 0;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2) var(--esp-3);
    }
    .nota {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    ul {
      max-height: 320px;
      scrollbar-width: thin;
      scrollbar-color: var(--borda-forte) transparent;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
      font-size: var(--fs-s);
    }
    li {
      display: flex;
      align-items: center;
      gap: var(--esp-2);
      padding-block: var(--esp-1);
    }
    .bom {
      color: var(--sucesso);
    }
    .ruim {
      color: var(--erro);
    }
  `,
})
export class ResumoMesaComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly mesa = input.required<Mesa>();
  readonly contagem = input.required<Contagem>();
  readonly acao = output<AcaoDaMesa>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();

  protected readonly primeiro = computed(() => this.variante().slots[0]?.n);
  protected readonly vazia = computed(() => Object.keys(this.mesa().encantos).length === 0);
  protected readonly gastou = computed(() => this.mesa().tentativas > 0);
  protected readonly frase = computed(() => {
    const { tentativas, resets } = this.mesa();
    const partes = [contar(tentativas, "tentativa", "tentativas")];
    if (resets > 0) partes.push(contar(resets, "reset", "resets"));
    return partes.join(" e ");
  });
  protected readonly custoDoReset = computed(() => custoDe(this.variante().reset ?? {}));
  protected readonly rotuloDoReset = computed(() => {
    const p = this.variante().reset?.p ?? 1;
    return `Resetar os encantos${p < 1 ? ` (${porcentagem(p)})` : ""}`;
  });
}
