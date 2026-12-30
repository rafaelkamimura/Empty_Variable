import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { TrimestreDoRadar } from "../data/conteudos";
import { LinksConteudosComponent } from "./links-conteudos.component";

/** O que o roadmap prevê para cada trimestre, com a leitura do Radar onde o texto oficial é vago. */
@Component({
  selector: "app-trimestres",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinksConteudosComponent],
  template: `
    @for (t of trimestres(); track t.id) {
      <section [attr.aria-labelledby]="'trimestre-' + t.id" data-testid="radar-trimestre">
        <h2 [id]="'trimestre-' + t.id">
          {{ t.nome }} <span class="periodo">{{ t.periodo }}</span>
        </h2>
        <ul class="itens">
          @for (item of t.itens; track $index) {
            <li>
              <strong>{{ item.texto }}</strong>
              @if (item.nota) {
                <p>{{ item.nota }}</p>
              }
              @if (item.conteudos.length > 0) {
                <app-links-conteudos [conteudos]="item.conteudos" />
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: var(--esp-3);
      align-items: start;
    }
    section {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h2 {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--esp-2);
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    .periodo {
      font-size: var(--fs-s);
      font-weight: 400;
      color: var(--texto-suave);
    }
    .itens {
      display: grid;
      gap: var(--esp-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: var(--esp-2);
    }
    strong {
      color: var(--texto-forte);
    }
    p {
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class TrimestresComponent {
  readonly trimestres = input.required<readonly TrimestreDoRadar[]>();
}
