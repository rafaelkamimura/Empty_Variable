import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { SITUACOES } from "../data/conteudos";
import { SeloSituacaoComponent } from "./selo-situacao.component";

const POSICAO: Readonly<Record<string, string>> = {
  kro: "A posição na horizontal é a data de estreia no kRO ou, sem ela, a data de referência do Radar.",
  latam: "Cada coluna é uma época de chegada ao LATAM, pelo roadmap oficial, que pode mudar.",
  rede: "A posição só aproxima o que está ligado, sem relação com datas.",
};

/** Como ler o grafo: os ícones, as setas, a posição e os gestos. Sempre à vista, embaixo dele. */
@Component({
  selector: "app-legenda-grafo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SeloSituacaoComponent],
  template: `
    <ul aria-label="O que cada ícone quer dizer">
      @for (s of situacoes; track s) {
        <li><app-selo-situacao [situacao]="s" /></li>
      }
    </ul>
    <p>
      A seta vai do que vem antes para o que depende dele. {{ posicao() }} A data embaixo do nome é a do
      LATAM. {{ gesto() }} Arraste para mover e use os botões, ou Ctrl e a roda do mouse, para aproximar.
    </p>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-2);
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    p {
      max-width: 100ch;
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class LegendaGrafoComponent {
  readonly modo = input.required<string>();
  readonly abreAoLado = input.required<boolean>();

  protected readonly situacoes = SITUACOES;
  protected readonly posicao = computed(() => POSICAO[this.modo()] ?? "");
  protected readonly gesto = computed(() =>
    this.abreAoLado()
      ? "Escolha um conteúdo para abrir a ficha ao lado."
      : "Toque num conteúdo para abrir a ficha.",
  );
}
