import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { type Replay, type Evento, ator, tempo, habilidade, categoria, type serie } from "../data/analise";

@Component({
  selector: "app-inspecao",
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./inspecao.component.html",
  styleUrl: "./inspecao.component.scss",
  host: { "(document:keydown.escape)": "cancelar()", "(pointerleave)": "sair($event)" },
})
export class InspecaoComponent {
  readonly dados = input.required<ReturnType<typeof serie>>();
  readonly identidade = input<Replay["identidade"]>();
  readonly cursor = input.required<number>();
  readonly navegar = output<number>();
  readonly recorte = output<{ inicio: number; fim: number }>();
  readonly origem = signal<{ x: number; tempo: number } | null>(null);
  readonly faixa = computed(() => {
    const o = this.origem(),
      fim = this.instante();
    if (!o || fim === null || fim === o.tempo) return null;
    const d = this.dados(),
      inicio = Math.min(o.tempo, fim),
      largura = d.fim - d.inicio;
    return {
      esquerda: (100 * (inicio - d.inicio)) / largura,
      largura: (100 * Math.abs(fim - o.tempo)) / largura,
    };
  });
  cancelar() {
    this.origem.set(null);
    this.ocultar();
  }
  soltar(ev: PointerEvent) {
    const o = this.origem();
    if (!o) return;
    this.mostrar(ev);
    const t = this.instante() ?? o.tempo;
    this.origem.set(null);
    if (Math.abs(o.x - ev.clientX) >= 6 && o.tempo !== t) {
      this.ocultar();
      this.recorte.emit({ inicio: Math.min(t, o.tempo), fim: Math.max(t, o.tempo) });
    } else this.navegar.emit(o.tempo);
  }
  readonly tempo = tempo;
  readonly numero = (valor: number) => valor.toLocaleString("pt-BR");
  readonly instante = signal<number | null>(null);
  readonly abaixo = signal(false);
  readonly indice = computed(() => this.dados().indice(this.instante() ?? this.cursor()));
  readonly ponto = computed(() => this.dados().ponto(this.indice()));
  readonly grupos = computed(() => {
    const p = this.ponto();
    return [
      { titulo: "Dano causado", valor: p.causado, mostrar: this.dados().curva !== 2 },
      { titulo: "Dano recebido", valor: p.recebido, mostrar: this.dados().curva !== 1 },
    ]
      .filter((g) => g.mostrar)
      .map((g) => ({ ...g, golpes: p.eventos.filter((e) => categoria(e) === g.titulo) }));
  });
  readonly resumo = computed(
    () =>
      tempo(this.ponto().de, true) +
      " · " +
      this.grupos()
        .map((g) => g.titulo + " " + this.numero(g.valor))
        .join(" · "),
  );
  nomes(e: Evento) {
    return ator(e[2], this.identidade()) + " → " + ator(e[3], this.identidade());
  }
  habilidade(e: Evento) {
    return e[4] === 0 ? "Ataque básico" : habilidade(e[4]);
  }
  mostrar(ev: PointerEvent, selecionar = false) {
    if (
      !ev.isPrimary ||
      (!selecionar && ev.pointerType === "touch" && !this.origem()) ||
      (selecionar && ev.button !== 0)
    )
      return;
    const rect = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    const { inicio, fim } = this.dados();
    const t =
      inicio + Math.floor((fim - inicio) * Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)));
    this.abaixo.set(ev.pointerType === "touch" || rect.top < Math.min(360, innerHeight * 0.42) + 80);
    this.instante.set(t);
    if (selecionar) {
      (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
      this.origem.set({ x: ev.clientX, tempo: t });
    }
  }
  sair(ev: PointerEvent) {
    if (ev.pointerType !== "touch") this.ocultar();
  }
  ocultar() {
    this.instante.set(null);
  }
  focar(ev: FocusEvent) {
    const el = ev.currentTarget as HTMLElement;
    if (el.matches(":focus-visible")) {
      this.abaixo.set(el.getBoundingClientRect().top < Math.min(360, innerHeight * 0.42) + 80);
      this.instante.set(this.cursor());
    }
  }
  tecla(ev: KeyboardEvent) {
    const d = this.dados();
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      this.navegar.emit(this.ponto().de);
      return;
    }
    const i = this.indice();
    const destinos: Record<string, number> = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i + 1,
      ArrowDown: i - 1,
      Home: 0,
      End: d.n - 1,
      PageDown: i - 10,
      PageUp: i + 10,
    };
    const proximo = destinos[ev.key];
    if (typeof proximo !== "number") return;
    ev.preventDefault();
    this.instante.set(d.inicio + 1000 * Math.max(0, Math.min(d.n - 1, proximo)));
  }
}
