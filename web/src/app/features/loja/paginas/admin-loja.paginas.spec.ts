import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { Confirmacao } from "../../../core/confirmacao";
import type { Compra, Oferta } from "../data/loja.modelos";
import { FilaComprasPage } from "./fila-compras.page";
import { FilaOfertasPage } from "./fila-ofertas.page";
import { TaxaPage } from "./taxa.page";

const esperar = () => new Promise((r) => setTimeout(r));

const compra = (p: Partial<Compra> = {}): Compra => ({
  id: "c1",
  quantidade: 2,
  precoUnitario: 100,
  total: 200,
  status: "PENDENTE_ENTREGA",
  criadaEm: new Date().toISOString(),
  entregueEm: null,
  canceladaEm: null,
  motivoCancelamento: null,
  item: { id: "i1", nome: "Poção Branca" },
  comprador: { id: "j1", apelido: "Ana" },
  entreguePor: null,
  canceladaPor: null,
  lotes: [],
  ...p,
});

const oferta = (p: Partial<Oferta> = {}): Oferta => ({
  id: "o1",
  quantidade: 1,
  status: "PENDENTE",
  motivo: null,
  criadaEm: "2026-11-14T20:00:00.000Z",
  analisadaEm: null,
  item: { id: "i1", nome: "Carta Naght Sieger", tipo: "CARTA" },
  jogador: { id: "j2", apelido: "Bia" },
  analisadaPor: null,
  lote: null,
  ...p,
});

function montar<T>(pagina: Type<T>, confirma = true) {
  const perguntar = jasmine.createSpy("perguntar").and.resolveTo(confirma);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopAnimations(),
      { provide: Confirmacao, useValue: { perguntar } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(pagina);
  f.autoDetectChanges();
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return { http, el, perguntar };
}

const botao = (raiz: Element, texto: string) =>
  Array.from(raiz.querySelectorAll("button")).find((b) => b.textContent?.trim() === texto)!;

async function preencherMotivo(el: HTMLElement, motivo: string) {
  const painel = el.querySelector("ui-painel-lateral")!;
  const campo = painel.querySelector<HTMLInputElement>("input")!;
  campo.value = motivo;
  campo.dispatchEvent(new Event("input"));
  await esperar();
  painel.querySelector<HTMLButtonElement>("button[type=submit]")!.click();
  await esperar();
}

describe("admin da loja: páginas", () => {
  afterEach(() =>
    document
      .querySelectorAll("app-fila-compras-page, app-fila-ofertas-page, app-taxa-page")
      .forEach((e) => e.remove()),
  );

  describe("FilaComprasPage", () => {
    it("abre nas pendentes e troca o filtro pelos chips", async () => {
      const { http, el } = montar(FilaComprasPage);
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([compra()]);
      await esperar();
      expect(el.querySelector('[data-testid="loja-fila-compras"]')!.textContent).toContain("Poção Branca");
      botao(el, "Todas").click();
      await esperar();
      http.expectOne("/api/compras").flush([]);
      await esperar();
      expect(el.textContent).toContain("Nenhuma compra nesta situação.");
    });

    it("marca atraso de 2 dias ou mais", async () => {
      const { http, el } = montar(FilaComprasPage);
      const antiga = new Date(Date.now() - 3 * 86_400_000).toISOString();
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([compra({ criadaEm: antiga })]);
      await esperar();
      expect(el.querySelector(".atrasada")!.textContent).toContain("há 3 dias");
    });

    it("Entregue confirma antes e registra a entrega", async () => {
      const { http, el, perguntar } = montar(FilaComprasPage);
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([compra()]);
      await esperar();
      botao(el, "Entregue").click();
      await esperar();
      expect(perguntar).toHaveBeenCalledWith(jasmine.objectContaining({ confirmar: "Entregue" }));
      http.expectOne((r) => r.method === "POST" && r.url === "/api/compras/c1/entregar").flush({});
      await esperar();
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([]);
    });

    it("sem confirmar, não entrega", async () => {
      const { http, el } = montar(FilaComprasPage, false);
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([compra()]);
      await esperar();
      botao(el, "Entregue").click();
      await esperar();
      http.expectNone("/api/compras/c1/entregar");
    });

    it("Cancelar pede o motivo no painel: curto vira erro no campo, válido cancela", async () => {
      const { http, el } = montar(FilaComprasPage);
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([compra()]);
      await esperar();
      botao(el, "Cancelar").click();
      await esperar();
      await preencherMotivo(el, "x");
      expect(el.querySelector("ui-painel-lateral")!.textContent).toContain("ao menos 3 caracteres");
      http.expectNone("/api/compras/c1/cancelar");
      await preencherMotivo(el, "Sem estoque no jogo");
      const req = http.expectOne((r) => r.method === "POST" && r.url === "/api/compras/c1/cancelar");
      expect(req.request.body).toEqual({ motivo: "Sem estoque no jogo" });
      req.flush({});
      await esperar();
      http.expectOne("/api/compras?status=PENDENTE_ENTREGA").flush([]);
      await esperar();
      expect(el.querySelector("ui-painel-lateral [role=dialog]")).toBeNull();
    });
  });

  describe("FilaOfertasPage", () => {
    it("aprova com confirmação", async () => {
      const { http, el, perguntar } = montar(FilaOfertasPage);
      http.expectOne("/api/ofertas?status=PENDENTE").flush([oferta()]);
      await esperar();
      botao(el, "Recebi, aprovar").click();
      await esperar();
      expect(perguntar).toHaveBeenCalled();
      http.expectOne((r) => r.method === "POST" && r.url === "/api/ofertas/o1/aprovar").flush({});
      await esperar();
      http.expectOne("/api/ofertas?status=PENDENTE").flush([]);
    });

    it("rejeita com motivo pelo painel", async () => {
      const { http, el } = montar(FilaOfertasPage);
      http.expectOne("/api/ofertas?status=PENDENTE").flush([oferta()]);
      await esperar();
      botao(el, "Rejeitar").click();
      await esperar();
      await preencherMotivo(el, "Item não recebido");
      const req = http.expectOne((r) => r.method === "POST" && r.url === "/api/ofertas/o1/rejeitar");
      expect(req.request.body).toEqual({ motivo: "Item não recebido" });
      req.flush({});
      await esperar();
      http.expectOne("/api/ofertas?status=PENDENTE").flush([]);
    });

    it("conclui a retirada pedida", async () => {
      const { http, el } = montar(FilaOfertasPage);
      http.expectOne("/api/ofertas?status=PENDENTE").flush([]);
      await esperar();
      botao(el, "Retirada pedida").click();
      await esperar();
      http
        .expectOne("/api/ofertas?status=RETIRADA_SOLICITADA")
        .flush([oferta({ status: "RETIRADA_SOLICITADA" })]);
      await esperar();
      botao(el, "Devolvi, concluir").click();
      await esperar();
      http.expectOne((r) => r.method === "POST" && r.url === "/api/ofertas/o1/concluir-retirada").flush({});
      await esperar();
      http.expectOne("/api/ofertas?status=RETIRADA_SOLICITADA").flush([]);
    });
  });

  describe("TaxaPage", () => {
    const versoes = [
      { id: "v2", versao: 2, taxaConsignacaoBp: 500, vigenteDesde: "2026-11-20T00:00:00.000Z" },
      { id: "v1", versao: 1, taxaConsignacaoBp: 1000, vigenteDesde: "2026-10-01T00:00:00.000Z" },
    ];

    async function digitar(el: HTMLElement, valor: string) {
      const campo = el.querySelector<HTMLInputElement>('[data-testid="loja-taxa"] input')!;
      campo.value = valor;
      campo.dispatchEvent(new Event("input"));
      await esperar();
      el.querySelector<HTMLButtonElement>('[data-testid="loja-taxa"] button[type=submit]')!.click();
      await esperar();
    }

    it("mostra a vigente e o histórico", async () => {
      const { http, el } = montar(TaxaPage);
      http.expectOne("/api/config-loja").flush(versoes);
      await esperar();
      expect(el.querySelector('[data-testid="loja-taxa-vigente"]')!.textContent).toContain("5%");
      expect(el.querySelectorAll('[data-testid="loja-historico-taxa"] tbody tr').length).toBe(2);
    });

    it("taxa igual à vigente vira erro no campo, sem enviar", async () => {
      const { http, el, perguntar } = montar(TaxaPage);
      http.expectOne("/api/config-loja").flush(versoes);
      await esperar();
      await digitar(el, "5");
      expect(el.querySelector('[data-testid="loja-taxa"]')!.textContent).toContain("igual à vigente");
      expect(perguntar).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(el.querySelector('[data-testid="loja-taxa"] input'));
    });

    it("cria a nova versão depois de confirmar", async () => {
      const { http, el } = montar(TaxaPage);
      http.expectOne("/api/config-loja").flush(versoes);
      await esperar();
      await digitar(el, "7.5");
      const req = http.expectOne((r) => r.method === "POST" && r.url === "/api/config-loja");
      expect(req.request.body).toEqual({ taxaConsignacaoBp: 750 });
      req.flush({});
      await esperar();
      http.expectOne("/api/config-loja").flush(versoes);
    });
  });
});
