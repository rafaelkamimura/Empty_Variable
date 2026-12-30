import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { ContaGrauComponent } from "../componentes/crafts/conta-grau.component";
import { ModosEncantamentosComponent } from "../componentes/encantamentos/modos-encantamentos.component";
import { PainelItemComponent } from "../componentes/encantamentos/painel-item.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { RessalvaDadosComponent } from "../componentes/ressalva-dados.component";
import { CraftsStore } from "../data/crafts.store";
import { EncantamentosStore } from "../data/encantamentos.store";
import type { NovoPedido } from "../data/lista";
import type { Oficina } from "../data/oficina";
import { RadarStore } from "../data/radar.store";

/** Quanto custa subir o grau de uma peça. */
@Component({
  selector: "app-grau-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    ContaGrauComponent,
    EstadoComponent,
    EstadoProntoDirective,
    ModosEncantamentosComponent,
    MolduraRadarComponent,
    PainelItemComponent,
    RessalvaDadosComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Aumento de grau"
      subtitulo="A chance e o custo de cada etapa, com ou sem Bênção de Éter."
      [resumo]="radar.resumo()"
    >
      <app-modos-encantamentos atual="grau" />
      <ui-aviso tom="alerta" data-testid="grau-ressalva"><app-ressalva-dados /></ui-aviso>
      <ui-estado
        [valor]="encantamentos.oficina()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="2"
        (tentarNovamente)="encantamentos.carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="encantamentos.oficina()" let-oficina>
          <app-conta-grau
            [oficina]="oficina"
            [pedido]="crafts.grau()"
            (mudar)="crafts.mudarGrau($event)"
            (mandar)="mandar($event, oficina)"
          />
          <app-painel-item [oficina]="oficina" [item]="item()" (fechar)="fecharItem()" />
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
})
export class GrauPage {
  /** Id do item com a ficha aberta, do endereço. */
  readonly item = input<string>();

  protected readonly radar = inject(RadarStore);
  protected readonly encantamentos = inject(EncantamentosStore);
  protected readonly crafts = inject(CraftsStore);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  constructor() {
    void this.encantamentos.carregar();
  }

  protected mandar(pedido: NovoPedido, oficina: Oficina): void {
    // Esta tela não pergunta se a pessoa quer fabricar: a lista fica como estava.
    this.crafts.mandar(pedido, { fabricando: false, manuais: [] }, oficina);
    void this.router.navigate(["/radar/encantamentos/crafts"]);
  }

  protected fecharItem(): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { item: null },
      queryParamsHandling: "merge",
    });
  }
}
