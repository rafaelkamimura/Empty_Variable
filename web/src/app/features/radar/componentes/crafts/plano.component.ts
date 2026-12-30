import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import {
  ChipsFiltroComponent,
  type OpcaoChip,
} from "../../../../shared/ui/chips-filtro/chips-filtro.component";
import { TabelaDirective } from "../../../../shared/ui/tabela/tabela.directive";
import type { AcaoDosCrafts } from "../../data/crafts";
import type { Plano } from "../../data/lista";
import { contar, numero, zenyCurto } from "../../data/numeros";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { IconeItemComponent } from "../encantamentos/icone-item.component";
import { type NumeroEmDestaque, NumerosDestaqueComponent } from "../encantamentos/numeros-destaque.component";
import { CampoQuantiaComponent } from "./campo-quantia.component";

const MODOS: readonly OpcaoChip[] = [
  { valor: "comprar", rotulo: "Comprar pronto" },
  { valor: "fabricar", rotulo: "Fabricar tudo" },
];

/** Tudo o que falta juntar para a lista, com o que a pessoa já tem e quanto paga. */
@Component({
  selector: "app-plano",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    BotaoComponent,
    CampoQuantiaComponent,
    ChipsFiltroComponent,
    IconeItemComponent,
    NumerosDestaqueComponent,
    TabelaDirective,
  ],
  templateUrl: "./plano.component.html",
  styleUrl: "./plano.component.scss",
})
export class PlanoComponent {
  readonly oficina = input.required<Oficina>();
  readonly plano = input.required<Plano>();
  readonly acao = output<AcaoDosCrafts>();
  readonly copiar = output();

  protected readonly modos = MODOS;
  protected readonly numeros = computed((): NumeroEmDestaque[] => {
    const { taxas, taxasDeCraft, compra, semPreco } = this.plano();
    const crafts = taxasDeCraft > 0.5 ? `, ${zenyCurto(taxasDeCraft)} disso em crafts` : "";
    const destaque = [{ valor: zenyCurto(taxas), rotulo: `cobrado pelos NPCs${crafts}` }];
    if (compra === 0) return destaque;
    const faltam = semPreco > 0 ? ` (${contar(semPreco, "material", "materiais")} sem preço)` : "";
    return [
      ...destaque,
      { valor: zenyCurto(compra), rotulo: `em materiais, pelos seus preços${faltam}` },
      { valor: zenyCurto(compra + taxas), rotulo: "no total" },
    ];
  });
  protected readonly linhas = computed(() =>
    this.plano().materiais.map((m) => ({
      ...m,
      nome: nomeDoItem(this.oficina(), m.item),
      quanto: m.fabricar > 0 ? `fabricar ${numero(m.fabricar, 0)}` : numero(m.falta, 0),
    })),
  );

  protected contarComo(modo: string): void {
    this.acao.emit({ tipo: modo === "fabricar" ? "fabricar-tudo" : "comprar-tudo" });
  }
}
