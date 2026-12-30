import { computed, Injectable, signal } from "@angular/core";
import {
  type AcaoDosCrafts,
  agirNosCrafts,
  CHAVE_DOS_CRAFTS,
  type EstadoDosCrafts,
  lerCrafts,
  mandarParaCrafts,
} from "./crafts";
import type { Contagem } from "./fabricacao";
import type { PedidoDeGrau } from "./grau";
import { guardarNoNavegador, lerDoNavegador } from "./guardado";
import type { NovoPedido, Recursos } from "./lista";
import type { Oficina } from "./oficina";

/** O estado dos crafts e do grau (diretrizes §4.5), guardado no navegador. */
@Injectable({ providedIn: "root" })
export class CraftsStore {
  private readonly estado = signal<EstadoDosCrafts>(lerCrafts(lerDoNavegador(CHAVE_DOS_CRAFTS)));

  readonly lista = computed(() => this.estado().lista);
  readonly precos = computed(() => this.estado().precos);
  readonly grau = computed(() => this.estado().grau);
  readonly recursos = computed((): Recursos => this.estado());

  mandar(novo: NovoPedido, contagem: Contagem, oficina: Oficina): void {
    this.guardar(mandarParaCrafts(this.estado(), novo, contagem, oficina.receitaDe));
  }

  agir(acao: AcaoDosCrafts, oficina: Oficina): void {
    this.guardar(agirNosCrafts(this.estado(), acao, oficina.receitaDe));
  }

  mudarGrau(grau: PedidoDeGrau): void {
    this.guardar({ ...this.estado(), grau });
  }

  private guardar(estado: EstadoDosCrafts): void {
    this.estado.set(estado);
    guardarNoNavegador(CHAVE_DOS_CRAFTS, estado);
  }
}
