import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { FiltroCompras, FiltroOfertas } from "./admin-loja.modelos";
import type {
  Compra,
  ItemCatalogoLoja,
  ItemOfertavel,
  Oferta,
  VersaoConfigLoja,
  Vitrine,
} from "./loja.modelos";

/** Chamadas HTTP da loja (diretrizes §4.5): devolvem o que o servidor enviou, tipado. */
@Injectable({ providedIn: "root" })
export class LojaApi {
  private readonly http = inject(HttpClient);

  /** Catálogo público: itens em estoque e preço. */
  catalogo(): Promise<ItemCatalogoLoja[]> {
    return firstValueFrom(this.http.get<ItemCatalogoLoja[]>("/api/loja/catalogo"));
  }

  /** Vitrine do membro vinculado: saldo, disponibilidade e limites por item. */
  vitrine(): Promise<Vitrine> {
    return firstValueFrom(this.http.get<Vitrine>("/api/loja"));
  }

  comprar(pedido: { itemId: string; quantidade: number; precoEsperado: number }): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/loja/compras", pedido));
  }

  minhasCompras(): Promise<Compra[]> {
    return firstValueFrom(this.http.get<Compra[]>("/api/loja/compras"));
  }

  cancelarCompra(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/loja/compras/${id}/cancelar`, {}));
  }

  minhasOfertas(): Promise<Oferta[]> {
    return firstValueFrom(this.http.get<Oferta[]>("/api/loja/ofertas"));
  }

  itensOfertaveis(): Promise<ItemOfertavel[]> {
    return firstValueFrom(this.http.get<ItemOfertavel[]>("/api/loja/ofertas/itens"));
  }

  ofertar(pedido: { itemId: string; quantidade: number }): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/loja/ofertas", pedido));
  }

  retirarOferta(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/loja/ofertas/${id}/retirar`, {}));
  }

  // ---- filas do admin (US-12, T-36) e taxa (D22) ----

  /** Todas as compras na situação, pendentes das mais antigas para as mais novas. */
  fila(status: FiltroCompras): Promise<Compra[]> {
    const params: Record<string, string> = status === "" ? {} : { status };
    return firstValueFrom(this.http.get<Compra[]>("/api/compras", { params }));
  }
  entregar(compraId: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/compras/${compraId}/entregar`, {}));
  }
  cancelarComMotivo(compraId: string, motivo: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/compras/${compraId}/cancelar`, { motivo }));
  }
  ofertas(status: FiltroOfertas): Promise<Oferta[]> {
    const params: Record<string, string> = status === "" ? {} : { status };
    return firstValueFrom(this.http.get<Oferta[]>("/api/ofertas", { params }));
  }
  aprovarOferta(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/ofertas/${id}/aprovar`, {}));
  }
  rejeitarOferta(id: string, motivo: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/ofertas/${id}/rejeitar`, { motivo }));
  }
  concluirRetirada(id: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/ofertas/${id}/concluir-retirada`, {}));
  }
  /** Versões da taxa da loja; a primeira é a vigente. */
  taxas(): Promise<VersaoConfigLoja[]> {
    return firstValueFrom(this.http.get<VersaoConfigLoja[]>("/api/config-loja"));
  }
  criarTaxa(taxaConsignacaoBp: number): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/config-loja", { taxaConsignacaoBp }));
  }
}
