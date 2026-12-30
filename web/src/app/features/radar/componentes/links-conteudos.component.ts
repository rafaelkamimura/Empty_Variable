import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { LinkDeConteudo } from "../data/conteudos";

/** Links para as fichas dos conteúdos citados por um texto. */
@Component({
  selector: "app-links-conteudos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <ul [attr.aria-label]="rotulo()">
      @for (c of conteudos(); track c.id) {
        <li>
          <a [routerLink]="['/radar/conteudos', c.id]">{{ c.curto }}</a>
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      min-height: 40px;
      padding: var(--esp-1) var(--esp-3);
      border: 1px solid var(--borda-forte);
      border-radius: var(--raio-m);
      background: var(--elevado);
      color: var(--texto-forte);
      font-size: var(--fs-s);
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    a:hover {
      border-color: var(--acento);
    }
  `,
})
export class LinksConteudosComponent {
  readonly conteudos = input.required<readonly LinkDeConteudo[]>();
  /** Nome da lista para leitores de tela. */
  readonly rotulo = input("Conteúdos citados");
}
