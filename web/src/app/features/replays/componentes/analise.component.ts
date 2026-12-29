import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  type OnInit,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { InspecaoComponent } from "./inspecao.component";
import { DanosComponent } from "./danos.component";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import {
  acoesRecentes,
  type Replay,
  type Marcador,
  type Evento,
  ator,
  categoria,
  combate,
  contagens,
  habilidade,
  serie,
  tempo,
} from "../data/analise";

@Component({
  selector: "app-analise",
  host: { "(document:keydown)": "atalho($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    InspecaoComponent,
    DanosComponent,
    BotaoComponent,
    CartaoComponent,
    CampoComponent,
    CampoControleDirective,
    TabelaDirective,
    VazioComponent,
  ],
  templateUrl: "./analise.component.html",
  styleUrl: "./analise.component.scss",
})
export class AnaliseComponent implements OnInit {
  readonly replay = input.required<Replay>();
  readonly inicial = input(0);
  readonly salvo = input(false);
  readonly publico = input(false);
  readonly ocupado = input(false);
  readonly compartilhar = output<number>();
  readonly anotar = output<Marcador[]>();
  readonly ignorar = signal(false);
  readonly trecho = signal<{ inicio: number; fim: number } | null>(null);
  readonly marcasPessoais = computed(() => this.replay().marcadores ?? []);
  ngOnInit() {
    if (this.inicial()) this.ir(this.inicial());
  }
  readonly acoes = computed(() => {
    const { inicio, fim } = this.limites(),
      chefe = this.selecionado(),
      id = this.filtroGrafico();
    return this.replay().eventos.filter((e) => {
      const [tempo, tipo, a, z] = e;
      if (tempo < inicio || tempo > fim || tipo === 2) return false;
      if (chefe && a !== -chefe && z !== -chefe && !(tipo === 1 && a > 0 && z >= 0)) return false;
      if (id !== null && (tipo === 1 ? a !== id && z !== id : (z > 0 ? z : a) !== id)) return false;
      return tipo === 1 || (e[5] > 0 && categoria(e) !== "Outro dano");
    });
  });
  private vizinha(t: number, proxima: boolean) {
    const lista = this.acoes();
    let de = 0,
      ate = lista.length;
    while (de < ate) {
      const meio = (de + ate) >> 1;
      if (lista[meio][0] < t || (proxima && lista[meio][0] === t)) de = meio + 1;
      else ate = meio;
    }
    return lista[proxima ? de : de - 1];
  }
  readonly anterior = computed(() => this.vizinha(this.cursor(), false));
  readonly seguinte = computed(() => this.vizinha(this.cursor(), true));
  saltar(e?: Evento) {
    if (e) this.ir(e[0]);
  }
  atalho(ev: KeyboardEvent) {
    if (
      ev.defaultPrevented ||
      ev.altKey ||
      ev.metaKey ||
      ev.ctrlKey ||
      !(ev.target instanceof HTMLElement) ||
      ev.target.closest("input,textarea,select,[contenteditable], [role=slider],dialog") ||
      document.querySelector("dialog[open],[aria-modal=true]")
    )
      return;
    const tecla = ev.key.toLowerCase();
    if (tecla === " " && ev.target.closest("button,a,summary")) return;
    if (tecla === " " || tecla === "k") {
      if (!ev.repeat) this.tocar();
    } else if (tecla === "arrowleft" || tecla === "arrowright")
      this.ir(this.cursor() + (tecla === "arrowleft" ? -5000 : 5000));
    else if (tecla === "j" || tecla === "l") this.saltar(tecla === "j" ? this.anterior() : this.seguinte());
    else return;
    ev.preventDefault();
  }
  selecionarTrecho(intervalo: { inicio: number; fim: number } | null) {
    this.trecho.set(intervalo);
    this.zoom.set(1);
    this.ir(intervalo?.inicio ?? this.cursor());
  }
  adicionar(nome: HTMLInputElement) {
    if (!nome.value.trim() || this.ocupado()) return;
    this.anotar.emit(
      [...this.marcasPessoais(), { nome: nome.value.trim(), tempo: this.cursor() }].sort(
        (a, b) => a.tempo - b.tempo,
      ),
    );
    nome.value = "";
  }
  remover(indice: number) {
    this.anotar.emit(this.marcasPessoais().filter((_, i) => i !== indice));
  }
  irMarca(t: number) {
    if (t < this.limites().inicio || t > this.limites().fim) this.ajustar(false);
    this.ir(t);
  }
  readonly abas = ["Visão geral", "Linha do tempo", "Eventos"];
  readonly aba = signal(0);
  readonly foco = signal(false);
  readonly instante = signal(0);
  readonly zoom = signal(1);
  readonly tocando = signal(false);
  readonly velocidades = [0.25, 0.5, 1, 2, 4];
  readonly velocidade = signal(1);
  private ultimoTempo = 0;
  private posicaoExata = 0;
  private avancar() {
    const agora = performance.now();
    this.posicaoExata += (agora - this.ultimoTempo) * this.velocidade();
    this.ultimoTempo = agora;
    if (this.ignorar()) {
      const proxima = this.seguinte(),
        ultima = this.vizinha(this.cursor() + 1, false);
      if (proxima && proxima[0] - this.cursor() > 4000 && (!ultima || this.cursor() - ultima[0] >= 1000))
        this.posicaoExata = proxima[0];
    }
    this.mover(this.posicaoExata);
    if (this.cursor() === this.limites().fim) this.pausar();
  }
  alterarVelocidade(valor: number) {
    if (!this.velocidades.includes(valor)) return;
    if (this.tocando()) this.avancar();
    this.velocidade.set(valor);
  }
  readonly tipo = signal("");
  readonly pessoa = signal(0);
  readonly tempo = tempo;
  readonly ator = (id: number) => ator(id, this.replay().identidade);
  readonly categoria = categoria;
  readonly numero = (n: number) => n.toLocaleString("pt-BR");
  readonly alvo = signal<number | null>(null);
  readonly selecionado = computed(() => this.alvo() ?? this.replay().chefe);
  readonly automatico = computed(() => combate({ ...this.replay(), chefe: this.selecionado() }));
  selecionarAlvo(id: number) {
    this.alvo.set(id);
    this.manual.set(null);
    this.ajustar(this.foco());
    this.pessoa.set(0);
    this.tipo.set("");
  }
  detalhar(d: { id: number; tipo: string }) {
    this.pausar();
    this.pessoa.set(d.id);
    this.tipo.set(d.tipo);
    this.aba.set(2);
    const primeiro = this.filtrados()[0];
    if (primeiro) this.ir(primeiro[0]);
  }
  readonly manual = signal<{ inicio: number; fim: number } | null>(null);
  readonly luta = computed(() => this.manual() ?? this.automatico());
  recortar(inicio: boolean) {
    const r = this.luta() ?? { inicio: 0, fim: this.replay().duracao };
    const t = this.cursor();
    const trecho = inicio ? { inicio: t, fim: r.fim } : { inicio: r.inicio, fim: t };
    if (trecho.fim > trecho.inicio) {
      this.manual.set(trecho);
      this.ajustar(true);
    }
  }
  restaurar() {
    this.manual.set(null);
    this.ajustar(false);
  }
  readonly limites = computed(
    () => this.trecho() || (this.foco() && this.luta()) || { inicio: 0, fim: this.replay().duracao },
  );
  readonly cursor = computed(() =>
    Math.min(this.limites().fim, Math.max(this.instante(), this.limites().inicio)),
  );
  readonly centro = signal(0);
  readonly janela = computed(() => {
    const { inicio, fim } = this.limites(),
      largura = Math.max(1, Math.ceil((fim - inicio) / this.zoom()));
    const de = Math.max(inicio, Math.min(fim - largura, Math.round(this.centro() - largura / 2)));
    return { de, ate: de + largura, largura };
  });
  readonly intervalo = computed(() => {
    const { de, ate } = this.janela();
    return this.replay().eventos.filter((e) => e[0] >= de && e[0] <= ate);
  });
  readonly visiveis = computed(() => {
    const chefe = this.selecionado();
    // Manter mortes e ações de apoio como contexto, mesmo sem alvo identificado.
    return this.intervalo().filter(
      ([, k, a, z]) => !chefe || a === -chefe || z === -chefe || (k !== 0 && a > 0 && z >= 0),
    );
  });
  readonly suporte = computed(() => contagens(this.visiveis()));
  readonly curva = signal(0);
  readonly jogador = signal<number | null>(null);
  readonly filtroGrafico = computed(() => (this.aba() === 0 ? this.jogador() : null));
  readonly eventosGrafico = computed(() => {
    const id = this.filtroGrafico();
    return id === null
      ? this.visiveis()
      : this.visiveis().filter((e) => (categoria(e) === "Dano recebido" ? e[3] : e[2]) === id);
  });
  readonly fase = computed(() => {
    const luta = this.luta();
    if (!luta) return "Replay";
    if (this.cursor() < luta.inicio) return "Preparação";
    return this.cursor() <= luta.fim ? "Combate" : "Após o combate";
  });
  readonly segundosRecentes = 3;
  readonly nomeAcao = (e: Evento) => (e[4] === 0 ? "Ataque básico" : habilidade(e[4]));
  readonly recentes = computed(() =>
    acoesRecentes(this.visiveis(), this.cursor(), this.filtroGrafico(), this.segundosRecentes * 1000),
  );
  readonly segundo = computed(() => this.grafico().ponto(this.grafico().indice(this.cursor())));
  readonly grafico = computed(() =>
    serie(this.eventosGrafico(), this.janela().de, this.janela().ate, this.curva()),
  );
  readonly escala = computed(() =>
    Array.from({ length: 5 }, (_, i) =>
      tempo(this.janela().de + Math.floor((i * this.janela().largura) / 4)),
    ),
  );
  selecionar(evento: PointerEvent) {
    const rect = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.ir(this.janela().de + (this.janela().largura * (evento.clientX - rect.left)) / rect.width);
  }

  readonly mortes = computed(() => this.visiveis().filter((e) => categoria(e) === "Morte"));
  readonly marcas = computed(() =>
    this.visiveis().filter(
      (e) => e[1] === 2 && (e[2] > 0 || e[2] === -(this.selecionado() || this.replay().chefe)),
    ),
  );
  readonly perto = computed(() => this.mortes().filter((e) => Math.abs(e[0] - this.cursor()) <= 1000));
  readonly inicioLuta = computed(() => this.posicao(this.luta()?.inicio ?? 0));
  readonly personagens = computed(() => Array.from({ length: this.replay().personagens }, (_, i) => i + 1));
  readonly trilhas = computed(() => {
    const linhas = this.personagens().map((id) => ({ id, acoes: ["", "", ""], mortes: [] as number[] }));
    for (const e of this.visiveis()) {
      const cat = categoria(e),
        i = cat === "Dano causado" ? 0 : cat === "Dano recebido" ? 1 : cat === "Suporte" ? 2 : -1;
      const trilha = linhas[(i === 1 ? e[3] : e[2]) - 1];
      if (!trilha) continue;
      const x = this.posicao(e[0]);
      if (cat === "Morte") trilha.mortes.push(x);
      if (i >= 0) trilha.acoes[i] += "M" + (x * 10).toFixed(1) + " " + (i * 10 + 1) + "v9";
    }
    return linhas;
  });
  readonly tipos = computed(() => [...new Set(this.replay().eventos.map(categoria))]);
  readonly filtrados = computed(() => {
    const p = this.pessoa(),
      tipo = this.tipo();
    return this.visiveis().filter(
      (e) => (!tipo || categoria(e) === tipo) && (!p || e[2] === p || e[3] === p),
    );
  });
  readonly indice = computed(() => {
    const a = this.filtrados(),
      t = this.cursor();
    let i = 0,
      j = a.length;
    while (i < j) {
      const m = (i + j) >> 1;
      if (a[m][0] < t) i = m + 1;
      else j = m;
    }
    return Math.min(i, a.length - 1);
  });
  private readonly deslocamento = signal<{ lista: Evento[]; inicio: number } | null>(null);
  readonly primeiro = computed(() => {
    const d = this.deslocamento();
    return d && d.lista === this.filtrados()
      ? d.inicio
      : Math.max(0, Math.min(this.indice() - 4, this.filtrados().length - 10));
  });
  readonly proximos = computed(() => this.filtrados().slice(this.primeiro(), this.primeiro() + 10));
  readonly tempoAtual = computed(() => this.posicao(this.cursor()));
  private timer?: number;
  constructor() {
    inject(DestroyRef).onDestroy(() => this.pausar());
  }
  descricao(e: Evento) {
    if (e[1] === 2) return this.ator(e[2]) + " caiu";
    return (
      this.ator(e[2]) +
      (e[3] ? " → " + this.ator(e[3]) : "") +
      " · " +
      habilidade(e[4]) +
      (e[1] === 0 ? " · " + this.numero(e[5]) : "")
    );
  }
  posicao(t: number) {
    const j = this.janela();
    return Math.max(0, Math.min(100, (100 * (t - j.de)) / j.largura));
  }
  ajustar(foco: boolean) {
    const t = this.cursor();
    this.trecho.set(null);
    this.foco.set(foco);
    this.zoom.set(1);
    this.ir(t);
  }
  ampliar(z: number) {
    this.centro.set(this.cursor());
    this.zoom.set(z);
  }
  ir(t: number) {
    this.pausar();
    this.mover(t);
  }
  mover(t: number) {
    const { inicio, fim } = this.limites();
    t = Math.max(inicio, Math.min(fim, Math.round(t)));
    this.deslocamento.set(null);
    this.instante.set(t);
    if (t < this.janela().de || t > this.janela().ate) this.centro.set(t);
  }
  pausar() {
    window.clearInterval(this.timer);
    this.tocando.set(false);
  }
  tocar() {
    if (this.tocando()) {
      this.avancar();
      this.pausar();
      return;
    }
    if (this.cursor() === this.limites().fim) this.mover(this.limites().inicio);
    this.tocando.set(true);
    this.ultimoTempo = performance.now();
    this.posicaoExata = this.cursor();
    this.timer = window.setInterval(() => this.avancar(), 80);
  }
  mostrar(t: number, aba = 2) {
    this.ir(t);
    this.pessoa.set(0);
    this.tipo.set("");
    this.aba.set(aba);
  }
  pagina(delta: number) {
    const a = this.filtrados();
    const inicio = Math.max(0, Math.min(a.length - 1, this.primeiro() + delta));
    this.ir(a[inicio][0]);
    this.deslocamento.set({ lista: a, inicio });
  }
}
