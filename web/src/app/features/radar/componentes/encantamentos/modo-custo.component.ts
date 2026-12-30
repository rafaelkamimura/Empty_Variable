import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from "@angular/core";
import type { Variante } from "@betel/radar";
import { AvisoComponent } from "../../../../shared/ui/aviso/aviso.component";
import { encruzilhadasDe, type Extras, fazerConta, montarPedido, simular } from "../../data/conta";
import type { Contagem } from "../../data/fabricacao";
import { exigirSlot, type MetaDoRadar } from "../../data/meta";
import type { MudancaDaMeta } from "../../data/meta-edicao";
import { fabricacoesDe, type Oficina, type PecaDaOficina } from "../../data/oficina";
import { ResultadoMetaComponent, type Variacao } from "./resultado-meta.component";
import { SlotMetaComponent } from "./slot-meta.component";

/** Quanto custa chegar aos encantos que a pessoa quer, em média e com sorte ou azar. */
@Component({
  selector: "app-modo-custo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoComponent, ResultadoMetaComponent, SlotMetaComponent],
  template: `
    <div class="slots" data-testid="meta-slots">
      @for (s of slots(); track s.meta.n) {
        <app-slot-meta
          [oficina]="oficina()"
          [slot]="s.slot"
          [meta]="s.meta"
          [encruzilhadas]="s.encruzilhadas"
          (mudanca)="mudanca.emit($event)"
        />
      }
    </div>
    <section class="conta" aria-labelledby="meta-conta">
      <h3 id="meta-conta">{{ titulo() }}</h3>
      @if (somarPeca() || variante().refino) {
        <div class="extras">
          @if (somarPeca(); as fabricar) {
            <label>
              <input
                type="checkbox"
                [checked]="extras().peca"
                (change)="extrasMudaram.emit({ peca: marcado($event), refino: extras().refino })"
              />
              Somar a peça: {{ fabricar }}
            </label>
          }
          @if (variante().refino; as r) {
            <label>
              <input
                type="checkbox"
                [checked]="extras().refino"
                (change)="extrasMudaram.emit({ peca: extras().peca, refino: marcado($event) })"
              />
              Somar o refino garantido de +{{ r.de }} a +{{ r.ate }}
            </label>
          }
        </div>
      }
      @let c = conta();
      @switch (c.tipo) {
        @case ("vazia") {
          <p role="status">Inclua pelo menos um slot na conta.</p>
        }
        @case ("impossivel") {
          <ui-aviso tom="alerta" titulo="Não dá para chegar a essa meta" data-testid="meta-impossivel"
            >{{ c.motivo }} Baixe o nível ou marque mais opções.</ui-aviso
          >
        }
        @case ("pronta") {
          <app-resultado-meta
            [oficina]="oficina()"
            [custo]="c.custo"
            [variacao]="variacao()"
            [contagem]="contagem()"
            [comReset]="variante().reset !== null"
            (fabricando)="fabricando.emit($event)"
            (receita)="receita.emit($event)"
          />
        }
      }
    </section>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-4);
      min-width: 0;
    }
    .slots {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
      gap: var(--esp-4);
      align-items: start;
    }
    .conta {
      display: grid;
      gap: var(--esp-4);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h3,
    p {
      margin: 0;
    }
    h3 {
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    .extras {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-1) var(--esp-5);
    }
    label {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      min-height: 40px;
      font-size: var(--fs-s);
      cursor: pointer;
    }
  `,
})
export class ModoCustoComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly peca = input.required<PecaDaOficina>();
  readonly metas = input.required<readonly MetaDoRadar[]>();
  readonly extras = input.required<Extras>();
  readonly contagem = input.required<Contagem>();
  readonly mudanca = output<MudancaDaMeta>();
  readonly extrasMudaram = output<Extras>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();

  private readonly pedido = computed(() =>
    montarPedido(this.variante(), this.peca().item, this.metas(), this.extras()),
  );
  protected readonly conta = computed(() => fazerConta(this.pedido()));
  protected readonly variacao = signal<Variacao>(null);

  protected readonly titulo = computed(() => {
    const c = this.conta();
    return c.tipo === "pronta" && c.custo.sorte ? "Quanto custa, em média" : "Quanto custa";
  });
  protected readonly slots = computed(() => {
    const conta = this.conta();
    return this.metas().map((meta) => ({
      meta,
      slot: exigirSlot(this.variante(), meta.n),
      encruzilhadas: conta.tipo === "pronta" ? encruzilhadasDe(this.variante(), conta.custo, meta.n) : [],
    }));
  });
  /** O que se faz para ter a peça: "fabricar o anel e gravar a runa". Vazio quando ela não se fabrica. */
  protected readonly somarPeca = computed(() =>
    fabricacoesDe(this.variante(), this.peca().item)
      .filter((f) => f.alternativa !== true)
      .map((f) => f.r.charAt(0).toLowerCase() + f.r.slice(1))
      .join(" e "),
  );

  constructor() {
    effect((onCleanup) => {
      const pedido = this.pedido();
      const conta = this.conta();
      this.variacao.set(null);
      if (conta.tipo !== "pronta" || !conta.custo.sorte) return;
      onCleanup(simular(pedido, (rodadas) => this.variacao.set(rodadas ?? "demais")));
    });
  }

  protected marcado(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }
}
