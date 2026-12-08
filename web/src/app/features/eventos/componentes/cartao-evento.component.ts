import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import type { ResumoEvento } from "../data/eventos.modelos";

/** Cartão de um evento na lista: chamada, título, resumo, destaques e a situação (publicado ou rascunho). */
@Component({
  selector: "app-cartao-evento",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, CartaoComponent, DatePipe, RouterLink],
  template: `
    @let e = evento();
    <a uiCartao [routerLink]="['/eventos', e.slug]">
      <span slot="cabecalho" class="topo">
        <span class="chamada">{{ e.chamada }}</span>
        @if (!e.publicadoEm) {
          <ui-badge tom="alerta">Rascunho</ui-badge>
        }
      </span>
      <strong class="nome">{{ e.titulo }}</strong>
      @if (e.resumo) {
        <span class="texto">{{ e.resumo }}</span>
      }
      @if (e.destaques.length) {
        <span class="destaques">
          @for (d of e.destaques; track $index) {
            <span
              ><strong>{{ d.valor }}</strong> {{ d.rotulo }}</span
            >
          }
        </span>
      }
      <span slot="rodape" class="meta">
        @if (e.publicadoEm) {
          Publicado em {{ e.publicadoEm | date: "dd/MM/yyyy" }}
        } @else {
          Só a gestão vê
        }
      </span>
    </a>
  `,
  styles: `
    :host {
      display: block;
    }
    a {
      height: 100%;
    }
    .topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-2);
    }
    .chamada {
      color: var(--acento);
      font-size: var(--fs-s);
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .nome {
      display: block;
      color: var(--texto-forte);
      font-size: var(--fs-xl);
      overflow-wrap: anywhere;
    }
    .texto {
      display: block;
      margin-top: var(--esp-1);
      color: var(--texto-suave);
    }
    .destaques {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-1) var(--esp-3);
      margin-top: var(--esp-2);
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
    .destaques strong {
      color: var(--texto-forte);
      font-variant-numeric: tabular-nums;
    }
    .meta {
      color: var(--texto-apagado);
      font-size: var(--fs-s);
    }
  `,
})
export class CartaoEventoComponent {
  readonly evento = input.required<ResumoEvento>();
}
