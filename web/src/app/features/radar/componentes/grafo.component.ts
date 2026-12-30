import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { select } from "d3-selection";
import { type D3ZoomEvent, zoom, zoomIdentity, type ZoomTransform } from "d3-zoom";
import { ICONES } from "../../../shared/dominio/icone.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { ROTULO_SITUACAO } from "../data/conteudos";
import { cadeiaDe, type Disposicao, type NoDoGrafo } from "../data/grafo";
import { RAIO } from "../data/geometria-grafo";
import { APARENCIA_DA_SITUACAO } from "./aparencia-situacao";

/** Abaixo desta escala, os nomes ficam pequenos demais para ler. */
const ESCALA_LEGIVEL = 0.75;
/** Um grafo pequeno não precisa crescer mais que isso para encher o quadro. */
const ESCALA_MAXIMA = 1.1;
const PASSO_DO_ZOOM = 1.3;
const ALTURA_MINIMA = 420;
/** Até onde dá para arrastar além do desenho. */
const MARGEM_DO_QUADRO = 160;

/**
 * O grafo dos conteúdos: cada nó é um link e as setas ligam o que vem antes ao que depende dele. Dá
 * para arrastar e aproximar, também pelos botões. A roda do mouse só aproxima com Ctrl, para não
 * prender a rolagem da página.
 */
@Component({
  selector: "app-grafo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BotaoComponent],
  templateUrl: "./grafo.component.html",
  styleUrl: "./grafo.component.scss",
})
export class GrafoComponent {
  readonly disposicao = input.required<Disposicao>();
  /** Ids que passam pelos filtros; os outros ficam apagados. */
  readonly visiveis = input.required<ReadonlySet<string>>();
  readonly selecionado = input<string | null>(null);
  /** O nó abre a ficha ao lado, nesta página. Senão, leva à página da ficha. */
  readonly abreAoLado = input.required<boolean>();

  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>("svg");
  private readonly tamanho = signal({ largura: 0, altura: 0 });
  private readonly vista = signal<ZoomTransform>(zoomIdentity);
  /** O grafo cabe inteiro na vertical: arrastar para cima ou para baixo no celular rola a página. */
  protected readonly altura = computed(() => {
    const { largura, altura } = this.disposicao();
    const escala = Math.min(ESCALA_MAXIMA, Math.max(ESCALA_LEGIVEL, this.tamanho().largura / largura));
    return Math.max(ALTURA_MINIMA, Math.ceil(altura * escala));
  });
  protected readonly raio = RAIO;
  protected readonly transformacao = computed(() => this.vista().toString());

  /** O nó sob o mouse ou com o foco do teclado. */
  protected readonly apontado = signal<string | null>(null);
  private readonly cadeia = computed(() => {
    const id = this.apontado() ?? this.selecionado();
    return id === null
      ? null
      : cadeiaDe(
          this.disposicao().nos.map((n) => n.conteudo),
          id,
        );
  });
  protected readonly nos = computed(() =>
    this.disposicao().nos.map((n) => {
      const { id, titulo, titulo_curto, situacao } = n.conteudo;
      const { tom, icone } = APARENCIA_DA_SITUACAO[situacao];
      return {
        id,
        nome: titulo_curto,
        quando: n.quando,
        largura: n.largura,
        rotulo: [titulo, ROTULO_SITUACAO[situacao], n.quando].filter((t) => t !== null).join(", "),
        lugar: `translate(${n.x},${n.y})`,
        tom,
        formas: ICONES[icone].map((f) =>
          "c" in f ? { circulo: f.c, traco: null } : { circulo: null, traco: f.d },
        ),
        apagado: !this.visiveis().has(id) || this.cadeia()?.has(id) === false,
      };
    }),
  );
  protected readonly arestas = computed(() =>
    this.disposicao().arestas.map((a) => {
      const naCadeia = this.cadeia()?.has(a.de) === true && this.cadeia()?.has(a.para) === true;
      return {
        ...a,
        acesa: naCadeia,
        apagada:
          (this.cadeia() !== null && !naCadeia) || !this.visiveis().has(a.de) || !this.visiveis().has(a.para),
      };
    }),
  );

  private readonly controle = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.25, 3])
    .filter((e: MouseEvent) => (e.type === "wheel" ? e.ctrlKey || e.metaKey : !e.ctrlKey && !e.button))
    // Um passo da roda e o gesto de pinça chegam com valores muito diferentes: o limite os iguala.
    .wheelDelta((e) => Math.max(-0.4, Math.min(0.4, -e.deltaY * 0.02)))
    .on("zoom", (e: D3ZoomEvent<SVGSVGElement, unknown>) => this.vista.set(e.transform));

  constructor() {
    const observador = new ResizeObserver(([e]) => {
      if (e) this.tamanho.set({ largura: e.contentRect.width, altura: e.contentRect.height });
    });
    inject(DestroyRef).onDestroy(() => observador.disconnect());
    effect(() => {
      const el = this.svg().nativeElement;
      select(el).call(this.controle).on("dblclick.zoom", null);
      observador.observe(el);
    });
    // Ao trocar a disposição ou o tamanho, mostra o começo dela ou o conteúdo escolhido.
    effect(() => {
      const { largura, altura } = this.tamanho();
      const d = this.disposicao();
      if (largura === 0) return;
      this.controle
        .extent([
          [0, 0],
          [largura, altura],
        ])
        .translateExtent([
          [-MARGEM_DO_QUADRO, -MARGEM_DO_QUADRO],
          [d.largura + MARGEM_DO_QUADRO, d.altura + MARGEM_DO_QUADRO],
        ]);
      // Sem rastrear: mover o grafo muda a posição que estas funções leem.
      untracked(() => {
        this.enquadrar(ESCALA_LEGIVEL);
        const no = d.nos.find((n) => n.conteudo.id === this.selecionado());
        if (no) this.centralizar(no);
      });
    });
  }

  protected aproximar(vezes: 1 | -1): void {
    select(this.svg().nativeElement).call(this.controle.scaleBy, PASSO_DO_ZOOM ** vezes);
  }

  /** Mostra o grafo inteiro; com um mínimo de escala, a parte por onde a leitura começa. */
  protected enquadrar(minimo = 0): void {
    const { largura, altura } = this.tamanho();
    const d = this.disposicao();
    const escala = Math.max(minimo, Math.min(largura / d.largura, altura / d.altura, ESCALA_MAXIMA));
    const sobraX = largura - d.largura * escala;
    const sobraY = altura - d.altura * escala;
    const lado = { esquerda: 0, meio: 0.5, direita: 1 }[d.comecar];
    const x = sobraX * (sobraX < 0 ? lado : 0.5);
    this.mover(zoomIdentity.translate(x, sobraY < 0 && lado !== 0.5 ? 0 : sobraY / 2).scale(escala));
  }

  /** Pelo teclado, o nó com o foco pode estar fora do quadro. Com o mouse, ele já está à vista. */
  protected focar(id: string, evento: FocusEvent): void {
    this.apontado.set(id);
    if (!(evento.target as Element).matches(":focus-visible")) return;
    const no = this.disposicao().nos.find((n) => n.conteudo.id === id);
    const { largura, altura } = this.tamanho();
    if (!no) return;
    const [x, y] = this.vista().apply([no.x, no.y]);
    if (x < 20 || y < 20 || x > largura - 120 || y > altura - 20) this.centralizar(no);
  }

  /** Leva o nó para o meio do quadro, sem passar da borda do grafo. */
  private centralizar(no: NoDoGrafo): void {
    const { largura, altura } = this.tamanho();
    const d = this.disposicao();
    const escala = Math.max(ESCALA_LEGIVEL, this.vista().k);
    const eixo = (quadro: number, total: number, meio: number): number => {
      const sobra = quadro - total * escala;
      return sobra >= 0 ? sobra / 2 : Math.min(0, Math.max(sobra, quadro / 2 - meio * escala));
    };
    const x = eixo(largura, d.largura, no.x + no.largura / 2);
    this.mover(zoomIdentity.translate(x, eixo(altura, d.altura, no.y)).scale(escala));
  }

  private mover(vista: ZoomTransform): void {
    select(this.svg().nativeElement).call(this.controle.transform, vista);
  }
}
