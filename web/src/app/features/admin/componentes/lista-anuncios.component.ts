import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { type Anuncio, ROTULO_STATUS_ANUNCIO, TOM_STATUS_ANUNCIO } from "../data/anuncios.modelos";

/** Os anúncios enviados, do mais recente ao mais antigo, cada um com o desfecho da publicação. */
@Component({
  selector: "app-lista-anuncios",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, CartaoComponent, DatePipe],
  template: `
    <ul class="lista" aria-label="Anúncios enviados" data-testid="admin-anuncios">
      @for (a of anuncios(); track a.id) {
        <li>
          <ui-cartao>
            <div class="cabecalho">
              <h2>{{ a.titulo }}</h2>
              <ui-badge [tom]="tom[a.status]">{{ rotulo[a.status] }}</ui-badge>
            </div>
            <p class="mensagem">{{ a.mensagem }}</p>
            @if (a.status === "FALHOU" && a.motivoFalha) {
              <p class="motivo">Motivo informado pelo bot: {{ a.motivoFalha }}</p>
            }
            <p class="meta">
              {{ a.autor }} ·
              <time [attr.datetime]="a.criadaEm">{{ a.criadaEm | date: "dd/MM/yyyy HH:mm" : "-0300" }}</time>
              · {{ a.mencionarTodos ? "Com @everyone" : "Sem notificação" }}
            </p>
          </ui-cartao>
        </li>
      }
    </ul>
  `,
  styles: `
    .lista {
      display: grid;
      gap: var(--esp-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .cabecalho {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-2);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-l);
      color: var(--texto-forte);
      overflow-wrap: anywhere;
    }
    p {
      margin: var(--esp-2) 0 0;
    }
    .mensagem {
      max-width: 80ch;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .motivo {
      color: var(--erro);
      overflow-wrap: anywhere;
    }
    .meta {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
  `,
})
export class ListaAnunciosComponent {
  readonly anuncios = input.required<readonly Anuncio[]>();
  protected readonly rotulo = ROTULO_STATUS_ANUNCIO;
  protected readonly tom = TOM_STATUS_ANUNCIO;
}
