import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Radar } from "../data/conteudos";
import { LinksConteudosComponent } from "./links-conteudos.component";

const ULTIMOS = 5;

/** O que interessa antes de abrir qualquer ficha: o que chegou, o que vem a seguir e o que só o kRO tem. */
@Component({
  selector: "app-destaques-radar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LinksConteudosComponent],
  template: `
    @if (lancamentos().length > 0) {
      <section aria-labelledby="radar-lancamentos" data-testid="radar-lancamentos">
        <h2 id="radar-lancamentos">Últimos lançamentos no LATAM</h2>
        <ul>
          @for (m of lancamentos(); track $index) {
            <li>
              <span class="data">{{ m.quando }}</span>
              @if (m.conteudos[0]; as c) {
                <a [routerLink]="['/radar/conteudos', c.id]">{{ m.titulo }}</a>
              } @else {
                <span>{{ m.titulo }}</span>
              }
            </li>
          }
        </ul>
      </section>
    }
    @if (proximo(); as t) {
      <section aria-labelledby="radar-proximo" data-testid="radar-proximo">
        <h2 id="radar-proximo">Próximo: {{ t.nome }}</h2>
        <app-links-conteudos [conteudos]="t.conteudos" rotulo="Conteúdos do próximo trimestre" />
      </section>
    }
    @if (soNoKro().length > 0) {
      <section aria-labelledby="radar-so-kro" data-testid="radar-so-kro">
        <h2 id="radar-so-kro">Só no kRO</h2>
        <app-links-conteudos [conteudos]="soNoKro()" rotulo="Conteúdos que só o kRO tem" />
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: var(--esp-4);
      align-items: start;
      min-width: 0;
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
    h2,
    ul {
      margin: 0;
    }
    h2 {
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    ul {
      display: grid;
      gap: var(--esp-2);
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
    }
    a {
      display: flex;
      align-items: center;
      min-height: 40px;
    }
    .data {
      font-size: var(--fs-xs);
      font-variant-numeric: tabular-nums;
      color: var(--texto-suave);
    }
  `,
})
export class DestaquesRadarComponent {
  readonly radar = input.required<Radar>();

  protected readonly lancamentos = computed(() =>
    this.radar()
      .mudancas.filter((m) => m.tipo === "lancamento")
      .slice(0, ULTIMOS),
  );
  protected readonly proximo = computed(() => {
    const t = this.radar().roadmap.trimestres[0];
    return t ? { nome: t.nome, conteudos: t.itens.flatMap((i) => i.conteudos) } : null;
  });
  protected readonly soNoKro = computed(() =>
    this.radar()
      .conteudos.filter((c) => c.situacao === "kro")
      .map((c) => ({ id: c.id, titulo: c.titulo, curto: c.titulo_curto })),
  );
}
