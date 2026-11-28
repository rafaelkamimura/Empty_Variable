import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { itemCatalogo } from "../data/item.fixture";
import { ItensPage } from "./itens.page";

const esperar = () => new Promise((r) => setTimeout(r));

describe("ItensPage", () => {
  function montar() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(ItensPage);
    f.autoDetectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    return { http, el };
  }
  afterEach(() => document.querySelectorAll("app-itens-page").forEach((e) => e.remove()));

  const itens = [itemCatalogo(), itemCatalogo({ id: "i2", nome: "Pó de Meteorito", negociavel: null })];
  const botao = (rotulo: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(
      (b) => b.getAttribute("aria-label") === rotulo || b.textContent?.trim().startsWith(rotulo),
    )!;

  it("conta e filtra os itens a conferir; o select de três estados grava o valor", async () => {
    const { http, el } = montar();
    http.expectOne("/api/itens").flush(itens);
    await esperar();
    expect(botao("A conferir").textContent).toContain("1");
    botao("A conferir").click();
    await esperar();
    expect(el.querySelectorAll('[data-testid="estoque-itens"] tbody tr').length).toBe(1);

    const negociavel = el.querySelector<HTMLSelectElement>(
      'select[aria-invalid], [data-testid="estoque-itens"] select',
    )!;
    expect(negociavel.labels?.[0]?.textContent).toContain("Negociável: Pó de Meteorito");
    negociavel.value = "S";
    negociavel.dispatchEvent(new Event("change"));
    const req = http.expectOne("/api/itens/i2");
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual({ negociavel: true });
  });

  it("as regras da loja enviam só o que mudou: preço (versão nova) e o limite", async () => {
    const { http } = montar();
    http.expectOne("/api/itens").flush(itens);
    await esperar();
    botao("Loja").click();
    await esperar();
    botao("Configurar loja de Alma de Betelgeuse").click();
    await esperar();
    const form = document.querySelector("app-formulario-loja")!;
    const campo = (nome: string) => form.querySelector<HTMLInputElement>(`[data-campo="loja.${nome}"]`)!;
    const digitar = (nome: string, valor: string) => {
      campo(nome).value = valor;
      campo(nome).dispatchEvent(new Event("input"));
    };
    digitar("precoPontos", "");
    digitar("limitePorMembro", "2");
    botao("Salvar regras").click();
    await esperar();
    expect(document.activeElement).toBe(campo("limitePeriodoDias"));
    http.expectNone("/api/loja/precos");

    digitar("limitePeriodoDias", "7");
    botao("Salvar regras").click();
    const preco = http.expectOne("/api/loja/precos");
    expect(preco.request.body).toEqual({ itemId: "i1", precoPontos: null });
    preco.flush({});
    await esperar();
    const patch = http.expectOne("/api/itens/i1");
    expect(patch.request.body).toEqual({ limitePorMembro: 2, limitePeriodoDias: 7 });
  });

  it("o novo item mostra a prévia da imagem só depois da pausa na digitação", async () => {
    jasmine.clock().install();
    try {
      const { http } = montar();
      http.expectOne("/api/itens").flush(itens);
      await Promise.resolve();
      botao("Novo item").click();
      TestBed.inject(ApplicationRef).tick();
      const form = document.querySelector("app-formulario-item")!;
      const id = form.querySelector<HTMLInputElement>('[data-campo="item.idJogo"]')!;
      id.value = "501";
      id.dispatchEvent(new Event("input"));
      TestBed.inject(ApplicationRef).tick();
      expect(form.querySelector('[data-testid="estoque-previa-id"]')).toBeNull();
      jasmine.clock().tick(600);
      TestBed.inject(ApplicationRef).tick();
      expect(form.querySelector('[data-testid="estoque-previa-id"]')?.textContent).toContain("ID 501");
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
