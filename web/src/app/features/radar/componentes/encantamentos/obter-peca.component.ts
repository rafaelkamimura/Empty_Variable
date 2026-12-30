import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type CustoTotal, custoDe, soma, type Variante } from "@betel/radar";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import type { Contagem } from "../../data/fabricacao";
import type { NovoPedido } from "../../data/lista";
import { fabricacoesDe, nomeDoItem, type Oficina, type PecaDaOficina } from "../../data/oficina";
import { pedidoDaPeca } from "../../data/pedidos";
import { CustoComponent } from "./custo.component";
import { IconeItemComponent } from "./icone-item.component";
import { MateriaisComponent } from "./materiais.component";

/** Como a peça se consegue: fabricar, gravar ou reformar outra, com o custo de cada passo. */
@Component({
  selector: "app-obter-peca",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BotaoComponent, CustoComponent, IconeItemComponent, MateriaisComponent],
  template: `
    <h3>{{ reforma() ? "Como reformar a peça" : "Como conseguir a peça" }}</h3>
    <ul>
      @for (f of passos(); track $index) {
        <li>
          <div class="passo">
            <app-icone-item [icones]="oficina().icones" [item]="f.item" />
            <div>
              <strong>{{ f.nome }}</strong>
              @if (f.origem) {
                <span class="nota">{{ f.origem }} vira {{ peca().nome }}</span>
              }
              @if (f.onde) {
                <span class="nota">{{ f.onde }}</span>
              }
              @if (f.vira; as v) {
                <a
                  [routerLink]="[]"
                  [queryParams]="{ sistema: v[0], peca: v[1], item: null }"
                  queryParamsHandling="merge"
                  >{{ v[2] }}</a
                >
              }
            </div>
          </div>
          <app-materiais [oficina]="oficina()" [custo]="f.custo" />
        </li>
      }
    </ul>
    @if (contagem().fabricando || passos().length > 1) {
      <h4>{{ contagem().fabricando ? "Do zero, tudo somado" : "Tudo somado" }}</h4>
    }
    <app-custo
      [oficina]="oficina()"
      [custo]="total()"
      [contagem]="contagem()"
      (fabricando)="fabricando.emit($event)"
      (receita)="receita.emit($event)"
    />
    <div><button uiBotao (click)="enviar()">Mandar para Crafts e materiais</button></div>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h3,
    h4 {
      margin: 0;
      color: var(--texto-forte);
    }
    h3 {
      font-size: var(--fs-l);
    }
    h4 {
      font-size: var(--fs-m);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-2) var(--esp-4);
      align-items: center;
      padding-block: var(--esp-2);
      border-block-start: 1px solid var(--borda);
    }
    .passo {
      display: flex;
      align-items: flex-start;
      gap: var(--esp-2);
    }
    .nota {
      display: block;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .passo a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      font-size: var(--fs-s);
    }
    @container conteudo (min-width: 761px) {
      li {
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
      }
    }
  `,
})
export class ObterPecaComponent {
  readonly oficina = input.required<Oficina>();
  readonly variante = input.required<Variante>();
  readonly peca = input.required<PecaDaOficina>();
  readonly contagem = input.required<Contagem>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();
  readonly mandar = output<NovoPedido>();

  private readonly fabricacoes = computed(() => fabricacoesDe(this.variante(), this.peca().item));
  protected readonly reforma = computed(() => this.fabricacoes().some((f) => f.de !== undefined));
  protected readonly passos = computed(() =>
    this.fabricacoes().map((f) => ({
      nome: f.r,
      item: f.peca ?? this.peca().item,
      origem: f.de === undefined ? null : nomeDoItem(this.oficina(), f.de),
      onde: f.onde,
      vira: f.vira,
      custo: custoDe(f),
    })),
  );
  /** As alternativas ficam fora: a pessoa faz uma ou outra. */
  protected readonly total = computed(() =>
    this.fabricacoes()
      .filter((f) => !f.alternativa)
      .reduce((t, f) => soma(t, custoDe(f)), { z: 0 } as CustoTotal),
  );

  protected enviar(): void {
    this.mandar.emit(pedidoDaPeca(this.oficina(), this.variante(), this.peca()));
  }
}
