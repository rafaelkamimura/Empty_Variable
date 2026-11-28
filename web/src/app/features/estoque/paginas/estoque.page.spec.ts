import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { itemCatalogo } from "../data/item.fixture";
import type { LoteEstoque, ResumoItemEstoque } from "../data/estoque.modelos";
import { EstoquePage } from "./estoque.page";

const esperar = () => new Promise((r) => setTimeout(r));

const resumo: ResumoItemEstoque[] = [
  {
    itemId: "i1",
    nome: "Alma de Betelgeuse",
    precoVigente: 500,
    motivoInelegivel: null,
    reservaMinima: 10,
    grupo: 12,
    consignado: 3,
    disponivel: 5,
  },
];

const lote: LoteEstoque = {
  id: "l1",
  ordem: 1,
  origem: "MANUAL",
  ativo: true,
  criadoEm: "2026-11-10T00:00:00.000Z",
  item: { id: "i9", nome: "Oridecon" },
  dono: null,
  quantidade: 3,
};

describe("EstoquePage", () => {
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
    const f = TestBed.createComponent(EstoquePage);
    f.autoDetectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    return { http, el };
  }
  afterEach(() => document.querySelectorAll("app-estoque-page").forEach((e) => e.remove()));

  async function responder(http: HttpTestingController, lotes: LoteEstoque[] = []): Promise<void> {
    http.expectOne((r) => r.url === "/api/estoque/movimentos").flush([]);
    http.expectOne("/api/estoque").flush(resumo);
    http.expectOne("/api/itens").flush([
      itemCatalogo(),
      itemCatalogo({
        id: "i2",
        nome: "Pó de Meteorito",
        negociavel: null,
        motivoInelegivel: "Não verificado.",
      }),
    ]);
    http.expectOne("/api/estoque/lotes").flush(lotes);
    http.expectOne("/api/estoque/origens").flush([]);
    await esperar();
  }

  const botao = (el: HTMLElement, texto: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(
      (b) => b.textContent?.trim() === texto,
    )!;

  it("mostra o resumo e envia a entrada de um drop solto só com item elegível (D20)", async () => {
    const { http, el } = montar();
    await responder(http);
    expect(el.querySelector('[data-testid="estoque-resumo"]')?.textContent).toContain("500 pts");

    botao(el, "Nova entrada").click();
    await esperar();
    const painel = document.querySelector("app-formulario-entrada")!;
    const [origem, item] = Array.from(painel.querySelectorAll("select"));
    origem!.value = "DROP_SOLTO";
    origem!.dispatchEvent(new Event("change"));
    await esperar();
    expect(Array.from(item!.options).map((o) => o.textContent?.trim())).toEqual([
      "Escolha o item",
      "Alma de Betelgeuse",
    ]);
    item!.value = "i1";
    item!.dispatchEvent(new Event("change"));
    await esperar();
    const [quantidade, preco] = Array.from(painel.querySelectorAll<HTMLInputElement>("input[type=number]"));
    quantidade!.value = "4";
    quantidade!.dispatchEvent(new Event("input"));
    preco!.value = "50";
    preco!.dispatchEvent(new Event("input"));
    botao(el, "Registrar entrada").click();

    const req = http.expectOne("/api/estoque/entradas");
    expect(req.request.body).toEqual({ origem: "DROP_SOLTO", itemId: "i1", quantidade: 4, precoPontos: 50 });
    req.flush({});
    await esperar();
    await responder(http);
    expect(document.querySelector("app-formulario-entrada")).toBeNull();
  });

  it("ajuste que deixaria o lote negativo não é enviado: o erro aparece no campo, com foco", async () => {
    const { http, el } = montar();
    await responder(http, [lote]);
    botao(el, "Ajuste").click();
    await esperar();
    const painel = document.querySelector("app-formulario-ajuste")!;
    const [loteSel, operacao] = Array.from(painel.querySelectorAll("select"));
    loteSel!.value = "l1";
    loteSel!.dispatchEvent(new Event("change"));
    operacao!.value = "retirar";
    operacao!.dispatchEvent(new Event("change"));
    const quantidade = painel.querySelector<HTMLInputElement>("input[type=number]")!;
    quantidade.value = "5";
    quantidade.dispatchEvent(new Event("input"));
    const motivo = painel.querySelector<HTMLInputElement>('[data-campo="ajuste.motivo"]')!;
    motivo.value = "Conferência";
    motivo.dispatchEvent(new Event("input"));
    botao(el, "Registrar ajuste").click();
    await esperar();
    http.expectNone("/api/estoque/ajustes");
    expect(painel.textContent).toContain("O lote tem 3 un. disponíveis para retirada.");
    expect(document.activeElement).toBe(quantidade);
    expect(quantidade.getAttribute("aria-invalid")).toBe("true");

    quantidade.value = "2";
    quantidade.dispatchEvent(new Event("input"));
    await esperar();
    expect(painel.textContent).toContain("Saldo do lote após o ajuste: 1 un.");
    botao(el, "Registrar ajuste").click();
    const req = http.expectOne("/api/estoque/ajustes");
    expect(req.request.body).toEqual({ loteId: "l1", quantidade: -2, motivo: "Conferência" });
  });

  it("o filtro de movimentos refaz a consulta com o tipo", async () => {
    const { http, el } = montar();
    await responder(http);
    (Array.from(el.querySelectorAll('[role="tab"]')) as HTMLElement[])[1]!.click();
    await esperar();
    const tipo = el.querySelectorAll<HTMLSelectElement>("app-tabela-movimentos select")[1]!;
    tipo.value = "AJUSTE";
    tipo.dispatchEvent(new Event("change"));
    await esperar();
    const req = http.expectOne((r) => r.url === "/api/estoque/movimentos");
    expect(req.request.params.get("tipo")).toBe("AJUSTE");
    expect(req.request.params.has("itemId")).toBeFalse();
  });
});
