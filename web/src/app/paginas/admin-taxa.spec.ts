import { taxaParaBp } from "./admin-taxa.component";

describe("taxa da loja (admin)", () => {
  it("taxa da loja em % vira pontos-base (0 a 100, até 2 casas)", () => {
    expect(taxaParaBp(null)).toBeNull();
    expect(taxaParaBp(5)).toBe(500);
    expect(taxaParaBp(12.5)).toBe(1250);
    expect(taxaParaBp(100.01)).toBeNull();
  });
});
