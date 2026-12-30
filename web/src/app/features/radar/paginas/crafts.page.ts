import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { AvisoComponent } from "../../../shared/ui/aviso/aviso.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PedidosComponent } from "../componentes/crafts/pedidos.component";
import { PlanoComponent } from "../componentes/crafts/plano.component";
import { ReceitasComponent } from "../componentes/crafts/receitas.component";
import { ModosEncantamentosComponent } from "../componentes/encantamentos/modos-encantamentos.component";
import { PainelItemComponent } from "../componentes/encantamentos/painel-item.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { RessalvaDadosComponent } from "../componentes/ressalva-dados.component";
import { CraftsStore } from "../data/crafts.store";
import { EncantamentosStore } from "../data/encantamentos.store";
import { montarPlano, planoEmTexto } from "../data/lista";
import { nomeDoItem } from "../data/oficina";
import { RadarStore } from "../data/radar.store";

/** Crafts e materiais: a lista do que a pessoa quer e tudo o que falta juntar para ela. */
@Component({
  selector: "app-crafts-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvisoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    ModosEncantamentosComponent,
    MolduraRadarComponent,
    PainelItemComponent,
    PedidosComponent,
    PlanoComponent,
    RessalvaDadosComponent,
    ReceitasComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Crafts e materiais"
      subtitulo="Junte receitas, metas e graus numa lista e veja tudo o que falta."
      [resumo]="radar.resumo()"
    >
      <app-modos-encantamentos atual="crafts" />
      <ui-aviso tom="alerta" data-testid="crafts-ressalva"><app-ressalva-dados /></ui-aviso>
      <ui-estado
        [valor]="encantamentos.oficina()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="4"
        (tentarNovamente)="encantamentos.carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="encantamentos.oficina()" let-oficina>
          <div class="crafts">
            <app-pedidos
              class="pedidos"
              [oficina]="oficina"
              [lista]="crafts.lista()"
              (acao)="crafts.agir($event, oficina)"
              (limpar)="limpar()"
            />
            @if (plano(); as p) {
              <app-plano
                class="plano"
                [oficina]="oficina"
                [plano]="p"
                (acao)="crafts.agir($event, oficina)"
                (copiar)="copiar()"
              />
            }
            <app-receitas
              class="receitas"
              [oficina]="oficina"
              [lista]="crafts.lista()"
              (acao)="crafts.agir($event, oficina)"
            />
          </div>
          <app-painel-item [oficina]="oficina" [item]="item()" (fechar)="fecharItem()" />
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
  styles: `
    .crafts {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-4);
      align-items: start;
    }
    @container conteudo (min-width: 1000px) {
      .crafts:has(.plano) {
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
        grid-template-rows: auto 1fr;
      }
      .plano {
        grid-area: 1 / 2 / 3 / 3;
      }
      .receitas {
        grid-column: 1;
      }
    }
  `,
})
export class CraftsPage {
  /** Id do item com a ficha aberta, do endereço. */
  readonly item = input<string>();

  protected readonly radar = inject(RadarStore);
  protected readonly encantamentos = inject(EncantamentosStore);
  protected readonly crafts = inject(CraftsStore);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  private readonly oficina = computed(() => {
    const o = this.encantamentos.oficina();
    return o.estado === "pronto" ? o.dados : null;
  });
  /** Null com a lista vazia. */
  protected readonly plano = computed(() => {
    const o = this.oficina();
    const lista = this.crafts.lista();
    return o && lista.length > 0 ? montarPlano(lista, o.receitaDe, this.crafts.recursos()) : null;
  });

  constructor() {
    void this.encantamentos.carregar();
  }

  protected async limpar(): Promise<void> {
    const o = this.oficina();
    const sim = await this.confirmacao.perguntar({
      titulo: "Limpar a lista?",
      descricao: "Todos os pedidos saem da lista. O que você tem e os preços continuam guardados.",
      confirmar: "Limpar a lista",
      perigo: true,
    });
    if (sim && o) this.crafts.agir({ tipo: "limpar" }, o);
  }

  protected async copiar(): Promise<void> {
    const o = this.oficina();
    const plano = this.plano();
    if (!o || !plano) return;
    try {
      await navigator.clipboard.writeText(planoEmTexto(plano, (i) => nomeDoItem(o, i)));
      this.acao.avisar("Lista copiada");
    } catch {
      this.acao.avisar("O navegador não deixou copiar a lista");
    }
  }

  protected fecharItem(): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { item: null },
      queryParamsHandling: "merge",
    });
  }
}
