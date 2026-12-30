import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ResultadoDaBusca, ResumoDoGuia } from "@betel/radar";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { idDaSecao, marcarTermos, nomeDoGuia } from "../data/guias";

/** As seções dos guias que têm as palavras da busca, com o pedaço do texto em volta delas. */
@Component({
  selector: "app-achados-guias",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VazioComponent],
  template: `
    <p class="contagem" role="status" data-testid="guias-contagem">{{ frase() }}</p>
    @if (achados().length === 0) {
      <ui-vazio mensagem="Nada nos guias com essas palavras. Tente menos palavras ou outro nome." />
    } @else {
      <ul data-testid="guias-achados">
        @for (a of achados(); track $index) {
          <li>
            <a [routerLink]="['/radar/guias', a.guia]" [fragment]="a.fragmento">{{ a.titulo }}</a>
            <span class="guia">{{ a.nome }}</span>
            <p>
              @for (p of a.pedacos; track $index) {
                @if (p.marca) {
                  <mark [textContent]="p.texto"></mark>
                } @else {
                  <span [textContent]="p.texto"></span>
                }
              }
            </p>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
    }
    .contagem {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    li {
      display: grid;
      gap: var(--esp-1);
      justify-items: start;
      padding: var(--esp-3) var(--esp-4);
    }
    li + li {
      border-block-start: 1px solid var(--borda);
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .guia {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    p {
      margin: 0;
      max-width: 90ch;
      font-size: var(--fs-s);
      overflow-wrap: anywhere;
    }
    mark {
      border-radius: var(--raio-p);
      background: var(--acento-fundo);
      color: var(--texto-forte);
      font-weight: 700;
    }
  `,
})
export class AchadosGuiasComponent {
  readonly resultado = input.required<ResultadoDaBusca>();
  /** As palavras procuradas, para marcar no trecho. */
  readonly busca = input.required<string>();
  /** Os guias do índice, para dizer de qual é cada trecho. */
  readonly guias = input.required<readonly ResumoDoGuia[]>();

  protected readonly achados = computed(() =>
    this.resultado().itens.map((a) => ({
      guia: a.guia,
      titulo: a.titulo,
      nome: nomeDoGuia(this.guias(), a.guia),
      fragmento: a.secao === "" ? undefined : idDaSecao(a.secao),
      pedacos: marcarTermos(a.trecho, this.busca()),
    })),
  );
  protected readonly frase = computed(() => {
    const { total, itens } = this.resultado();
    if (total === 0) return "Nenhum trecho encontrado.";
    if (total > itens.length) return `${total} trechos, mostrando os ${itens.length} primeiros.`;
    return total === 1 ? "1 trecho." : `${total} trechos.`;
  });
}
