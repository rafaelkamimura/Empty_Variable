import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { custoDe, type Entrada, type Variante } from "@betel/radar";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import { fraseDaChance, voltaAte } from "../../data/chances";
import type { AcaoDaMesa, Mesa } from "../../data/mesa";
import {
  exigirSlot,
  linhasDaEntrada,
  type MetaDoRadar,
  nivelMaximoDoSorteio,
  QUALQUER,
} from "../../data/meta";
import type { Oficina } from "../../data/oficina";
import { MateriaisComponent } from "./materiais.component";
import { TabelaChancesComponent } from "./tabela-chances.component";

/** O que a pessoa quer que saia no sorteio de um slot. */
export interface DesejoDoSorteio {
  readonly slot: number;
  readonly via: number;
  readonly linha?: string;
  readonly min?: number;
}

/** Sortear um slot vazio, uma vez ou até sair o que a pessoa quer, com as chances à vista. */
@Component({
  selector: "app-entrada-sorteio",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    MateriaisComponent,
    TabelaChancesComponent,
  ],
  template: `
    <div class="uma">
      <button
        uiBotao
        [variante]="principal() ? 'principal' : 'secundario'"
        (click)="acao.emit({ tipo: 'sortear', slot: slot().n, via: via() })"
        data-testid="encantos-sortear"
      >
        {{ entrada().r }}
      </button>
      <app-materiais [oficina]="oficina()" [custo]="custo()" />
    </div>
    @if (variante().reset) {
      <div class="repetir">
        <ui-campo rotulo="Quero que saia">
          <select uiCampo (change)="querer({ linha: valorDe($event) })" data-testid="encantos-desejo">
            <option [value]="qualquer" [selected]="desejada() === qualquer">Qualquer um</option>
            @for (l of linhas(); track l.id) {
              <option [value]="l.id" [selected]="desejada() === l.id">{{ l.nome }}</option>
            }
          </select>
        </ui-campo>
        @if (niveis().length > 1) {
          <ui-campo rotulo="Nível mínimo">
            <select uiCampo (change)="querer({ min: +valorDe($event) })">
              @for (n of niveis(); track n) {
                <option [value]="n" [selected]="n === minimo()">
                  {{ n === 1 ? "Qualquer nível" : "Nível " + n + (n < niveis().length ? " ou mais" : "") }}
                </option>
              }
            </select>
          </ui-campo>
        }
        <button
          uiBotao
          (click)="acao.emit({ tipo: 'repetir', slot: slot().n, via: via() })"
          data-testid="encantos-repetir"
        >
          Repetir até sair
        </button>
      </div>
      @if (volta(); as v) {
        <p data-testid="encantos-volta">
          @if (v.partes.length > 1) {
            Se falhar, o reset apaga todos os slots, e cada volta precisa de tudo de novo:
            {{ v.partes.join("; ") }}. <strong>Chance por volta: {{ v.chance }}.</strong>
          } @else {
            Chance por tentativa: {{ v.chance }}.
          }
        </p>
      }
    }
    <details>
      <summary>Chances de cada encanto</summary>
      <app-tabela-chances [icones]="oficina().icones" [slot]="slot()" [entrada]="entrada()" />
    </details>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
    }
    .uma,
    .repetir {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2) var(--esp-3);
    }
    .repetir {
      align-items: end;
    }
    .repetir ui-campo {
      flex: 1 1 140px;
    }
    p {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    summary {
      padding-block: var(--esp-3);
      font-size: var(--fs-s);
      font-weight: 600;
      color: var(--texto-suave);
      cursor: pointer;
    }
  `,
})
export class EntradaSorteioComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly mesa = input.required<Mesa>();
  readonly metas = input.required<readonly MetaDoRadar[]>();
  /** Número do slot. */
  readonly numero = input.required<number>();
  /** Posição da entrada no slot. */
  readonly via = input.required<number>();
  /** A primeira entrada do próximo slot é a ação principal da tela. */
  readonly principal = input(false);
  readonly acao = output<AcaoDaMesa>();
  readonly desejo = output<DesejoDoSorteio>();

  protected readonly qualquer = QUALQUER;
  protected readonly slot = computed(() => exigirSlot(this.variante(), this.numero()));
  protected readonly entrada = computed((): Entrada => {
    const e = this.slot().entrar[this.via()];
    if (!e) throw new Error(`Slot ${this.numero()} não tem a entrada ${this.via()}`);
    return e;
  });
  protected readonly custo = computed(() => custoDe(this.entrada()));
  protected readonly linhas = computed(() => linhasDaEntrada(this.slot(), this.entrada()));
  protected readonly niveis = computed(() =>
    Array.from({ length: nivelMaximoDoSorteio(this.entrada()) }, (_, i) => i + 1),
  );
  /** A meta do slot, se é desta entrada. */
  private readonly meta = computed(() =>
    this.metas().find((m) => m.n === this.numero() && m.via === this.via()),
  );
  protected readonly desejada = computed(() => {
    const linhas = this.meta()?.linhas ?? [];
    return linhas.length === 1 ? (linhas[0] ?? QUALQUER) : QUALQUER;
  });
  protected readonly minimo = computed(() => this.meta()?.min ?? 1);
  /** Null quando qualquer resultado serve: não há o que repetir. */
  protected readonly volta = computed(() => {
    const slots = voltaAte(this.mesa().encantos, this.variante(), this.metas(), this.numero(), this.via());
    const chance = slots.reduce((p, s) => p * s.chance, 1);
    if (slots.length === 1 && chance >= 1) return null;
    return {
      chance: fraseDaChance(chance),
      partes: slots.map((s) => `slot ${s.slot.n}, ${s.quer} (${fraseDaChance(s.chance)})`),
    };
  });

  protected querer(mudanca: { linha?: string; min?: number }): void {
    this.desejo.emit({ slot: this.numero(), via: this.via(), ...mudanca });
  }

  protected valorDe(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}
