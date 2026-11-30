import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { instanciaExemplo } from "../data/instancia.fixture";
import { esperar, montar } from "./montar-pagina.spec";
import { InstanciasPage } from "./instancias.page";

describe("InstanciasPage (D43)", () => {
  it("lista as instâncias; o cadastro aponta o erro no campo e, completo, abre o detalhe", async () => {
    const { http, el, campo, digitar, botao, remover } = montar(InstanciasPage);
    http.expectOne("/api/instancias").flush([instanciaExemplo()]);
    await esperar();
    expect(el.querySelector('[data-testid="gestao-instancias"]')?.textContent).toContain("Cripta");
    expect(el.querySelector("ui-badge")?.textContent?.trim()).toBe("Inativa");

    botao("Nova instância").click();
    await esperar();
    http.expectOne("/api/instancias/referencia").flush([
      {
        nome: "Torre sem Fim",
        nivelMinimo: 50,
        retorno: "SEMANAL",
        detalheRetorno: null,
        modo: "GRUPO",
        dificuldade: "MEDIA",
        requisito: null,
        premiacao: null,
      },
      { ...instanciaExemplo(), nome: "Cripta", retorno: "SEMANAL", detalheRetorno: null },
    ]);
    await esperar();
    const referencia = campo<HTMLSelectElement>("A partir da lista da browiki (opcional)")!;
    expect(Array.from(referencia.options).map((o) => o.value)).toEqual(["", "Torre sem Fim"]);

    botao("Cadastrar").click();
    await esperar();
    const nome = campo("Nome")!;
    expect(nome.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(nome);
    http.expectNone("/api/instancias");

    await digitar("A partir da lista da browiki (opcional)", "Torre sem Fim");
    expect(campo("Nome")?.value).toBe("Torre sem Fim");
    await digitar("Multiplicador (×)", "1.5");
    const navegar = spyOn(TestBed.inject(Router), "navigate").and.resolveTo(true);
    botao("Cadastrar").click();
    const pedido = http.expectOne((r) => r.url === "/api/instancias" && r.method === "POST");
    expect(pedido.request.body).toEqual(
      jasmine.objectContaining({
        nome: "Torre sem Fim",
        nivelMinimo: 50,
        encontros: [{ nome: "Chefe", multiplicadorCentesimos: 150 }],
      }),
    );
    pedido.flush(instanciaExemplo({ id: "nova" }));
    await esperar();
    expect(navegar).toHaveBeenCalledWith(["/gestao/instancias", "nova"]);
    remover();
  });
});
