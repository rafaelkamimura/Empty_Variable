import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Sistema } from "@betel/radar";
import { IconeComponent } from "../../../../shared/dominio/icone.component";
import { AvisoComponent } from "../../../../shared/ui/aviso/aviso.component";
import { BadgeComponent } from "../../../../shared/ui/badge/badge.component";
import { idDaSecao } from "../../data/guias";
import { type Oficina, type PecaDaOficina, pecasDe } from "../../data/oficina";
import { EfeitosComponent } from "./efeitos.component";
import { RessalvaDadosComponent } from "../ressalva-dados.component";
import { IconeItemComponent } from "./icone-item.component";

/** O sistema aberto: quando chega, as ressalvas, as peças e o que a peça escolhida faz. */
@Component({
  selector: "app-cabecalho-sistema",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    BadgeComponent,
    EfeitosComponent,
    IconeComponent,
    IconeItemComponent,
    RessalvaDadosComponent,
    RouterLink,
  ],
  templateUrl: "./cabecalho-sistema.component.html",
  styleUrl: "./cabecalho-sistema.component.scss",
})
export class CabecalhoSistemaComponent {
  readonly oficina = input.required<Oficina>();
  readonly sistema = input.required<Sistema>();
  readonly peca = input.required<PecaDaOficina>();

  protected readonly secao = idDaSecao;
  protected readonly epoca = computed(() => {
    const grupo = this.oficina().grupos.find((g) => g.sistemas.includes(this.sistema()));
    return grupo ?? { id: "fora", nome: "Fora do roadmap do LATAM" };
  });
  protected readonly pecas = computed(() => this.sistema().variantes.flatMap(pecasDe));
  /** Peças com o mesmo nome (ex.: um anel por elemento): o detalhe é que diz qual é qual. */
  protected readonly mesmoNome = computed(() => {
    const pecas = this.pecas();
    return pecas.length > 1 && pecas.every((p) => p.detalhe !== "" && p.nome === pecas[0]?.nome);
  });
  protected readonly nomeDaPeca = computed(() => {
    const { nome, detalhe } = this.peca();
    return this.mesmoNome() ? `${nome}, ${detalhe}` : nome;
  });
  protected readonly efeito = computed(() => this.oficina().efeitos[this.peca().item] ?? null);
}
