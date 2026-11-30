import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { Confirmacao } from "../../../core/confirmacao";
import { receitaExemplo } from "../data/receita.fixture";
import { ReceitasPage } from "./receitas.page";

const esperar = () => new Promise((r) => setTimeout(r));

describe("ReceitasPage (T-42)", () => {
  let perguntar: jasmine.Spy;

  async function abrir() {
    perguntar = jasmine.createSpy("perguntar").and.resolveTo(true);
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
    const f = TestBed.createComponent(ReceitasPage);
    f.autoDetectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    http.expectOne("/api/receitas").flush([
      receitaExemplo({
        componentes: [{ id: "c1", item: { id: "a", nome: "Fragmento" }, quantidade: 5, pecaBase: false }],
      }),
      receitaExemplo({ id: "r2", nome: "Peça Astral", solicitavel: false }),
    ]);
    http.expectOne("/api/itens").flush([
      { id: "a", nome: "Fragmento", ativo: true },
      { id: "b", nome: "Pó", ativo: true },
    ]);
    await esperar();
    const botao = (nome: string) =>
      Array.from(document.querySelectorAll("button")).find(
        (b) => b.getAttribute("aria-label") === nome || b.textContent?.trim().startsWith(nome),
      )!;
    const campo = (rotulo: string) =>
      (Array.from(document.querySelectorAll("label")).find((l) => l.textContent?.trim() === rotulo)
        ?.control ?? null) as HTMLInputElement | null;
    return { http, el, botao, campo };
  }

  afterEach(() => document.querySelectorAll("app-receitas-page").forEach((e) => e.remove()));

  it("separa Nebulosas e peças Astrais; ativar confirma antes", async () => {
    const { http, el, botao } = await abrir();
    expect(el.querySelectorAll("app-cartao-receita").length).toBe(1);
    expect(el.textContent).toContain("A validar · sem preço");
    perguntar.and.resolveTo(false);
    botao("Validei, ativar").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledTimes(1);
    http.expectNone((r) => r.method === "PATCH");
    botao("Peças Astrais").click();
    await esperar();
    expect(el.textContent).toContain("Peça-base (não solicitável)");
  });

  it("o preço sem os dois valores aponta o campo e foca; completo cria a versão", async () => {
    const { http, botao, campo } = await abrir();
    botao("Preço de Armadura Nebulosa (POD)").click();
    await esperar();
    botao("Nova versão de preço").click();
    await esperar();
    const com = campo("Com a peça do estoque")!;
    expect(com.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(com);
    http.expectNone("/api/receitas/r1/precos");
    for (const [rotulo, valor] of [
      ["Com a peça do estoque", "500"],
      ["Trazendo a peça", "300"],
    ]) {
      const c = campo(rotulo)!;
      c.value = valor;
      c.dispatchEvent(new Event("input"));
    }
    await esperar();
    botao("Nova versão de preço").click();
    const pedido = http.expectOne("/api/receitas/r1/precos");
    expect(pedido.request.body).toEqual({ precoComPeca: 500, precoTrazendoPeca: 300 });
  });

  it("o editor de componentes parte da receita e envia a lista inteira", async () => {
    const { http, botao } = await abrir();
    botao("Editar componentes de Armadura Nebulosa (POD)").click();
    await esperar();
    botao("Adicionar componente").click();
    await esperar();
    const itens = document.querySelectorAll<HTMLSelectElement>("app-formulario-componentes select");
    expect(document.activeElement).toBe(itens[1]!);
    botao("Salvar componentes").click();
    await esperar();
    expect(itens[1]!.getAttribute("aria-invalid")).toBe("true");
    itens[1]!.value = "b";
    itens[1]!.dispatchEvent(new Event("change"));
    await esperar();
    botao("Salvar componentes").click();
    const pedido = http.expectOne("/api/receitas/r1/componentes");
    expect(pedido.request.body).toEqual({
      componentes: [
        { itemId: "a", quantidade: 5, pecaBase: false },
        { itemId: "b", quantidade: 1, pecaBase: false },
      ],
      receitaPecaId: null,
    });
  });
});
