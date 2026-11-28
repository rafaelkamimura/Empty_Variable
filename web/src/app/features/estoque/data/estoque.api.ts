import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";
import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import type {
  LoteEstoque,
  MovimentoEstoque,
  OrigemEstoque,
  ResumoItemEstoque,
  TipoMovimento,
} from "./estoque.modelos";

/** Chamadas HTTP do estoque e do catálogo de itens (diretrizes §4.5): devolvem o que o servidor enviou. */
@Injectable({ providedIn: "root" })
export class EstoqueApi {
  private readonly http = inject(HttpClient);

  resumo(): Promise<ResumoItemEstoque[]> {
    return firstValueFrom(this.http.get<ResumoItemEstoque[]>("/api/estoque"));
  }
  lotes(): Promise<LoteEstoque[]> {
    return firstValueFrom(this.http.get<LoteEstoque[]>("/api/estoque/lotes"));
  }
  origens(): Promise<OrigemEstoque[]> {
    return firstValueFrom(this.http.get<OrigemEstoque[]>("/api/estoque/origens"));
  }
  movimentos(filtro: { itemId: string; tipo: TipoMovimento | "" }): Promise<MovimentoEstoque[]> {
    const params = Object.fromEntries(Object.entries(filtro).filter(([, v]) => v !== ""));
    return firstValueFrom(this.http.get<MovimentoEstoque[]>("/api/estoque/movimentos", { params }));
  }
  entrada(corpo: {
    origem: string;
    itemId: string;
    quantidade: number | null;
    precoPontos: number | null;
    motivo?: string;
  }): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/estoque/entradas", corpo));
  }
  ajuste(corpo: { loteId: string; quantidade: number; motivo: string }): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/estoque/ajustes", corpo));
  }

  // Catálogo de itens
  itens(): Promise<ItemCatalogo[]> {
    return firstValueFrom(this.http.get<ItemCatalogo[]>("/api/itens"));
  }
  criarItem(corpo: { nome: string; tipo: string; idJogo?: number }): Promise<ItemCatalogo> {
    return firstValueFrom(this.http.post<ItemCatalogo>("/api/itens", corpo));
  }
  alterarItem(id: string, dados: Partial<ItemCatalogo>): Promise<ItemCatalogo> {
    return firstValueFrom(this.http.patch<ItemCatalogo>(`/api/itens/${id}`, dados));
  }
  /** D21: cada mudança cria uma versão de preço; null tira o item da loja. */
  definirPreco(itemId: string, precoPontos: number | null): Promise<unknown> {
    return firstValueFrom(this.http.post("/api/loja/precos", { itemId, precoPontos }));
  }
}
