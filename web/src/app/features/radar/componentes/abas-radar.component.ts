import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { type IsActiveMatchOptions, RouterLink, RouterLinkActive } from "@angular/router";
import type { Contagens } from "@betel/radar";

interface AbaDoRadar {
  readonly rota: string;
  readonly rotulo: string;
  /** Contagem mostrada ao lado do rótulo. */
  readonly conta?: keyof Contagens;
}

const ABAS: readonly AbaDoRadar[] = [
  { rota: "/radar", rotulo: "Grafo", conta: "conteudos" },
  { rota: "/radar/roadmap", rotulo: "Roadmap" },
  { rota: "/radar/encantamentos", rotulo: "Encantamentos" },
  { rota: "/radar/guias", rotulo: "Guias", conta: "guias" },
  { rota: "/radar/mudancas", rotulo: "Mudanças", conta: "mudancas" },
  { rota: "/radar/pesquisas", rotulo: "Pesquisas", conta: "pesquisas" },
  { rota: "/radar/servidores", rotulo: "Servidores" },
  { rota: "/radar/divergencias", rotulo: "Divergências", conta: "divergencias" },
];

/**
 * As abas do Radar. São links, e não `role="tab"`: cada aba tem endereço próprio, que dá para
 * guardar, compartilhar e abrir em outra janela.
 */
@Component({
  selector: "app-abas-radar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Seções do Radar" data-testid="radar-abas">
      <ul>
        @for (aba of abas; track aba.rota) {
          <li>
            <a
              [routerLink]="aba.rota"
              routerLinkActive="ativa"
              [routerLinkActiveOptions]="aba.rota === '/radar' ? soElaMesma : { exact: false }"
              ariaCurrentWhenActive="page"
            >
              {{ aba.rotulo }}
              @if (aba.conta && contagens(); as c) {
                <span class="qtd">{{ c[aba.conta] }}</span>
              }
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0 0 var(--esp-3);
      list-style: none;
      border-block-end: 1px solid var(--borda);
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      box-sizing: border-box;
      min-height: 40px;
      padding: 0 var(--esp-3);
      border: 1px solid transparent;
      border-radius: var(--raio-m);
      color: var(--texto-suave);
      font-size: var(--fs-m);
      font-weight: 600;
      text-decoration: none;
    }
    a:hover {
      background: var(--acento-fundo);
      color: var(--texto-forte);
    }
    a.ativa {
      border-color: var(--acento);
      background: var(--acento-fundo);
      color: var(--texto-forte);
    }
    .qtd {
      font-size: var(--fs-xs);
      font-weight: 400;
      font-variant-numeric: tabular-nums;
      color: var(--texto-suave);
    }
  `,
})
export class AbasRadarComponent {
  /** Quantos itens cada aba tem; null enquanto os dados não chegam. */
  readonly contagens = input<Contagens | null>(null);

  protected readonly abas = ABAS;
  /** "/radar" é o começo do endereço de todas as outras: só fica ativa na tela dela. */
  protected readonly soElaMesma: IsActiveMatchOptions = {
    paths: "exact",
    queryParams: "ignored",
    matrixParams: "ignored",
    fragment: "ignored",
  };
}
