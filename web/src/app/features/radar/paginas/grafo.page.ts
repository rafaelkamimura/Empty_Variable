import { BreakpointObserver } from "@angular/cdk/layout";
import { DOCUMENT } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { map } from "rxjs";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { ChipsFiltroComponent } from "../../../shared/ui/chips-filtro/chips-filtro.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type FiltroLista, normalizarBusca, opcoesDoFiltro, TODOS } from "../../../shared/utils/filtro-lista";
import { DestaquesRadarComponent } from "../componentes/destaques-radar.component";
import { GrafoComponent } from "../componentes/grafo.component";
import { LegendaGrafoComponent } from "../componentes/legenda-grafo.component";
import { ListaConteudosComponent } from "../componentes/lista-conteudos.component";
import { type ModoDaTela, ModosComponent } from "../componentes/modos.component";
import { MolduraRadarComponent } from "../componentes/moldura-radar.component";
import { PainelConteudoComponent } from "../componentes/painel-conteudo.component";
import { SituacaoServidoresComponent } from "../componentes/situacao-servidores.component";
import { BuscaNosGuias, buscaNoEndereco, MINIMO_DA_BUSCA } from "../data/busca-guias";
import { type ConteudoDoRadar, ROTULO_SITUACAO, SITUACOES } from "../data/conteudos";
import { epocasDoLatam } from "../data/epocas";
import { disporGrafo, MODOS_DO_GRAFO } from "../data/grafo";
import { contar } from "../data/numeros";
import { RadarStore } from "../data/radar.store";

/** A partir desta largura cabem o grafo e a ficha lado a lado. */
const TELA_LARGA = "(min-width: 1080px)";
const modo = (id: string, nome: string): ModoDaTela => ({
  id,
  nome,
  rota: "/radar",
  parametros: { modo: id },
});
const MODOS = [
  modo("kro", "Estreia no kRO"),
  modo("latam", "Chegada ao LATAM"),
  modo("rede", "Rede"),
  modo("lista", "Lista"),
];
const POR_SITUACAO: FiltroLista<ConteudoDoRadar> = {
  chave: "situacao",
  rotulo: "Filtrar por situação",
  rotuloTodos: "Todos",
  valorDe: (c) => c.situacao,
  opcoes: SITUACOES.map((s) => [s, ROTULO_SITUACAO[s]] as const),
};

/**
 * A entrada do Radar: a situação dos servidores e todos os conteúdos, em grafo ou em lista. O modo, a
 * busca e o conteúdo aberto ficam no endereço.
 */
@Component({
  selector: "app-grafo-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [BuscaNosGuias],
  imports: [
    RouterLink,
    CampoComponent,
    CampoControleDirective,
    ChipsFiltroComponent,
    DestaquesRadarComponent,
    EstadoComponent,
    EstadoProntoDirective,
    GrafoComponent,
    LegendaGrafoComponent,
    ListaConteudosComponent,
    ModosComponent,
    MolduraRadarComponent,
    PainelConteudoComponent,
    SituacaoServidoresComponent,
    VazioComponent,
  ],
  templateUrl: "./grafo.page.html",
  styleUrl: "./grafo.page.scss",
})
export class GrafoPage {
  /** Do endereço: o modo, a busca e o conteúdo com a ficha aberta. */
  readonly modo = input<string>();
  readonly q = input<string>();
  readonly no = input<string>();

  protected readonly store = inject(RadarStore);
  protected readonly busca = inject(BuscaNosGuias);
  protected readonly digitar = buscaNoEndereco();
  private readonly documento = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly telas = inject(BreakpointObserver);

  protected readonly larga = toSignal(this.telas.observe(TELA_LARGA).pipe(map((t) => t.matches)), {
    initialValue: this.telas.isMatched(TELA_LARGA),
  });
  protected readonly modos = MODOS;
  /** Sem modo no endereço, a tela estreita abre na lista, que dá para ler sem aproximar. */
  protected readonly modoAtual = computed(() => {
    const pedido = this.modo();
    if (MODOS.some((m) => m.id === pedido)) return pedido as string;
    return this.larga() ? "kro" : "lista";
  });

  protected readonly situacao = signal(TODOS);
  protected readonly termo = computed(() => normalizarBusca(this.q() ?? ""));
  private readonly radar = computed(() => {
    const r = this.store.radar();
    return r.estado === "pronto" ? r.dados : null;
  });
  /** Os que têm a busca no texto da ficha. */
  private readonly achados = computed(() =>
    (this.radar()?.conteudos ?? []).filter((c) => c.busca.includes(this.termo())),
  );
  protected readonly situacoes = computed(() => opcoesDoFiltro(this.achados(), POR_SITUACAO));
  protected readonly filtrados = computed(() => {
    const s = this.situacao();
    return s === TODOS ? this.achados() : this.achados().filter((c) => c.situacao === s);
  });
  protected readonly visiveis = computed(() => new Set(this.filtrados().map((c) => c.id)));
  protected readonly contagem = computed(() => {
    const total = this.radar()?.conteudos.length ?? 0;
    const n = this.filtrados().length;
    return n === total ? contar(total, "conteúdo", "conteúdos") : `${n} de ${total} conteúdos`;
  });
  /** Onde mais a busca aparece: pesquisas e guias, com a contagem e o caminho até eles. */
  protected readonly outrosLugares = computed(() => {
    if (this.termo().length < MINIMO_DA_BUSCA) return [];
    const p = this.store.pesquisas();
    const g = this.busca.resultado();
    const pesquisas =
      p.estado === "pronto" ? p.dados.filter((x) => x.busca.includes(this.termo())).length : 0;
    const trechos = g.estado === "pronto" ? g.dados.total : 0;
    return [
      { rota: "/radar/pesquisas", total: pesquisas, frase: contar(pesquisas, "pesquisa", "pesquisas") },
      { rota: "/radar/guias", total: trechos, frase: `${contar(trechos, "trecho", "trechos")} nos guias` },
    ].filter((l) => l.total > 0);
  });

  protected readonly epocas = computed(() => {
    const r = this.radar();
    return r ? epocasDoLatam(r, this.filtrados()) : [];
  });
  protected readonly disposicao = computed(() => {
    const r = this.radar();
    const m = MODOS_DO_GRAFO.find((x) => x === this.modoAtual());
    return r && m ? disporGrafo(r, m) : null;
  });
  protected readonly aberto = computed(() => {
    const conteudo = this.radar()?.conteudos.find((c) => c.id === this.no());
    return this.larga() ? (conteudo ?? null) : null;
  });

  constructor() {
    void this.store.carregar();
    effect(() => {
      const termo = this.termo();
      if (termo.length < MINIMO_DA_BUSCA) return;
      untracked(() => {
        void this.busca.buscar(termo);
        void this.store.carregarPesquisas();
      });
    });
  }

  /** Fecha a ficha e devolve o foco ao conteúdo dela no grafo. */
  protected async fechar(): Promise<void> {
    const id = this.no();
    await this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { no: null },
      queryParamsHandling: "merge",
    });
    this.documento.getElementById(`no-${id}`)?.focus();
  }
}
