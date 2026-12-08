import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { novaChave } from "../../../shared/utils/chave";
import { atalhosDe, type ConteudoEvento } from "../data/eventos.modelos";
import { ChaveEventoComponent } from "./chave-evento.component";

/**
 * Corpo da página de um evento, no formato da landing do campeonato de PvP: chamada, destaques,
 * atalhos para as seções e um bloco por seção. O título e o resumo ficam no `ui-pagina` de quem usa.
 */
@Component({
  selector: "app-conteudo-evento",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BotaoComponent, CartaoComponent, ChaveEventoComponent],
  templateUrl: "./conteudo-evento.component.html",
  styleUrl: "./conteudo-evento.component.scss",
})
export class ConteudoEventoComponent {
  readonly conteudo = input.required<ConteudoEvento>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly prefixo = novaChave();
  protected readonly atalhos = computed(() => atalhosDe(this.conteudo()));

  protected idTitulo(indice: number): string {
    return `evento-${this.prefixo}-secao-${indice}`;
  }

  /** Leva à seção e põe o foco no título dela, para o leitor de tela anunciar onde chegou (§7). */
  protected irPara(indice: number): void {
    const titulo = this.host.querySelector<HTMLElement>(`[data-secao="${indice}"] h2`);
    titulo?.scrollIntoView({ block: "start" });
    titulo?.focus({ preventScroll: true });
  }
}
