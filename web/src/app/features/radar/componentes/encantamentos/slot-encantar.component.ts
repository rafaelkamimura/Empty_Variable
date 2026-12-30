import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Variante } from "@betel/radar";
import type { AcaoDaMesa, Mesa } from "../../data/mesa";
import { exigirLinha, exigirSlot, type MetaDoRadar } from "../../data/meta";
import { nivelDe, nomeNoNivel, type Oficina } from "../../data/oficina";
import { EncantoColocadoComponent } from "./encanto-colocado.component";
import { EntradaEscolhaComponent } from "./entrada-escolha.component";
import { type DesejoDoSorteio, EntradaSorteioComponent } from "./entrada-sorteio.component";
import { IconeItemComponent } from "./icone-item.component";

/** Um slot da peça: vazio com as formas de encantar, esperando o anterior ou com o encanto. */
@Component({
  selector: "app-slot-encantar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    EncantoColocadoComponent,
    EntradaEscolhaComponent,
    EntradaSorteioComponent,
    IconeItemComponent,
  ],
  host: {
    role: "group",
    "[attr.aria-label]": "'Slot ' + numero()",
    "[class.espera]": "!encanto() && !vez()",
    "[class.bom]": "resultado() === true",
    "[class.ruim]": "resultado() === false",
  },
  template: `
    <header>
      @if (atual(); as a) {
        <app-icone-item [icones]="oficina().icones" [item]="a.item" ampliado />
      }
      <div>
        <h3>Slot {{ numero() }}</h3>
        @if (atual(); as a) {
          <a
            [routerLink]="[]"
            [queryParams]="{ item: a.item }"
            queryParamsHandling="merge"
            aria-haspopup="dialog"
            data-testid="encantos-atual"
            >{{ a.nome }}</a
          >
        } @else {
          <span class="estado">{{ vez() ? "Vazio" : "Espera o slot " + proximo() }}</span>
        }
      </div>
    </header>
    @if (encanto(); as e) {
      <app-encanto-colocado
        [oficina]="oficina()"
        [slot]="slot()"
        [encanto]="e"
        [meta]="meta()"
        (acao)="acao.emit($event)"
      />
    } @else if (vez()) {
      @for (entrada of slot().entrar; track $index) {
        @if (entrada.tipo === "sorteio") {
          <app-entrada-sorteio
            [oficina]="oficina()"
            [variante]="variante()"
            [mesa]="mesa()"
            [metas]="metas()"
            [numero]="numero()"
            [via]="$index"
            [principal]="$first"
            (acao)="acao.emit($event)"
            (desejo)="desejo.emit($event)"
          />
        } @else {
          <app-entrada-escolha
            [oficina]="oficina()"
            [slot]="slot()"
            [entrada]="entrada"
            [via]="$index"
            (acao)="acao.emit($event)"
          />
        }
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      gap: var(--esp-3);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    :host(.espera) {
      border-style: dashed;
      background: transparent;
    }
    :host(.bom) {
      border-color: var(--sucesso);
    }
    :host(.ruim) {
      border-color: var(--erro);
    }
    header {
      display: flex;
      align-items: center;
      gap: var(--esp-3);
      min-width: 0;
    }
    h3 {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      font-size: var(--fs-l);
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .estado {
      font-weight: 600;
      color: var(--texto-forte);
    }
  `,
})
export class SlotEncantarComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly mesa = input.required<Mesa>();
  readonly metas = input.required<readonly MetaDoRadar[]>();
  readonly numero = input.required<number>();
  /** O primeiro slot vazio; null quando todos têm encanto. */
  readonly proximo = input.required<number | null>();
  readonly acao = output<AcaoDaMesa>();
  readonly desejo = output<DesejoDoSorteio>();

  protected readonly slot = computed(() => exigirSlot(this.variante(), this.numero()));
  protected readonly vez = computed(() => this.proximo() === this.numero());
  protected readonly encanto = computed(() => this.mesa().encantos[this.numero()] ?? null);
  protected readonly meta = computed(() => this.metas().find((m) => m.n === this.numero()));
  protected readonly atual = computed(() => {
    const e = this.encanto();
    if (!e) return null;
    const linha = exigirLinha(this.slot(), e.linha);
    return { nome: nomeNoNivel(linha, e.nivel), item: nivelDe(linha, e.nivel)[0] };
  });
  /** Se a última tentativa foi neste slot, se deu certo. O registro diz o mesmo por escrito. */
  protected readonly resultado = computed(() => {
    const { ultimo } = this.mesa();
    return ultimo?.slot === this.numero() ? ultimo.bom : null;
  });
}
