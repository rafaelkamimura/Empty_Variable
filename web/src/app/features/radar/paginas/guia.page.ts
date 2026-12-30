import { DOCUMENT } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  untracked,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { Guia } from "@betel/radar";
import { type Carregavel, pronto } from "../../../shared/utils/carregavel";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { BlocosGuiaComponent } from "../componentes/blocos-guia.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { SecoesGuiaComponent } from "../componentes/secoes-guia.component";
import { SeloSituacaoComponent } from "../componentes/selo-situacao.component";
import { idDaSecao } from "../data/guias";
import { RadarStore } from "../data/radar.store";

/** Um guia. A seção fica no endereço (`#secao-…`), para dar para guardar e compartilhar. */
@Component({
  selector: "app-guia-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    BlocosGuiaComponent,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    MolduraRadarComponent,
    SecoesGuiaComponent,
    SeloSituacaoComponent,
  ],
  template: `
    <app-moldura-radar [titulo]="titulo()" [resumo]="store.resumo()">
      @if (conteudo(); as c) {
        <div class="topo">
          <app-selo-situacao [situacao]="c.situacao" />
          <span class="latam">{{ c.fraseLatam }}</span>
          <ul aria-label="Relacionados" data-testid="guia-relacionados">
            <li>
              <a uiBotao tamanho="p" [routerLink]="['/radar/conteudos', c.id]">Ver a ficha</a>
            </li>
            @for (g of irmaos(); track g.id) {
              <li>
                <a uiBotao tamanho="p" [routerLink]="['/radar/guias', g.id]">{{ g.curto }}</a>
              </li>
            }
            @for (s of c.sistemas; track s.id) {
              <li>
                <a uiBotao tamanho="p" routerLink="/radar/encantamentos" [queryParams]="{ sistema: s.id }"
                  >Simular: {{ s.curto }}</a
                >
              </li>
            }
          </ul>
        </div>
      }
      <ui-estado
        [valor]="estado()"
        [quantidadeCarregando]="10"
        mensagemVazio="O Radar não tem esse guia. O endereço pode ter mudado."
        (tentarNovamente)="carregar(true)"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-guia>
          @if (guia) {
            <div class="guia">
              <app-secoes-guia class="secoes" [indice]="guia.indice" (escolhida)="irPara($event)" />
              <article [attr.aria-label]="guia.titulo">
                <app-blocos-guia [guia]="guia" />
              </article>
            </div>
          }
        </ng-template>
      </ui-estado>
      @if (naoAchou()) {
        <a uiBotao class="voltar" routerLink="/radar/guias">Ver todos os guias</a>
      }
    </app-moldura-radar>
  `,
  styles: `
    .topo,
    .topo ul {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--esp-2);
    }
    .topo ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .latam {
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    .guia {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--esp-4);
      align-items: start;
    }
    .voltar {
      align-self: center;
    }
    @container conteudo (min-width: 1000px) {
      .guia {
        grid-template-columns: 240px minmax(0, 1fr);
        gap: var(--esp-5);
      }
      .secoes {
        position: sticky;
        top: calc(var(--altura-topo) + var(--esp-3));
        max-height: calc(100dvh - var(--altura-topo) - var(--esp-5));
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: var(--borda-forte) transparent;
      }
    }
  `,
})
export class GuiaPage {
  /** Id do guia, do endereço. */
  readonly id = input.required<string>();

  protected readonly store = inject(RadarStore);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly documento = inject(DOCUMENT);
  private readonly fragmento = toSignal(this.rota.fragment, { initialValue: null });

  /** Null quando o índice não tem o guia. Sem o índice, o guia não é pedido. */
  protected readonly estado = computed((): Carregavel<Guia | null> => {
    const r = this.store.radar();
    if (r.estado !== "pronto") return r;
    if (!r.dados.guias.some((g) => g.id === this.id())) return pronto(null);
    return this.store.guia(this.id()).valor();
  });
  private readonly guia = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" ? e.dados : null;
  });
  protected readonly titulo = computed(() => {
    const r = this.store.radar();
    const resumo = r.estado === "pronto" ? r.dados.guias.find((g) => g.id === this.id()) : undefined;
    return resumo?.titulo ?? "Guia do Radar";
  });
  protected readonly conteudo = computed(() => {
    const r = this.store.radar();
    if (r.estado !== "pronto") return null;
    return r.dados.conteudos.find((c) => c.guias.some((g) => g.id === this.id())) ?? null;
  });
  protected readonly irmaos = computed(() =>
    (this.conteudo()?.guias ?? []).filter((g) => g.id !== this.id()),
  );
  protected readonly naoAchou = computed(() => {
    const e = this.estado();
    return e.estado === "pronto" && e.dados === null;
  });

  constructor() {
    void this.store.carregar();
    effect(() => {
      const r = this.store.radar();
      const id = this.id();
      if (r.estado === "pronto" && r.dados.guias.some((g) => g.id === id)) {
        untracked(() => void this.store.guia(id).carregar());
      }
    });
    // Rola até a seção do endereço quando o guia aparece e a cada troca de seção.
    effect(() => {
      const fragmento = this.fragmento();
      if (fragmento && this.guia()) untracked(() => this.mostrar(fragmento));
    });
  }

  protected carregar(forcar: boolean): void {
    if (this.store.radar().estado === "pronto") void this.store.guia(this.id()).carregar(forcar);
    else void this.store.carregar(forcar);
  }

  protected irPara(secao: string): void {
    const fragment = idDaSecao(secao);
    if (fragment === this.fragmento()) this.mostrar(fragment);
    else void this.router.navigate([], { relativeTo: this.rota, fragment });
  }

  private mostrar(id: string): void {
    // Depois do quadro: a casca põe o foco no h1 ao trocar de página, e a seção vem por cima.
    afterNextRender(
      () =>
        setTimeout(() => {
          const alvo = this.documento.getElementById(id);
          alvo?.scrollIntoView({ block: "start" });
          alvo?.focus({ preventScroll: true });
        }),
      { injector: this.injector },
    );
  }
}
