import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { IconeComponent } from "../../../shared/dominio/icone.component";
import { BadgeComponent } from "../../../shared/ui/badge/badge.component";
import { type ConteudoDoRadar, rotuloDaCategoria } from "../data/conteudos";
import { formatarData } from "../data/formato";
import { ChegadasComponent } from "./chegadas.component";
import { FontesComponent } from "./fontes.component";
import { LinksConteudosComponent } from "./links-conteudos.component";
import { SeloSituacaoComponent } from "./selo-situacao.component";
import { TabelaConteudoComponent } from "./tabela-conteudo.component";

/**
 * Tudo o que o Radar sabe de um conteúdo. O que ainda falta confirmar, as divergências e as fontes
 * ficam abertos, no corpo da ficha: nada disso é recolhido (D65).
 */
@Component({
  selector: "app-ficha-conteudo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    IconeComponent,
    ChegadasComponent,
    FontesComponent,
    LinksConteudosComponent,
    SeloSituacaoComponent,
    TabelaConteudoComponent,
  ],
  templateUrl: "./ficha-conteudo.component.html",
  styleUrl: "./ficha-conteudo.component.scss",
})
export class FichaConteudoComponent {
  readonly conteudo = input.required<ConteudoDoRadar>();

  protected readonly categoria = computed(() => rotuloDaCategoria(this.conteudo().categoria));
  protected readonly mudancas = computed(() =>
    this.conteudo().mudancas.map((m) => ({ ...m, quando: formatarData(m.data) ?? m.data })),
  );
}
