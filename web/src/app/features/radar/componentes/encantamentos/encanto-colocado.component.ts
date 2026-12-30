import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { Slot } from "@betel/radar";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import { type EncantoColocado, opcoesDeSubida } from "../../data/chances";
import type { AcaoDaMesa } from "../../data/mesa";
import { exigirLinha, type MetaDoRadar } from "../../data/meta";
import { porcentagem } from "../../data/numeros";
import { nivelDe, nomeNoNivel, type Oficina, rotuloDoNivel } from "../../data/oficina";
import { MateriaisComponent } from "./materiais.component";

/** O encanto que está no slot: o que faz e as formas de subir de nível. */
@Component({
  selector: "app-encanto-colocado",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CampoComponent, CampoControleDirective, MateriaisComponent],
  template: `
    @if (efeito(); as e) {
      <p class="efeito">{{ e }}</p>
    }
    @for (o of subidas(); track o.indice) {
      <div class="subida">
        <button
          uiBotao
          (click)="acao.emit({ tipo: 'subir', slot: slot().n, subida: o.indice })"
          data-testid="encantos-subir"
        >
          {{ o.rotulo }} ({{ o.chance }})
        </button>
        <p>{{ o.resultados.join(", ") }}</p>
        <app-materiais [oficina]="oficina()" [custo]="o.custo" />
      </div>
    }
    @if (paradas().length > 0) {
      <div class="ate">
        <ui-campo rotulo="Repetir até chegar a">
          <select uiCampo #parada data-testid="encantos-parada">
            @for (p of paradas(); track p.nivel) {
              <option [value]="p.nivel" [selected]="p.nivel === paradaInicial()">{{ p.rotulo }}</option>
            }
          </select>
        </ui-campo>
        <button
          uiBotao
          (click)="acao.emit({ tipo: 'subir-ate', slot: slot().n, nivel: +parada.value })"
          data-testid="encantos-subir-ate"
        >
          Repetir
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
    }
    .efeito {
      margin: 0;
      color: var(--texto-forte);
      overflow-wrap: anywhere;
    }
    .subida {
      display: grid;
      justify-items: start;
      gap: var(--esp-1);
      padding-block-start: var(--esp-3);
      border-block-start: 1px solid var(--borda);
    }
    .subida p {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .ate {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: var(--esp-2);
    }
    .ate ui-campo {
      flex: 1 1 140px;
    }
  `,
})
export class EncantoColocadoComponent {
  readonly oficina = input.required<Oficina>();
  readonly slot = input.required<Slot>();
  readonly encanto = input.required<EncantoColocado>();
  /** A meta do slot sugere onde parar de subir. */
  readonly meta = input<MetaDoRadar>();
  readonly acao = output<AcaoDaMesa>();

  private readonly linha = computed(() => exigirLinha(this.slot(), this.encanto().linha));
  /** Vazio quando o nome do encanto já é o efeito, como em "FOR +3". */
  protected readonly efeito = computed(() => {
    const { nivel } = this.encanto();
    const texto = nivelDe(this.linha(), nivel)[1];
    return texto === nomeNoNivel(this.linha(), nivel) ? "" : texto;
  });
  protected readonly subidas = computed(() =>
    opcoesDeSubida(this.slot(), this.encanto()).map((o) => ({ ...o, chance: porcentagem(o.chance) })),
  );
  /** Os níveis acima do atual, quando dá para subir sem trocar de encanto. */
  protected readonly paradas = computed(() => {
    const linha = this.linha();
    if (this.subidas().length === 0 || linha.soSubindo) return [];
    return linha.niveis
      .map((_, i) => i + 1)
      .filter((nivel) => nivel > this.encanto().nivel)
      .map((nivel) => ({ nivel, rotulo: rotuloDoNivel(linha, nivel) }));
  });
  protected readonly paradaInicial = computed(() => {
    const meta = this.meta();
    const alvo = meta?.linhas.includes(this.encanto().linha) ? meta.alvo : 0;
    return Math.min(this.linha().niveis.length, Math.max(this.encanto().nivel + 1, alvo));
  });
}
