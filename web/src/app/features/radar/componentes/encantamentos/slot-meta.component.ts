import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { Slot } from "@betel/radar";
import { IconeComponent } from "../../../../shared/dominio/icone.component";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import { ChipsFiltroComponent } from "../../../../shared/ui/chips-filtro/chips-filtro.component";
import type { Encruzilhada } from "../../data/conta";
import {
  aceitaQualquer,
  exigirEntrada,
  type MetaDoRadar,
  nivelMaximoDoSorteio,
  QUALQUER,
} from "../../data/meta";
import { daParaSubir, linhasParaMarcar, type MudancaDaMeta, nivelFinal } from "../../data/meta-edicao";
import { nivelDe, nivelNoSeletor, type Oficina } from "../../data/oficina";
import { agruparLinhas } from "../../data/opcoes";
import { IconeItemComponent } from "./icone-item.component";

/** A partir de quantas opções vale ter filtro. */
const OPCOES_COM_FILTRO = 15;

/** O que a pessoa quer num slot: os encantos que servem, o nível e o caminho das subidas. */
@Component({
  selector: "app-slot-meta",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    ChipsFiltroComponent,
    IconeComponent,
    IconeItemComponent,
  ],
  host: {
    role: "group",
    "[attr.aria-label]": "'Slot ' + slot().n",
    "[class.fora]": "meta().fora",
  },
  templateUrl: "./slot-meta.component.html",
  styleUrl: "./slot-meta.component.scss",
})
export class SlotMetaComponent {
  readonly oficina = input.required<Oficina>();
  readonly slot = input.required<Slot>();
  readonly meta = input.required<MetaDoRadar>();
  /** Os níveis em que dá para escolher o caminho da subida. */
  readonly encruzilhadas = input.required<readonly Encruzilhada[]>();
  readonly mudanca = output<MudancaDaMeta>();

  private readonly filtro = signal("");

  protected readonly qualquer = QUALQUER;
  protected readonly minimoParaFiltrar = OPCOES_COM_FILTRO;
  private readonly entrada = computed(() => exigirEntrada(this.slot(), this.meta().via));
  protected readonly sorteio = computed(() => this.entrada().tipo === "sorteio");
  protected readonly entradas = computed(() =>
    this.slot().entrar.map((e, i) => ({ valor: String(i), rotulo: e.r })),
  );
  protected readonly linhas = computed(() => linhasParaMarcar(this.slot(), this.entrada()));
  protected readonly aceitaTudo = computed(() => aceitaQualquer(this.meta()));
  private readonly nivel = computed(() => nivelFinal(this.slot(), this.meta()));
  protected readonly grupos = computed(() => {
    const { linhas } = this.meta();
    return agruparLinhas(this.linhas(), this.filtro(), linhas).map((g) => ({
      nome: g.nome,
      opcoes: g.linhas.map((l) => {
        const [item, efeito] = nivelDe(l, Math.min(this.nivel(), l.niveis.length));
        return { id: l.id, nome: l.nome, item, efeito, marcada: linhas.includes(l.id) };
      }),
    }));
  });

  /** A primeira marcada dá nome aos níveis dos seletores. */
  private readonly referencia = computed(
    () => this.linhas().find((l) => this.meta().linhas.includes(l.id)) ?? this.linhas()[0],
  );
  protected readonly sobe = computed(() => daParaSubir(this.slot(), this.meta()));
  protected readonly minimos = computed(() => {
    const linha = this.referencia();
    if (!this.sorteio() || !linha) return [];
    const maior = Math.min(nivelMaximoDoSorteio(this.entrada(), this.meta().linhas), linha.niveis.length);
    if (maior < 2) return [];
    return Array.from({ length: maior }, (_, i) => ({
      nivel: i + 1,
      rotulo: i === 0 ? "Qualquer nível" : nivelNoSeletor(linha, i + 1) + (i + 1 < maior ? " ou mais" : ""),
      escolhido: i + 1 === Math.min(this.meta().min, maior),
    }));
  });
  protected readonly alvos = computed(() => {
    const linha = this.referencia();
    if (!this.sobe() || !linha || linha.niveis.length < 2) return [];
    const primeiro = this.sorteio() ? this.meta().min : 1;
    return linha.niveis
      .map((_, i) => i + 1)
      .filter((n) => n >= primeiro)
      .map((n) => ({ nivel: n, rotulo: nivelNoSeletor(linha, n), escolhido: n === this.nivel() }));
  });
  protected readonly caminhos = computed(() =>
    this.encruzilhadas().map((e) => ({
      ...e,
      opcoes: e.opcoes.map((rotulo, i) => ({ valor: String(i), rotulo })),
      escolhida: String(e.escolhida),
    })),
  );
  protected readonly fixou = computed(() => Object.keys(this.meta().rota).length > 0);

  protected filtrar(evento: Event): void {
    this.filtro.set((evento.target as HTMLInputElement).value);
  }

  protected incluir(evento: Event): void {
    const incluir = (evento.target as HTMLInputElement).checked;
    this.mudanca.emit({ tipo: "incluir", slot: this.slot().n, incluir });
  }

  protected numeroDe(evento: Event): number {
    return Number((evento.target as HTMLSelectElement).value);
  }
}
