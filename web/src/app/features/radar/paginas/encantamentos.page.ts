import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { CabecalhoSistemaComponent } from "../componentes/encantamentos/cabecalho-sistema.component";
import type { DesejoDoSorteio } from "../componentes/encantamentos/entrada-sorteio.component";
import { EscolhaSistemaComponent } from "../componentes/encantamentos/escolha-sistema.component";
import { ModoCustoComponent } from "../componentes/encantamentos/modo-custo.component";
import { ModoEncantarComponent } from "../componentes/encantamentos/modo-encantar.component";
import { ModosEncantamentosComponent } from "../componentes/encantamentos/modos-encantamentos.component";
import { ObterPecaComponent } from "../componentes/encantamentos/obter-peca.component";
import { PainelItemComponent } from "../componentes/encantamentos/painel-item.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import type { Extras } from "../data/conta";
import { CraftsStore } from "../data/crafts.store";
import { EncantamentosStore } from "../data/encantamentos.store";
import type { NovoPedido } from "../data/lista";
import type { AcaoDaMesa } from "../data/mesa";
import { mudarDesejo } from "../data/meta";
import { aplicarMudanca, type MudancaDaMeta } from "../data/meta-edicao";
import { fabricacoesDe, type Oficina, pecaDe, sistemaDe } from "../data/oficina";
import { RadarStore } from "../data/radar.store";

/**
 * Encantamentos e crafts. O sistema, a peça e o item aberto ficam no endereço; sem eles, a página
 * volta ao que a pessoa abriu por último neste navegador.
 */
@Component({
  selector: "app-encantamentos-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CabecalhoSistemaComponent,
    EscolhaSistemaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    ModoCustoComponent,
    ModoEncantarComponent,
    ModosEncantamentosComponent,
    MolduraRadarComponent,
    ObterPecaComponent,
    PainelItemComponent,
  ],
  template: `
    <app-moldura-radar
      titulo="Encantamentos e crafts"
      subtitulo="Encante com as chances do jogo, veja o custo e o que cada peça faz."
      [resumo]="radar.resumo()"
    >
      <app-modos-encantamentos [atual]="modoAtual()" />
      <ui-estado
        [valor]="store.oficina()"
        formatoCarregando="cartoes"
        [quantidadeCarregando]="4"
        (tentarNovamente)="store.carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="store.oficina()" let-oficina>
          @if (aberto(); as a) {
            <div class="oficina">
              <app-escolha-sistema
                class="sistemas"
                [oficina]="oficina"
                [atual]="a.sistema.id"
                (escolhido)="abrirSistema($event)"
              />
              <div class="pilha">
                <app-cabecalho-sistema [oficina]="oficina" [sistema]="a.sistema" [peca]="a.peca" />
                @if (modoAtual() === "custo") {
                  <app-modo-custo
                    [oficina]="oficina"
                    [variante]="a.variante"
                    [peca]="a.peca"
                    [metas]="a.metas"
                    [extras]="a.extras"
                    [contagem]="store.contagem()"
                    [precos]="crafts.precos()"
                    (mudanca)="mudarMeta($event)"
                    (extrasMudaram)="mudarExtras($event)"
                    (fabricando)="store.contarFabricando($event)"
                    (receita)="store.alternarReceita($event, oficina)"
                    (mandar)="mandar($event, oficina)"
                  />
                } @else {
                  <app-modo-encantar
                    [oficina]="oficina"
                    [variante]="a.variante"
                    [mesa]="a.mesa"
                    [metas]="a.metas"
                    [contagem]="store.contagem()"
                    (acao)="agir($event)"
                    (desejo)="querer($event)"
                    (fabricando)="store.contarFabricando($event)"
                    (receita)="store.alternarReceita($event, oficina)"
                  />
                  @if (a.fabricavel) {
                    <app-obter-peca
                      [oficina]="oficina"
                      [variante]="a.variante"
                      [peca]="a.peca"
                      [contagem]="store.contagem()"
                      (fabricando)="store.contarFabricando($event)"
                      (receita)="store.alternarReceita($event, oficina)"
                      (mandar)="mandar($event, oficina)"
                    />
                  }
                }
              </div>
            </div>
          }
          <app-painel-item [oficina]="oficina" [item]="item()" (fechar)="fecharItem()" />
        </ng-template>
      </ui-estado>
    </app-moldura-radar>
  `,
  styles: `
    .oficina,
    .pilha {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-4);
      align-items: start;
    }
    @container conteudo (min-width: 1000px) {
      .oficina {
        grid-template-columns: 230px minmax(0, 1fr);
      }
    }
  `,
})
export class EncantamentosPage {
  /** Id do sistema, do endereço. */
  readonly sistema = input<string>();
  /** Id da peça, do endereço. */
  readonly peca = input<string>();
  /** Id do item com a ficha aberta, do endereço. */
  readonly item = input<string>();
  /** O modo, do endereço. */
  readonly modo = input<string>();

  protected readonly radar = inject(RadarStore);
  protected readonly store = inject(EncantamentosStore);
  protected readonly crafts = inject(CraftsStore);
  /** Sem modo no endereço, ou com um que não existe, abre o Encantar. */
  protected readonly modoAtual = computed(() => (this.modo() === "custo" ? "custo" : "encantar"));
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  private readonly oficina = computed(() => {
    const o = this.store.oficina();
    return o.estado === "pronto" ? o.dados : null;
  });
  /** O sistema e a peça na tela: os do endereço, os últimos abertos ou os primeiros. */
  private readonly escolhido = computed(() => {
    const o = this.oficina();
    if (!o) return null;
    const sistema =
      sistemaDe(o, this.sistema()) ?? sistemaDe(o, this.store.sistemaSalvo()) ?? o.grupos[0]?.sistemas[0];
    if (!sistema) return null;
    const pedida = Number(this.peca()) || this.store.pecasSalvas()[sistema.id];
    return { sistema, ...pecaDe(sistema, pedida ?? null) };
  });
  protected readonly aberto = computed(() => {
    const e = this.escolhido();
    if (!e) return null;
    return {
      ...e,
      mesa: this.store.mesa(e.sistema, e.variante),
      metas: this.store.meta(e.sistema, e.variante),
      extras: this.store.extras(e.sistema, e.variante),
      fabricavel: fabricacoesDe(e.variante, e.peca.item).length > 0,
    };
  });
  constructor() {
    void this.store.carregar();
    effect(() => {
      const e = this.escolhido();
      if (e) untracked(() => this.store.lembrar(e.sistema.id, e.peca.item));
    });
  }

  protected abrirSistema(sistema: string): void {
    this.mudarEndereco({ sistema, peca: null, item: null });
  }

  protected fecharItem(): void {
    this.mudarEndereco({ item: null });
  }

  protected agir(acao: AcaoDaMesa): void {
    const e = this.escolhido();
    if (e) this.store.agir(e.sistema, e.variante, acao);
  }

  protected querer(desejo: DesejoDoSorteio): void {
    const e = this.escolhido();
    if (!e) return;
    const metas = mudarDesejo(e.variante, this.store.meta(e.sistema, e.variante), desejo);
    this.store.mudarMeta(e.sistema, e.variante, metas);
  }

  protected mudarMeta(m: MudancaDaMeta): void {
    const e = this.escolhido();
    if (!e) return;
    const metas = this.store.meta(e.sistema, e.variante);
    this.store.mudarMeta(e.sistema, e.variante, aplicarMudanca(e.variante, metas, m));
  }

  protected mudarExtras(extras: Extras): void {
    const e = this.escolhido();
    if (e) this.store.mudarExtras(e.sistema, e.variante, extras);
  }

  protected mandar(pedido: NovoPedido, oficina: Oficina): void {
    this.crafts.mandar(pedido, this.store.contagem(), oficina);
    void this.router.navigate(["/radar/encantamentos/crafts"]);
  }

  private mudarEndereco(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], { relativeTo: this.rota, queryParams, queryParamsHandling: "merge" });
  }
}
