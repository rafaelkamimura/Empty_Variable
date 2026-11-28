import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { ImagemItemComponent } from "../../../shared/dominio/imagem-item.component";
import { PontosPipe } from "../../../shared/pipes/pontos.pipe";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { valorDoEvento } from "../../../shared/utils/evento";
import { codigoTriplo, OPCOES_TRIPLO, ROTULO_TIPO, textoLimite, valorTriplo } from "../data/itens.modelos";

export type VisaoItens = "catalogo" | "loja";

/** Mudança pedida numa linha (PATCH /api/itens/:id). */
export interface AlteracaoItem {
  readonly item: ItemCatalogo;
  readonly dados: Partial<ItemCatalogo>;
}

/**
 * Tabela do catálogo de itens em duas visões (paineis §5): Catálogo (identificação e
 * negociabilidade, D20) e Loja (preço, reserva e limite, D21/D24/D26). Só apresenta.
 */
@Component({
  selector: "app-tabela-itens",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    ImagemItemComponent,
    PontosPipe,
    TabelaDirective,
  ],
  templateUrl: "./tabela-itens.component.html",
  styles: `
    .com-imagem {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
    }
    .inativo {
      color: var(--texto-suave);
    }
    .motivo {
      margin-top: var(--esp-1);
      font-size: var(--fs-xs);
      color: var(--texto-suave);
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
    }
    .triplo {
      min-width: 9rem;
    }
  `,
})
export class TabelaItensComponent {
  readonly itens = input.required<readonly ItemCatalogo[]>();
  readonly visao = input.required<VisaoItens>();
  /** Item com mudança em andamento (os controles da linha ficam aguardando). */
  readonly salvando = input<string | null>(null);
  readonly alterar = output<AlteracaoItem>();
  readonly editar = output<ItemCatalogo>();
  readonly configurarLoja = output<ItemCatalogo>();

  protected readonly opcoes = OPCOES_TRIPLO;
  protected readonly codigo = codigoTriplo;
  protected readonly limite = textoLimite;

  protected tipo(i: ItemCatalogo): string {
    return i.tipo === null ? "—" : ROTULO_TIPO[i.tipo];
  }

  protected triplo(i: ItemCatalogo, campo: "negociavel" | "vinculadoConta", evento: Event): void {
    this.alterar.emit({ item: i, dados: { [campo]: valorTriplo(valorDoEvento(evento)) } });
  }
}
