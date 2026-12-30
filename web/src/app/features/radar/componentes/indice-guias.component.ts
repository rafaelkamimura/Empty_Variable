import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { GrupoDeGuias } from "../data/guias";
import { SeloSituacaoComponent } from "./selo-situacao.component";

/** Todos os guias, pela época em que o conteúdo chega ao LATAM. */
@Component({
  selector: "app-indice-guias",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SeloSituacaoComponent],
  template: `
    @for (g of grupos(); track g.id) {
      <section [attr.aria-labelledby]="'guias-' + g.id" data-testid="guias-grupo">
        <h2 [id]="'guias-' + g.id">{{ g.nome }}</h2>
        <ul class="conteudos">
          @for (c of g.conteudos; track c.id) {
            <li>
              <h3>{{ c.titulo_curto }}</h3>
              <app-selo-situacao [situacao]="c.situacao" />
              <ul class="guias">
                @for (guia of c.guias; track guia.id) {
                  <li>
                    <a [routerLink]="['/radar/guias', guia.id]"
                      >{{ guia.id === c.id ? "Guia completo" : guia.curto }}
                      @if (guia.id === c.id) {
                        <span class="sr-only">: {{ c.titulo_curto }}</span>
                      }
                    </a>
                  </li>
                }
              </ul>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-5);
    }
    section {
      display: grid;
      gap: var(--esp-3);
    }
    h2,
    h3 {
      margin: 0;
      color: var(--texto-forte);
    }
    h2 {
      font-size: var(--fs-xl);
    }
    h3 {
      font-size: var(--fs-l);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .conteudos {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      gap: var(--esp-3);
    }
    .conteudos > li {
      display: grid;
      justify-items: start;
      align-content: start;
      gap: var(--esp-2);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    .guias a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  `,
})
export class IndiceGuiasComponent {
  readonly grupos = input.required<readonly GrupoDeGuias[]>();
}
