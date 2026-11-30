import { GestaoInicioPage } from "./gestao-inicio.page";
import { esperar, montar } from "./montar-pagina.spec";

describe("GestaoInicioPage (paineis §4)", () => {
  it("mostra as filas com o atraso em alerta e os maiores saldos", async () => {
    const { http, el, remover } = montar(GestaoInicioPage);
    http.expectOne("/api/painel/gestao").flush({
      vinculosPendentes: { quantidade: 2, maisAntiga: "2020-01-01T00:00:00.000Z" },
      receitasAValidar: 0,
      runsNaSemana: 5,
      maioresSaldos: [{ jogadorId: "j1", apelido: "Ana", saldo: 1500 }],
    });
    await esperar();
    const resumos = el.querySelectorAll('[data-testid="gestao-resumo"] ui-resumo');
    expect(resumos.length).toBe(3);
    expect(resumos[0]?.classList).toContain("alerta");
    expect(resumos[1]?.classList).not.toContain("alerta");
    expect(el.querySelector('[data-testid="gestao-maiores-saldos"]')?.textContent).toContain("Ana");
    expect(el.querySelector('a[href="/gestao/saldos"]')).not.toBeNull();
    remover();
  });
});
