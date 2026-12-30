import { booleanAttribute, ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { PesquisaDoRadar } from "../data/conteudos";
import { FontesComponent } from "./fontes.component";
import { LinksConteudosComponent } from "./links-conteudos.component";
import { SeloConfiancaComponent } from "./selo-confianca.component";

/**
 * Uma pergunta investigada: a resposta, o quanto dá para confiar nela, como foi verificada, o que
 * ficou em aberto e as fontes. Nada é recolhido (D65).
 */
@Component({
  selector: "app-pesquisa",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FontesComponent, LinksConteudosComponent, SeloConfiancaComponent],
  template: `
    @let p = pesquisa();
    <article [attr.aria-labelledby]="'pesquisa-' + p.id" data-testid="radar-pesquisa">
      <div class="meta">
        <app-selo-confianca [confianca]="p.confianca" />
        <span class="tabular">{{ p.quando }}</span>
      </div>
      <h3 [id]="'pesquisa-' + p.id">{{ p.pergunta }}</h3>
      <p>{{ p.resposta }}</p>
      @if (p.como) {
        <p class="detalhe"><strong>Como foi verificado:</strong> {{ p.como }}</p>
      }
      @if (p.aberto.length > 0) {
        <div class="detalhe" data-testid="pesquisa-aberto">
          <strong>Em aberto:</strong>
          <ul>
            @for (texto of p.aberto; track $index) {
              <li>{{ texto }}</li>
            }
          </ul>
        </div>
      }
      @if (!semConteudos() && p.conteudos.length > 0) {
        <app-links-conteudos [conteudos]="p.conteudos" />
      }
      @if (p.fontes.length > 0) {
        <app-fontes [fontes]="p.fontes" />
      }
    </article>
  `,
  styles: `
    article {
      display: grid;
      gap: var(--esp-2);
      padding: var(--esp-4);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    h3,
    p {
      margin: 0;
      max-width: 80ch;
      overflow-wrap: anywhere;
    }
    h3 {
      font-size: var(--fs-l);
      color: var(--texto-forte);
    }
    .detalhe {
      max-width: 90ch;
      font-size: var(--fs-s);
      color: var(--texto-suave);
      overflow-wrap: anywhere;
    }
    .detalhe strong {
      color: var(--texto);
    }
    ul {
      display: grid;
      gap: var(--esp-1);
      margin: var(--esp-1) 0 0;
      padding-inline-start: var(--esp-4);
    }
  `,
})
export class PesquisaComponent {
  readonly pesquisa = input.required<PesquisaDoRadar>();
  /** Esconde os links para os conteúdos (na ficha, eles já são a própria tela). */
  readonly semConteudos = input(false, { transform: booleanAttribute });
}
