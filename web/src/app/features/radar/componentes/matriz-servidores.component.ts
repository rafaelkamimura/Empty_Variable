import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { SERVIDORES } from "@betel/radar";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { type ConteudoDoRadar, ordenarPorEstreia } from "../data/conteudos";
import { SeloSituacaoComponent } from "./selo-situacao.component";

/** Quando cada conteúdo chegou a cada servidor, na ordem em que estreou no kRO. */
@Component({
  selector: "app-matriz-servidores",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TabelaDirective, SeloSituacaoComponent],
  template: `
    <table uiTabela padrao aria-label="Chegada de cada conteúdo por servidor" data-testid="radar-matriz">
      <thead>
        <tr>
          <th scope="col">Conteúdo</th>
          <th scope="col">Situação</th>
          @for (s of servidores; track s) {
            <th scope="col">{{ s }}</th>
          }
          <th scope="col">Espera do LATAM</th>
        </tr>
      </thead>
      <tbody>
        @for (l of linhas(); track l.conteudo.id) {
          <tr>
            <td>
              <a [routerLink]="['/radar/conteudos', l.conteudo.id]">{{ l.conteudo.titulo_curto }}</a>
            </td>
            <td><app-selo-situacao [situacao]="l.conteudo.situacao" /></td>
            @for (c of l.conteudo.chegadas; track c.servidor) {
              <td class="tabular" [class.prevista]="c.prevista">
                {{ c.texto ?? "—" }}
                @if (c.parte) {
                  <span class="nota">só uma parte</span>
                }
                @if (c.prevista) {
                  <span class="nota">previsão</span>
                }
              </td>
            }
            <td class="tabular">{{ l.espera }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    td {
      font-size: var(--fs-s);
    }
    a {
      font-size: var(--fs-m);
      font-weight: 600;
    }
    .prevista {
      color: var(--texto-suave);
    }
    .nota {
      display: block;
      font-size: var(--fs-xs);
      color: var(--texto-suave);
    }
  `,
})
export class MatrizServidoresComponent {
  readonly conteudos = input.required<readonly ConteudoDoRadar[]>();

  protected readonly servidores = SERVIDORES;
  protected readonly linhas = computed(() =>
    ordenarPorEstreia(this.conteudos()).map((conteudo) => ({
      conteudo,
      espera: esperaDoLatam(conteudo),
    })),
  );
}

function esperaDoLatam(c: ConteudoDoRadar): string {
  const meses = c.chegadas.find((x) => x.servidor === "LATAM")?.meses ?? null;
  if (meses === null) return "—";
  return meses === 1 ? "1 mês" : `${meses} meses`;
}
