import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Guia } from "@betel/radar";
import { idDaSecao, nomearTabelas } from "../data/guias";
import { ListaGuiaComponent } from "./lista-guia.component";
import { TabelaGuiaComponent } from "./tabela-guia.component";
import { TrechosComponent } from "./trechos.component";

/** O corpo de um guia, montado a partir dos blocos que vêm da API: nenhum HTML pronto. */
@Component({
  selector: "app-blocos-guia",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ListaGuiaComponent, TabelaGuiaComponent, TrechosComponent],
  template: `
    @for (b of blocos(); track $index) {
      @switch (b.tipo) {
        @case ("titulo") {
          @switch (b.nivel) {
            @case (2) {
              <h2 [id]="id(b.id)" tabindex="-1"><app-trechos [trechos]="b.filhos" /></h2>
            }
            @case (3) {
              <h3 [id]="id(b.id)" tabindex="-1"><app-trechos [trechos]="b.filhos" /></h3>
            }
            @case (4) {
              <h4 [id]="id(b.id)" tabindex="-1"><app-trechos [trechos]="b.filhos" /></h4>
            }
            @default {
              <h5 [id]="id(b.id)" tabindex="-1"><app-trechos [trechos]="b.filhos" /></h5>
            }
          }
        }
        @case ("paragrafo") {
          <p [class.fonte]="b.fonte"><app-trechos [trechos]="b.filhos" /></p>
        }
        @case ("lista") {
          <app-lista-guia [lista]="b" />
        }
        @case ("tabela") {
          <app-tabela-guia [tabela]="b" />
        }
        @case ("citacao") {
          <blockquote>
            @for (p of b.paragrafos; track $index) {
              <p><app-trechos [trechos]="p" /></p>
            }
          </blockquote>
        }
        @case ("pre") {
          <pre tabindex="0" [textContent]="b.texto"></pre>
        }
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-3);
      min-width: 0;
    }
    h2,
    h3,
    h4,
    h5 {
      margin: var(--esp-4) 0 0;
      color: var(--texto-forte);
      line-height: 1.25;
    }
    h2 {
      padding-block-start: var(--esp-4);
      border-block-start: 1px solid var(--borda);
      font-size: var(--fs-xl);
    }
    :host > h2:first-child {
      margin-block-start: 0;
      padding-block-start: 0;
      border-block-start: 0;
    }
    h3 {
      font-size: var(--fs-l);
    }
    h4 {
      font-size: var(--fs-m);
    }
    h5 {
      font-size: var(--fs-s);
    }
    p {
      margin: 0;
      max-width: 80ch;
      overflow-wrap: anywhere;
    }
    .fonte {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    blockquote {
      display: grid;
      gap: var(--esp-2);
      margin: 0;
      padding: var(--esp-3) var(--esp-4);
      border-radius: var(--raio-m);
      background: var(--elevado);
    }
    pre {
      margin: 0;
      padding: var(--esp-3);
      border-radius: var(--raio-m);
      background: var(--elevado);
      font-size: var(--fs-s);
      overflow-x: auto;
    }
  `,
})
export class BlocosGuiaComponent {
  readonly guia = input.required<Guia>();

  protected readonly blocos = computed(() => nomearTabelas(this.guia().blocos, this.guia().titulo));
  protected readonly id = idDaSecao;
}
