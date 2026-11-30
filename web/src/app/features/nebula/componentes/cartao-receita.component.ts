import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import type { Receita } from "../data/nebula.modelos";
import { noEstoque, situacaoReceita, textoLimite, tomDaReceita } from "../data/receitas.modelos";

export type AcaoReceita = "ativar" | "preco" | "limite" | "componentes";

/** Receita no cadastro da gestão: componentes com o estoque, disponibilidade, preço, limite e ações. */
@Component({
  selector: "app-cartao-receita",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, BotaoComponent, CartaoComponent, PontosPipe, TabelaDirective],
  templateUrl: "./cartao-receita.component.html",
  styles: `
    .topo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
    }
    h2 {
      margin: 0;
      font-size: var(--fs-l);
      overflow-wrap: anywhere;
    }
    .corpo {
      display: grid;
      gap: var(--esp-3);
    }
    p {
      margin: 0;
    }
    .meta {
      color: var(--texto-suave);
      font-size: var(--fs-s);
    }
    .alerta {
      color: var(--alerta);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
  `,
})
export class CartaoReceitaComponent {
  readonly receita = input.required<Receita>();
  /** Ação em andamento nesta receita (ativar ou desativar). */
  readonly carregando = input(false);
  readonly acao = output<AcaoReceita>();

  protected readonly situacao = computed(() => situacaoReceita(this.receita()));
  protected readonly tom = computed(() => tomDaReceita(this.receita()));
  protected readonly limite = computed(() => textoLimite(this.receita()));
  protected readonly estoque = noEstoque;
}
