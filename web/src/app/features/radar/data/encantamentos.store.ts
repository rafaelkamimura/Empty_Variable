import { computed, inject, Injectable, signal } from "@angular/core";
import type { Sistema, Variante } from "@betel/radar";
import { type Carregavel, pronto } from "../../../shared/utils/carregavel";
import { type Extras, SEM_EXTRAS } from "./conta";
import { CHAVE_DAS_ESCOLHAS, type Escolhas, lerEscolhas } from "./escolhas";
import { alternarManual, type Contagem } from "./fabricacao";
import { type AcaoDaMesa, agir, type Mesa, MESA_VAZIA } from "./mesa";
import { type MetaDoRadar, metaValida } from "./meta";
import { montarOficina, type Oficina } from "./oficina";
import { RadarApi } from "./radar.api";
import { RadarStore } from "./radar.store";
import { recurso } from "./recurso";

/** As metas e a bancada valem por variante: cada elemento ou slot de peça tem os encantos dele. */
const chaveDe = (sistema: Sistema, variante: Variante): string => `${sistema.id}/${variante.id}`;

/**
 * O estado dos encantamentos (diretrizes §4.5). As escolhas ficam no navegador; o que está sendo
 * encantado vale só para a visita.
 */
@Injectable({ providedIn: "root" })
export class EncantamentosStore {
  private readonly api = inject(RadarApi);
  private readonly radar = inject(RadarStore);

  private readonly simulador = recurso(() => this.api.simulador());
  private readonly escolhas = signal<Escolhas>(lerEscolhas(this.ler()));
  private readonly mesas = signal<Readonly<Record<string, Mesa>>>({});

  /** Os sistemas e as receitas, já com a época de cada um: depende também do índice. */
  readonly oficina = computed((): Carregavel<Oficina> => {
    const r = this.radar.radar();
    const s = this.simulador.valor();
    if (r.estado !== "pronto") return r;
    return s.estado === "pronto" ? pronto(montarOficina(s.dados, r.dados.roadmap)) : s;
  });
  readonly sistemaSalvo = computed(() => this.escolhas().sistema);
  readonly pecasSalvas = computed(() => this.escolhas().pecas);
  readonly contagem = computed(() => this.escolhas().contagem);

  /** Ao tentar de novo, só pede o que faltou. */
  async carregar(): Promise<void> {
    await Promise.all([this.radar.carregar(), this.simulador.carregar()]);
  }

  lembrar(sistema: string, peca: number): void {
    const e = this.escolhas();
    if (e.sistema === sistema && e.pecas[sistema] === peca) return;
    this.guardar({ ...e, sistema, pecas: { ...e.pecas, [sistema]: peca } });
  }

  contarFabricando(fabricando: boolean): void {
    const e = this.escolhas();
    this.guardar({ ...e, contagem: { ...e.contagem, fabricando } });
  }

  /** Põe ou tira da conta uma receita opcional. */
  alternarReceita(item: number, oficina: Oficina): void {
    const e = this.escolhas();
    const contagem: Contagem = {
      ...e.contagem,
      manuais: alternarManual(e.contagem.manuais, item, oficina.receitaDe),
    };
    this.guardar({ ...e, contagem });
  }

  meta(sistema: Sistema, variante: Variante): MetaDoRadar[] {
    return metaValida(variante, this.escolhas().metas[chaveDe(sistema, variante)]);
  }

  mudarMeta(sistema: Sistema, variante: Variante, meta: readonly MetaDoRadar[]): void {
    const e = this.escolhas();
    this.guardar({ ...e, metas: { ...e.metas, [chaveDe(sistema, variante)]: meta } });
  }

  extras(sistema: Sistema, variante: Variante): Extras {
    return this.escolhas().extras[chaveDe(sistema, variante)] ?? SEM_EXTRAS;
  }

  mudarExtras(sistema: Sistema, variante: Variante, extras: Extras): void {
    const e = this.escolhas();
    this.guardar({ ...e, extras: { ...e.extras, [chaveDe(sistema, variante)]: extras } });
  }

  mesa(sistema: Sistema, variante: Variante): Mesa {
    return this.mesas()[chaveDe(sistema, variante)] ?? MESA_VAZIA;
  }

  agir(sistema: Sistema, variante: Variante, acao: AcaoDaMesa): void {
    const nova = agir(this.mesa(sistema, variante), variante, this.meta(sistema, variante), acao);
    this.mesas.update((m) => ({ ...m, [chaveDe(sistema, variante)]: nova }));
  }

  private guardar(escolhas: Escolhas): void {
    this.escolhas.set(escolhas);
    try {
      localStorage.setItem(CHAVE_DAS_ESCOLHAS, JSON.stringify(escolhas));
    } catch {
      // Sem espaço ou bloqueado: as escolhas valem só até fechar a página.
    }
  }

  private ler(): string | null {
    try {
      return localStorage.getItem(CHAVE_DAS_ESCOLHAS);
    } catch {
      return null;
    }
  }
}
