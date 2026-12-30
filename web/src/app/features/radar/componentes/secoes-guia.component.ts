import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import type { Guia } from "@betel/radar";
import { RouterLink } from "@angular/router";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { idDaSecao } from "../data/guias";

/**
 * As seções do guia. Em tela larga, uma lista de links ao lado do texto; em tela estreita, um campo
 * de escolha, que não empurra o guia para baixo.
 */
@Component({
  selector: "app-secoes-guia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CampoComponent, CampoControleDirective],
  template: `
    <nav aria-label="Seções do guia" data-testid="guia-secoes">
      <ul>
        @for (s of indice(); track s.id) {
          <li [class.sub]="s.nivel > 2">
            <a [routerLink]="[]" [fragment]="id(s.id)">{{ s.titulo }}</a>
          </li>
        }
      </ul>
    </nav>
    <ui-campo class="escolha" rotulo="Ir para a seção">
      <select uiCampo (change)="escolher($event)" data-testid="guia-escolher-secao">
        <option value="">Escolha uma seção</option>
        @for (s of indice(); track s.id) {
          <option [value]="s.id">{{ s.nivel > 2 ? "– " : "" }}{{ s.titulo }}</option>
        }
      </select>
    </ui-campo>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    nav {
      display: none;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: block;
      padding: var(--esp-2);
      border-radius: var(--raio-p);
      color: var(--texto);
      font-size: var(--fs-s);
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    a:hover {
      background: var(--acento-fundo);
      color: var(--texto-forte);
    }
    .sub a {
      padding-inline-start: var(--esp-4);
      font-weight: 400;
      color: var(--texto-suave);
    }
    @container conteudo (min-width: 1000px) {
      nav {
        display: block;
      }
      .escolha {
        display: none;
      }
    }
  `,
})
export class SecoesGuiaComponent {
  readonly indice = input.required<Guia["indice"]>();
  /** Seção escolhida no campo (tela estreita). */
  readonly escolhida = output<string>();

  protected readonly id = idDaSecao;

  protected escolher(evento: Event): void {
    const campo = evento.target as HTMLSelectElement;
    if (campo.value === "") return;
    this.escolhida.emit(campo.value);
    // Volta ao começo, para a mesma seção poder ser escolhida de novo.
    campo.value = "";
  }
}
