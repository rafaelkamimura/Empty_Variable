import type { ItemCatalogo } from "../../../shared/dominio/cadastros";
import { itemCatalogo } from "./item.fixture";
import {
  codigoTriplo,
  corpoNovoItem,
  idParaPrevia,
  itemAConferir,
  mudancasItem,
  mudancasLoja,
  pendenciasItem,
  pendenciasLoja,
  rascunhoDaLoja,
  rascunhoDoItem,
  textoLimite,
  valorTriplo,
} from "./itens.modelos";

describe("itens.modelos (D20–D26)", () => {
  it("três estados: desconhecido, sim e não", () => {
    for (const v of [null, true, false]) expect(valorTriplo(codigoTriplo(v))).toBe(v);
    expect(textoLimite(itemCatalogo())).toBe("Sem limite");
    expect(textoLimite(itemCatalogo({ limitePorMembro: 2, limitePeriodoDias: 7 }))).toBe("2 a cada 7 dias");
  });

  it("o item pede nome de 2 a 80 caracteres e ID inteiro; só o que mudou vai no PATCH", () => {
    expect(pendenciasItem({ nome: " a ", tipo: "MATERIAL", idJogo: 0 }).map((p) => p.campo)).toEqual([
      "item.nome",
      "item.idJogo",
    ]);
    expect(corpoNovoItem({ nome: " Oridecon ", tipo: "MATERIAL", idJogo: null })).toEqual({
      nome: "Oridecon",
      tipo: "MATERIAL",
    });
    const i = itemCatalogo();
    expect(mudancasItem(i, rascunhoDoItem(i))).toEqual({});
    expect(mudancasItem(i, { ...rascunhoDoItem(i), idJogo: null })).toEqual({ idJogo: null });
    expect(idParaPrevia(501)).toBe(501);
    expect(idParaPrevia(1.5)).toBeNull();
  });

  it("a loja aceita preço vazio (fora da loja) e limite com os dois campos ou nenhum", () => {
    const i = itemCatalogo();
    const r = rascunhoDaLoja(i);
    expect(pendenciasLoja({ ...r, precoPontos: null })).toEqual([]);
    expect(pendenciasLoja({ ...r, limitePorMembro: 2 }).map((p) => p.campo)).toEqual([
      "loja.limitePeriodoDias",
    ]);
    expect(pendenciasLoja({ ...r, reservaMinima: null }).map((p) => p.campo)).toEqual(["loja.reservaMinima"]);
    expect(mudancasLoja(i, r)).toEqual({ item: {} });
    expect(mudancasLoja(i, { ...r, precoPontos: null, limitePorMembro: 2, limitePeriodoDias: 7 })).toEqual({
      preco: null,
      item: { limitePorMembro: 2, limitePeriodoDias: 7 },
    });
  });
  it("item a conferir: ativo com negociabilidade ou vínculo desconhecido", () => {
    const i = (p: Partial<ItemCatalogo>) =>
      ({ ativo: true, negociavel: true, vinculadoConta: false, ...p }) as ItemCatalogo;
    expect(itemAConferir(i({}))).toBe(false);
    expect(itemAConferir(i({ negociavel: null }))).toBe(true);
    expect(itemAConferir(i({ vinculadoConta: null }))).toBe(true);
    expect(itemAConferir(i({ negociavel: null, ativo: false }))).toBe(false);
  });
});
