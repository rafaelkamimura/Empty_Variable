import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { custoDe, type Entrada, type Linha, type Slot } from "@betel/radar";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import type { AcaoDaMesa } from "../../data/mesa";
import { linhasDaEntrada } from "../../data/meta";
import { agruparLinhas } from "../../data/opcoes";
import type { Oficina } from "../../data/oficina";
import { IconeItemComponent } from "./icone-item.component";
import { MateriaisComponent } from "./materiais.component";

/** A partir de quantas opções vale ter filtro. */
const OPCOES_COM_FILTRO = 15;

/** Escolher o encanto de um slot vazio: sempre funciona, e cada opção mostra o que faz. */
@Component({
  selector: "app-entrada-escolha",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CampoComponent, CampoControleDirective, IconeItemComponent, MateriaisComponent],
  template: `
    <p class="como">
      @if (varias()) {
        <strong>{{ entrada().r }}.</strong>
      }
      Escolha uma opção. Sempre funciona.
    </p>
    <app-materiais [oficina]="oficina()" [custo]="custo()" />
    @if (linhas().length >= minimoParaFiltrar) {
      <ui-campo rotulo="Filtrar por nome, classe ou efeito">
        <input uiCampo type="search" autocomplete="off" (input)="filtrar($event)" />
      </ui-campo>
    }
    <div class="opcoes" data-testid="encantos-opcoes">
      @for (g of grupos(); track $index) {
        @if (g.nome) {
          <h4>{{ g.nome }}</h4>
        }
        <ul>
          @for (l of g.linhas; track l.id) {
            <li>
              <button
                type="button"
                (click)="acao.emit({ tipo: 'colocar', slot: slot().n, via: via(), linha: l.id })"
              >
                <app-icone-item [icones]="oficina().icones" [item]="itemDe(l)" />
                <span>
                  <strong>{{ l.nome }}</strong>
                  @if (l.en && !l.nome.includes(l.en)) {
                    <span class="en">{{ l.en }}</span>
                  }
                  <span class="efeito">{{ efeitoDe(l) }}</span>
                </span>
              </button>
              @if (l.niveis.length > 1) {
                <a
                  [routerLink]="[]"
                  [queryParams]="{ item: itemDe(l) }"
                  queryParamsHandling="merge"
                  aria-haspopup="dialog"
                  [attr.aria-label]="'Os ' + l.niveis.length + ' níveis de ' + l.nome"
                  >{{ l.niveis.length }} níveis</a
                >
              }
            </li>
          }
        </ul>
      } @empty {
        <p class="como">Nenhuma opção com esse filtro.</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-2);
      min-width: 0;
    }
    .como {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .opcoes {
      max-height: 420px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--borda-forte) transparent;
      border: 1px solid var(--borda);
      border-radius: var(--raio-m);
    }
    .opcoes > .como {
      padding: var(--esp-3);
    }
    h4 {
      margin: 0;
      padding: var(--esp-3) var(--esp-3) var(--esp-1);
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      gap: var(--esp-2);
      border-block-start: 1px solid var(--borda);
    }
    li:first-child {
      border-block-start: 0;
    }
    button {
      flex: 1;
      display: flex;
      align-items: flex-start;
      gap: var(--esp-2);
      min-width: 0;
      min-height: 40px;
      padding: var(--esp-2) var(--esp-3);
      border: 0;
      background: transparent;
      color: var(--texto);
      font: inherit;
      font-size: var(--fs-s);
      text-align: start;
      cursor: pointer;
    }
    button:hover {
      background: var(--acento-fundo);
    }
    button > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .en,
    .efeito {
      color: var(--texto-suave);
    }
    .efeito {
      display: block;
    }
    a {
      flex: none;
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      padding-inline: var(--esp-2);
      font-size: var(--fs-xs);
    }
  `,
})
export class EntradaEscolhaComponent {
  readonly oficina = input.required<Oficina>();
  readonly slot = input.required<Slot>();
  readonly entrada = input.required<Entrada>();
  /** Posição da entrada no slot. */
  readonly via = input.required<number>();
  readonly acao = output<AcaoDaMesa>();

  private readonly filtro = signal("");

  protected readonly minimoParaFiltrar = OPCOES_COM_FILTRO;
  /** Com mais de uma entrada, o nome dela diz qual é qual. */
  protected readonly varias = computed(() => this.slot().entrar.length > 1);
  protected readonly custo = computed(() => custoDe(this.entrada()));
  protected readonly linhas = computed(() => linhasDaEntrada(this.slot(), this.entrada()));
  protected readonly grupos = computed(() => agruparLinhas(this.linhas(), this.filtro()));

  protected itemDe(linha: Linha): number {
    return linha.niveis[0]?.[0] ?? 0;
  }

  protected efeitoDe(linha: Linha): string {
    return linha.niveis[0]?.[1] ?? "";
  }

  protected filtrar(evento: Event): void {
    this.filtro.set((evento.target as HTMLInputElement).value);
  }
}
