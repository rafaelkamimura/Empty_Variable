import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Sistema } from "@betel/radar";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import type { Oficina } from "../../data/oficina";
import { IconeItemComponent } from "./icone-item.component";

/**
 * Os sistemas de encantamento, pela época em que chegam ao LATAM. Em tela larga, links ao lado da
 * peça; em tela estreita, um campo de escolha.
 */
@Component({
  selector: "app-escolha-sistema",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CampoComponent, CampoControleDirective, IconeItemComponent],
  template: `
    <nav aria-label="Sistemas de encantamento" data-testid="encantos-sistemas">
      @for (g of oficina().grupos; track g.id) {
        <h2>{{ g.nome }}</h2>
        <ul>
          @for (s of g.sistemas; track s.id) {
            <li>
              <a
                [routerLink]="[]"
                [queryParams]="{ sistema: s.id, peca: null, item: null }"
                queryParamsHandling="merge"
                [attr.aria-current]="s.id === atual() ? 'true' : null"
              >
                <app-icone-item [icones]="oficina().icones" [item]="pecaDe(s)" />
                <span>
                  {{ s.curto }}
                  @if (s.talvez) {
                    <small>Não confirmado</small>
                  }
                </span>
              </a>
            </li>
          }
        </ul>
      }
    </nav>
    <ui-campo class="escolha" rotulo="Sistema">
      <select uiCampo (change)="escolher($event)" data-testid="encantos-escolher-sistema">
        @for (g of oficina().grupos; track g.id) {
          <optgroup [label]="g.nome">
            @for (s of g.sistemas; track s.id) {
              <option [value]="s.id" [selected]="s.id === atual()">
                {{ s.curto }}{{ s.talvez ? " (não confirmado)" : "" }}
              </option>
            }
          </optgroup>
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
    h2 {
      margin: var(--esp-4) 0 var(--esp-1);
      padding-inline: var(--esp-2);
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    h2:first-child {
      margin-block-start: 0;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: flex;
      align-items: center;
      gap: var(--esp-2);
      min-height: 40px;
      padding: var(--esp-1) var(--esp-2);
      border: 1px solid transparent;
      border-radius: var(--raio-m);
      color: var(--texto);
      font-size: var(--fs-s);
      font-weight: 600;
      text-decoration: none;
    }
    a:hover {
      background: var(--acento-fundo);
    }
    a[aria-current] {
      border-color: var(--acento);
      background: var(--acento-fundo);
      color: var(--texto-forte);
    }
    small {
      display: block;
      font-size: var(--fs-xs);
      font-weight: 400;
      color: var(--alerta);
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
export class EscolhaSistemaComponent {
  readonly oficina = input.required<Oficina>();
  /** Id do sistema aberto. */
  readonly atual = input.required<string>();
  /** Sistema escolhido no campo (tela estreita). */
  readonly escolhido = output<string>();

  protected pecaDe(sistema: Sistema): number {
    return sistema.variantes[0]?.pecas[0]?.[0] ?? 0;
  }

  protected escolher(evento: Event): void {
    this.escolhido.emit((evento.target as HTMLSelectElement).value);
  }
}
