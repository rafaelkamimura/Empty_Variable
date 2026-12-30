import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import type { AcaoDosCrafts } from "../../data/crafts";
import type { Pedido } from "../../data/lista";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { IconeItemComponent } from "../encantamentos/icone-item.component";
import { CampoQuantiaComponent } from "./campo-quantia.component";

/** O que a pessoa quer: receitas, metas de peças e graus, cada um com a quantidade. */
@Component({
  selector: "app-pedidos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BotaoComponent, CampoQuantiaComponent, IconeItemComponent],
  template: `
    <div class="topo">
      <h2 #titulo tabindex="-1">O que você quer</h2>
      @if (linhas().length > 1) {
        <button uiBotao tamanho="p" variante="fantasma" (click)="limpar.emit()">Limpar a lista</button>
      }
    </div>
    <ul data-testid="crafts-pedidos">
      @for (p of linhas(); track $index) {
        <li>
          <app-icone-item [icones]="oficina().icones" [item]="p.icone" />
          <div class="nome">
            <strong>{{ p.nome }}</strong>
            @if (p.detalhe) {
              <span>{{ p.detalhe }}</span>
            }
          </div>
          <app-campo-quantia
            [rotulo]="'Quantidade de ' + p.nome"
            rotuloOculto
            [valor]="p.quantidade"
            [minimo]="1"
            (mudar)="acao.emit({ tipo: 'quantidade', indice: $index, quantidade: $event })"
          />
          <button
            uiBotao
            variante="fantasma"
            [attr.aria-label]="'Tirar ' + p.nome + ' da lista'"
            (click)="tirar($index)"
          >
            Tirar
          </button>
        </li>
      } @empty {
        <li class="vazia">
          <p>
            Nada na lista ainda. Adicione uma receita ou mande para cá uma conta de
            <a routerLink="/radar/encantamentos" [queryParams]="{ modo: 'custo' }">Meta e custo</a> ou de
            <a routerLink="/radar/encantamentos/grau">Grau</a>.
          </p>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-2);
      min-width: 0;
      padding: var(--esp-4);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    .topo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--esp-2);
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
    ul {
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) 76px auto;
      gap: var(--esp-2) var(--esp-3);
      align-items: center;
      padding-block: var(--esp-2);
    }
    li + li {
      border-block-start: 1px solid var(--borda);
    }
    .vazia {
      display: block;
      color: var(--texto-suave);
    }
    .nome span {
      display: block;
      font-size: var(--fs-s);
      color: var(--texto-suave);
      overflow-wrap: anywhere;
    }
    @container conteudo (max-width: 480px) {
      li:not(.vazia) {
        grid-template-columns: auto minmax(0, 1fr) auto;
      }
      .nome {
        grid-column: 2 / -1;
      }
      app-campo-quantia {
        grid-column: 2;
      }
    }
  `,
})
export class PedidosComponent {
  readonly oficina = input.required<Oficina>();
  readonly lista = input.required<readonly Pedido[]>();
  readonly acao = output<AcaoDosCrafts>();
  /** Separado das outras ações: a página confirma antes. */
  readonly limpar = output();

  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>("titulo");
  protected readonly linhas = computed(() =>
    this.lista().map((p) => ({
      quantidade: p.quantidade,
      ...(p.tipo === "item"
        ? { nome: nomeDoItem(this.oficina(), p.item), detalhe: "", icone: p.item }
        : { nome: p.nome, detalhe: p.detalhe, icone: p.icone }),
    })),
  );

  protected tirar(indice: number): void {
    this.acao.emit({ tipo: "tirar", indice });
    // O botão usado some da tela: sem isto, o foco voltaria ao começo da página.
    this.titulo().nativeElement.focus();
  }
}
