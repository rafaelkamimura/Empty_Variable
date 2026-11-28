import {
  corpoAjuste,
  corpoEntrada,
  descreverLote,
  DROP_SOLTO,
  itensDaOrigem,
  type LoteEstoque,
  type MovimentoEstoque,
  novaEntrada,
  novoAjuste,
  origemMovimento,
  pendenciasAjuste,
  pendenciasEntrada,
  pendenciasPreco,
  tipoDoFiltro,
} from "./estoque.modelos";
import { itemCatalogo } from "./item.fixture";

const lote = (parcial: Partial<LoteEstoque> = {}): LoteEstoque => ({
  id: "l1",
  ordem: 1,
  origem: "MANUAL",
  ativo: true,
  criadoEm: "2026-11-10T00:00:00.000Z",
  item: { id: "i1", nome: "Alma de Betelgeuse" },
  dono: null,
  quantidade: 3,
  ...parcial,
});

describe("estoque.modelos (M7)", () => {
  it("descreve lotes e a origem dos movimentos", () => {
    expect(descreverLote({ ordem: 3, origem: "DROP_RUN", dono: null })).toBe("#3 · Drop de run");
    expect(descreverLote({ ordem: 4, origem: "OFERTA", dono: { apelido: "Ana" } })).toBe(
      "#4 · Consignado (Ana)",
    );
    const base = { compraId: null, motivo: null, dropRun: null } as unknown as MovimentoEstoque;
    expect(
      origemMovimento({ ...base, dropRun: { run: { id: "r", data: "2026-11-10T00:00:00.000Z" } } }),
    ).toBe("Run de 10/11/2026");
    expect(origemMovimento({ ...base, motivo: "Doação" })).toBe("Doação");
  });

  it("drop solto oferece só os elegíveis (D20); a instância, os itens dela; nenhum com lote ativo", () => {
    const itens = [
      itemCatalogo(),
      itemCatalogo({ id: "i2", nome: "Pó", negociavel: null, motivoInelegivel: "Não verificado." }),
      itemCatalogo({ id: "i3", nome: "Estocado" }),
      itemCatalogo({ id: "i4", nome: "Inativo", ativo: false }),
    ];
    const lotes = [lote({ item: { id: "i3", nome: "Estocado" } }), lote({ id: "l2", ativo: false })];
    const origens = [{ id: "torre", nome: "Torre", itensIds: ["i2", "i3", "i4"] }];
    expect(itensDaOrigem(DROP_SOLTO, itens, lotes, origens).map((i) => i.id)).toEqual(["i1", "i4"]);
    expect(itensDaOrigem("torre", itens, lotes, origens).map((i) => i.id)).toEqual(["i2"]);
    expect(itensDaOrigem("", itens, lotes, origens)).toEqual([]);
  });

  it("a entrada pede instância e item liberado antes de quantidade e preço", () => {
    const campos = (...a: Parameters<typeof pendenciasEntrada>) =>
      pendenciasEntrada(...a).map((p) => p.campo);
    expect(campos(novaEntrada(), undefined)).toEqual(["entrada.origem", "entrada.itemId"]);
    const bloqueado = itemCatalogo({ motivoInelegivel: "Não verificado.", negociavel: null });
    const comItem = { ...novaEntrada(), origem: "torre", itemId: "i1" };
    expect(pendenciasEntrada(comItem, bloqueado)[0]?.mensagem).toContain("Confirme");
    expect(
      pendenciasEntrada(comItem, itemCatalogo({ negociavel: false, motivoInelegivel: "x" }))[0]?.mensagem,
    ).toContain("não pode ir para a loja");
    expect(campos({ ...comItem, quantidade: 0 }, itemCatalogo())).toEqual([
      "entrada.quantidade",
      "entrada.precoPontos",
    ]);
    expect(campos({ ...comItem, precoPontos: 50 }, itemCatalogo())).toEqual([]);
  });

  it("a observação vazia não vai no corpo da entrada", () => {
    const r = { origem: DROP_SOLTO, itemId: "i1", quantidade: 4, precoPontos: 50, motivo: "  " };
    expect(corpoEntrada(r)).toEqual({ origem: DROP_SOLTO, itemId: "i1", quantidade: 4, precoPontos: 50 });
    expect(corpoEntrada({ ...r, motivo: " Doação " })).toEqual(
      jasmine.objectContaining({ motivo: "Doação" }),
    );
  });

  it("o ajuste não deixa o lote negativo e pede motivo; retirar vai com sinal", () => {
    const r = { ...novoAjuste(), loteId: "l1", operacao: "retirar" as const, quantidade: 5, motivo: "ok" };
    const pend = pendenciasAjuste(r, lote());
    expect(pend.map((p) => p.mensagem)).toEqual([
      "O lote tem 3 un. disponíveis para retirada.",
      "Informe o motivo, com ao menos 3 caracteres.",
    ]);
    expect(pendenciasAjuste({ ...r, quantidade: 3, motivo: " Conferência " }, lote())).toEqual([]);
    expect(corpoAjuste({ ...r, quantidade: 2, motivo: " Conferência " })).toEqual({
      loteId: "l1",
      quantidade: -2,
      motivo: "Conferência",
    });
    expect(pendenciasAjuste(novoAjuste(), undefined)[0]?.campo).toBe("ajuste.loteId");
  });

  it("preço de venda é inteiro positivo; filtro de tipo desconhecido vira todos", () => {
    expect(pendenciasPreco(null).length).toBe(1);
    expect(pendenciasPreco(1.5).length).toBe(1);
    expect(pendenciasPreco(50)).toEqual([]);
    expect(tipoDoFiltro("AJUSTE")).toBe("AJUSTE");
    expect(tipoDoFiltro("NEBULA")).toBe("");
  });
});
