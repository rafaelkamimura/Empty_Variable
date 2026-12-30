import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { rotuloDaCategoria } from "../data/conteudos";
import type { EpocaDoLatam } from "../data/epocas";
import { SeloSituacaoComponent } from "./selo-situacao.component";

/** O mesmo que o grafo mostra, em lista: por época de chegada, com as ligações por extenso. */
@Component({
  selector: "app-lista-conteudos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SeloSituacaoComponent],
  template: `
    @for (e of grupos(); track e.id) {
      <section [attr.aria-labelledby]="'epoca-' + e.id" data-testid="radar-epoca">
        <h2 [id]="'epoca-' + e.id">
          {{ e.nome }} <small>{{ e.detalhe }}</small>
        </h2>
        <ul>
          @for (c of e.conteudos; track c.id) {
            <li>
              <a [routerLink]="['/radar/conteudos', c.id]">{{ c.titulo }}</a>
              <app-selo-situacao [situacao]="c.situacao" />
              <p>{{ c.categoria }}. {{ c.fraseLatam }}. {{ c.estreia }}</p>
              @if (c.antes) {
                <p>Vem depois de: {{ c.antes }}.</p>
              }
              @if (c.depois) {
                <p>Vem antes de: {{ c.depois }}.</p>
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
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      gap: var(--esp-4);
      align-items: start;
      min-width: 0;
    }
    section {
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    h2,
    p,
    ul {
      margin: 0;
    }
    h2 {
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    small,
    p {
      font-size: var(--fs-s);
      font-weight: 400;
      color: var(--texto-suave);
    }
    ul {
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: var(--esp-1);
      justify-items: start;
      padding-block: var(--esp-3);
    }
    li + li {
      border-block-start: 1px solid var(--borda);
    }
    li:last-child {
      padding-block-end: 0;
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 40px;
      font-weight: 600;
      color: var(--texto-forte);
      text-decoration-color: var(--borda-forte);
      overflow-wrap: anywhere;
    }
  `,
})
export class ListaConteudosComponent {
  readonly epocas = input.required<readonly EpocaDoLatam[]>();

  protected readonly grupos = computed(() =>
    this.epocas()
      .filter((e) => e.conteudos.length > 0)
      .map((e) => ({
        ...e,
        conteudos: e.conteudos.map((c) => {
          const kro = c.chegadas.find((d) => d.servidor === "kRO")?.texto;
          return {
            id: c.id,
            titulo: c.titulo,
            situacao: c.situacao,
            categoria: rotuloDaCategoria(c.categoria),
            fraseLatam: c.fraseLatam,
            estreia: kro ? `No kRO: ${kro}.` : "",
            antes: c.antes.map((l) => l.curto).join(", "),
            depois: c.depois.map((l) => l.curto).join(", "),
          };
        }),
      })),
  );
}
