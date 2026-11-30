import { painelDaUrl } from "./painel";

describe("painéis (M13)", () => {
  it("o painel ativo vem da URL (paineis §4)", () => {
    expect(painelDaUrl("/gestao")).toBe("gestao");
    expect(painelDaUrl("/gestao/runs/123")).toBe("gestao");
    expect(painelDaUrl("/admin")).toBe("admin");
    expect(painelDaUrl("/admin/estoque")).toBe("admin");
    expect(painelDaUrl("/me")).toBe("cliente");
    expect(painelDaUrl("/loja?categoria=CARTA")).toBe("cliente");
    expect(painelDaUrl("/administrativo")).toBe("cliente");
  });
});
