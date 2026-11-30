import {
  diasDesde,
  entregaAtrasada,
  filtroDe,
  FILTROS_COMPRAS,
  pendenciasMotivo,
  pendenciasTaxa,
  taxaParaBp,
  textoTaxa,
} from "./admin-loja.modelos";

describe("admin da loja: regras puras", () => {
  const agora = new Date("2026-11-30T12:00:00.000Z").getTime();

  it("filtro desconhecido vira o primeiro chip", () => {
    expect(filtroDe(FILTROS_COMPRAS, "ENTREGUE")).toBe("ENTREGUE");
    expect(filtroDe(FILTROS_COMPRAS, "")).toBe("");
    expect(filtroDe(FILTROS_COMPRAS, "x")).toBe("PENDENTE_ENTREGA");
  });

  it("entrega pendente há 2 dias ou mais está atrasada", () => {
    expect(diasDesde("2026-11-28T11:00:00.000Z", agora)).toBe(2);
    expect(entregaAtrasada("PENDENTE_ENTREGA", "2026-11-28T11:00:00.000Z", agora)).toBeTrue();
    expect(entregaAtrasada("PENDENTE_ENTREGA", "2026-11-29T13:00:00.000Z", agora)).toBeFalse();
    expect(entregaAtrasada("ENTREGUE", "2026-11-01T00:00:00.000Z", agora)).toBeFalse();
  });

  it("motivo precisa de ao menos 3 caracteres", () => {
    expect(pendenciasMotivo("  ok ").length).toBe(1);
    expect(pendenciasMotivo("não recebido")).toEqual([]);
  });

  it("taxa da loja em % vira pontos-base (0 a 100, até 2 casas)", () => {
    expect(taxaParaBp(null)).toBeNull();
    expect(taxaParaBp(5)).toBe(500);
    expect(taxaParaBp(12.5)).toBe(1250);
    expect(taxaParaBp(100.01)).toBeNull();
  });

  it("taxa nova precisa ser válida e diferente da vigente", () => {
    expect(pendenciasTaxa(null, 500)[0]?.mensagem).toContain("0 a 100%");
    expect(pendenciasTaxa(5, 500)[0]?.mensagem).toContain("igual à vigente");
    expect(pendenciasTaxa(7.5, 500)).toEqual([]);
    expect(textoTaxa(750)).toBe("7,5%");
  });
});
