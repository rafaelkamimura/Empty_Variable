import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { CHAVE_DOS_CRAFTS } from "../data/crafts";
import { CHAVE_DAS_ESCOLHAS } from "../data/escolhas";
import { indiceDeExemplo, manifestoDeExemplo, simuladorDeExemplo } from "../data/radar.exemplo";
import { CraftsPage } from "./crafts.page";
import { EncantamentosPage } from "./encantamentos.page";
import { GrauPage } from "./grau.page";

const esperar = () => new Promise((r) => setTimeout(r));
const texto = (e: Element | null | undefined): string => e?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const textos = (el: Element, seletor: string): string[] =>
  Array.from(el.querySelectorAll(seletor)).map(texto);

async function abrir(endereco: string) {
  const confirmacao = { perguntar: jasmine.createSpy().and.resolveTo(true) };
  const acao = { avisar: jasmine.createSpy() };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          { path: "radar/encantamentos", component: EncantamentosPage },
          { path: "radar/encantamentos/crafts", component: CraftsPage },
          { path: "radar/encantamentos/grau", component: GrauPage },
        ],
        withComponentInputBinding(),
      ),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopAnimations(),
      { provide: Confirmacao, useValue: confirmacao },
      { provide: Acao, useValue: acao },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(endereco);
  http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
  http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
  http.expectOne("/api/radar/simulador").flush(simuladorDeExemplo());
  await esperar();
  harness.detectChanges();
  const area = (id: string): HTMLElement => {
    const achado = document.querySelector<HTMLElement>(`[data-testid=${id}]`);
    if (!achado) throw new Error(`Sem ${id} na tela`);
    return achado;
  };
  const depois = async () => {
    await esperar();
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  /** Clica no botão, no link ou na caixa com esse nome. */
  const clicar = async (nome: string) => {
    const alvo = Array.from(document.querySelectorAll<HTMLElement>("button, a, input")).find(
      (b) => (b.getAttribute("aria-label") ?? texto(b)) === nome,
    );
    if (!alvo) throw new Error(`Sem ${nome} na tela`);
    alvo.click();
    await depois();
  };
  const preencher = async (rotulo: string, valor: string) => {
    const campo = Array.from(document.querySelectorAll("ui-campo")).find(
      (c) => texto(c.querySelector("label")) === rotulo,
    );
    const controle = campo?.querySelector<HTMLInputElement>("input, select");
    if (!controle) throw new Error(`Sem o campo ${rotulo}`);
    controle.value = valor;
    controle.dispatchEvent(new Event("input", { bubbles: true }));
    controle.dispatchEvent(new Event("change", { bubbles: true }));
    await depois();
    return controle;
  };
  const materiais = () =>
    Array.from(area("crafts-materiais").querySelectorAll("tbody tr")).map((tr) =>
      textos(tr, "td").slice(0, 2),
    );
  const router = TestBed.inject(Router);
  return { area, clicar, preencher, depois, materiais, router, confirmacao, acao };
}

const limpar = () => {
  localStorage.removeItem(CHAVE_DOS_CRAFTS);
  localStorage.removeItem(CHAVE_DAS_ESCOLHAS);
};
const comGrupoAberto = async (tela: Awaited<ReturnType<typeof abrir>>) => {
  const grupo = tela.area("crafts-receitas").querySelector("details");
  if (!grupo) throw new Error("Sem grupo de receitas");
  grupo.open = true;
  await tela.depois();
};

describe("Página de crafts e materiais", () => {
  beforeEach(limpar);
  afterEach(limpar);

  it("vazia, diz como começar e mostra de onde vêm os dados", async () => {
    const { area } = await abrir("/radar/encantamentos/crafts");
    expect(texto(area("crafts-pedidos"))).toContain("Nada na lista ainda.");
    expect(document.querySelector("app-plano")).toBeNull();
    expect(texto(area("crafts-ressalva"))).toContain("Os dados vêm do kRO e de outros servidores");
    expect(textos(area("encantos-modos"), "a")).toEqual([
      "Encantar",
      "Meta e custo",
      "Crafts e materiais",
      "Grau",
    ]);
    expect(texto(area("encantos-modos").querySelector("[aria-current]"))).toBe("Crafts e materiais");
  });

  it("adiciona a receita, conta os materiais e guarda no navegador", async () => {
    const tela = await abrir("/radar/encantamentos/crafts");
    await comGrupoAberto(tela);
    expect(texto(tela.area("crafts-receitas"))).toContain("Fonte: servidor de exemplo.");
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    expect(textos(tela.area("crafts-receitas"), "[role=status]")).toEqual(["2 na lista"]);
    expect(tela.materiais()).toEqual([
      ["Gema de Exemplo", "fabricar 2"],
      ["Pedra de Exemplo", "4"],
    ]);
    await tela.clicar("Fabricar Pedra de Exemplo");
    expect(tela.materiais().at(-1)).toEqual(["Pó de Exemplo", "40"]);
    expect(texto(tela.area("crafts-numeros"))).toBe("500z cobrado pelos NPCs, 500z disso em crafts");
    expect(localStorage.getItem(CHAVE_DOS_CRAFTS)).toContain(`"quantidade":2`);
  });

  it("o que a pessoa tem e o preço dela entram na conta", async () => {
    const tela = await abrir("/radar/encantamentos/crafts");
    await comGrupoAberto(tela);
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    await tela.preencher("Quantidade de Gema de Exemplo", "3");
    await tela.preencher("Quanto tenho de Pedra de Exemplo", "1");
    const preco = await tela.preencher("Preço de Pedra de Exemplo, em zeny", "1500000");
    expect(preco.value).toBe("1.500.000");
    expect(tela.materiais()[1]).toEqual(["Pedra de Exemplo", "5"]);
    expect(texto(tela.area("crafts-numeros"))).toBe(
      "150z cobrado pelos NPCs, 150z disso em crafts 7,50 mi z em materiais, pelos seus preços 7,50 mi z no total",
    );
  });

  it("busca abre os grupos sozinha e avisa quando não acha", async () => {
    const tela = await abrir("/radar/encantamentos/crafts");
    expect(textos(tela.area("crafts-receitas"), "li button")).toEqual([]);
    await tela.preencher("Buscar por produto ou ingrediente", "gema");
    expect(textos(tela.area("crafts-receitas"), "li button").length).toBe(1);
    await tela.preencher("Buscar por produto ou ingrediente", "xyz");
    expect(texto(tela.area("crafts-receitas"))).toBe("Nenhuma receita com esse texto.");
  });

  it("tirar devolve o foco ao título; limpar pede confirmação", async () => {
    const tela = await abrir("/radar/encantamentos/crafts");
    await comGrupoAberto(tela);
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    await tela.clicar("Adicionar Pedra de Exemplo à lista");
    await tela.clicar("Tirar Gema de Exemplo da lista");
    expect(texto(document.activeElement)).toBe("O que você quer");
    expect(textos(tela.area("crafts-pedidos"), "strong")).toEqual(["Pedra de Exemplo"]);
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    tela.confirmacao.perguntar.and.resolveTo(false);
    await tela.clicar("Limpar a lista");
    expect(textos(tela.area("crafts-pedidos"), "strong").length).toBe(2);
    tela.confirmacao.perguntar.and.resolveTo(true);
    await tela.clicar("Limpar a lista");
    expect(texto(tela.area("crafts-pedidos"))).toContain("Nada na lista ainda.");
  });

  it("copia a lista e avisa também quando o navegador não deixa", async () => {
    const copiar = spyOn(navigator.clipboard, "writeText").and.resolveTo();
    const tela = await abrir("/radar/encantamentos/crafts");
    await comGrupoAberto(tela);
    await tela.clicar("Adicionar Gema de Exemplo à lista");
    await tela.clicar("Copiar a lista");
    expect(copiar).toHaveBeenCalledOnceWith("Zeny em taxas: 50z\n2x Pedra de Exemplo");
    expect(tela.acao.avisar).toHaveBeenCalledWith("Lista copiada");
    copiar.and.rejectWith(new Error("negado"));
    await tela.clicar("Copiar a lista");
    expect(tela.acao.avisar).toHaveBeenCalledWith("O navegador não deixou copiar a lista");
  });

  it("o material abre a ficha do item, que leva ao sistema e ao grau", async () => {
    const tela = await abrir("/radar/encantamentos/crafts?item=900003");
    const links = Array.from(document.querySelectorAll("app-ficha-item a"));
    const grau = links.find((a) => texto(a) === "Aumento de grau");
    expect(grau?.getAttribute("href")).toBe("/radar/encantamentos/grau");
    await tela.router.navigateByUrl("/radar/encantamentos/crafts?item=900002");
    await tela.depois();
    const sistema = Array.from(document.querySelectorAll("app-ficha-item a")).find((a) =>
      a.getAttribute("href")?.includes("sistema="),
    );
    expect(sistema?.getAttribute("href")).toBe("/radar/encantamentos?sistema=aneis-de-exemplo");
  });

  it("a meta e a peça vão para a lista, com o nome da conta", async () => {
    const tela = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo&modo=custo");
    await tela.clicar("Mandar para Crafts e materiais");
    expect(tela.router.url).toBe("/radar/encantamentos/crafts");
    expect(texto(tela.area("crafts-pedidos").querySelector(".nome"))).toMatch(
      /^Anel de Exemplo \(acessório\) ?slot 2: .+; slot 1: /,
    );
    await tela.router.navigateByUrl("/radar/encantamentos?sistema=aneis-de-exemplo");
    await tela.depois();
    await tela.clicar("Mandar para Crafts e materiais");
    expect(textos(tela.area("crafts-pedidos"), ".nome span").at(-1)).toBe("só a peça");
  });

  it("os preços também aparecem em Meta e custo", async () => {
    localStorage.setItem(CHAVE_DOS_CRAFTS, JSON.stringify({ precos: { 900001: 1000 } }));
    const tela = await abrir("/radar/encantamentos?sistema=aneis-de-exemplo&modo=custo");
    expect(texto(tela.area("meta-numeros"))).toMatch(/z com os seus preços/);
  });
});

describe("Página do grau", () => {
  beforeEach(limpar);
  afterEach(limpar);

  it("explica o refino que não alcança; com um maior, mostra as etapas", async () => {
    const tela = await abrir("/radar/encantamentos/grau");
    expect(texto(tela.area("grau-impossivel"))).toContain("Com esse refino não dá para tentar o grau A.");
    expect(texto(tela.area("grau-ressalva"))).toContain("Os dados vêm do kRO e de outros servidores");
    await tela.preencher("Refino na hora de tentar", "12");
    expect(textos(tela.area("grau-etapas"), "tbody tr td:first-child")).toEqual([
      "Sem grau para D",
      "D para C",
      "C para B",
      "B para A",
    ]);
    expect(texto(tela.area("grau-numeros"))).toMatch(/^6,3 tentativas, em média/);
    await tela.preencher("Opção no NPC", "comum");
    expect(texto(tela.area("grau-numeros"))).toMatch(/^16,8% de a peça chegar inteira ao fim/);
    expect(textos(tela.area("grau-etapas"), "th")).toEqual(["Etapa", "Chance", "Custo"]);
  });

  it("o destino acompanha a partida, e a conta vai para a lista", async () => {
    const tela = await abrir("/radar/encantamentos/grau");
    await tela.preencher("Refino na hora de tentar", "12");
    await tela.preencher("Até", "1");
    await tela.preencher("De", "2");
    expect((tela.area("grau-para") as HTMLSelectElement).value).toBe("3");
    expect(textos(tela.area("grau-para"), "option")).toEqual(["Grau B", "Grau A"]);
    await tela.clicar("Mandar para Crafts e materiais");
    expect(tela.router.url).toBe("/radar/encantamentos/crafts");
    expect(textos(tela.area("crafts-pedidos"), "strong")).toEqual(["Grau B"]);
    expect(textos(tela.area("crafts-pedidos"), ".nome span")).toEqual(["de C a B, opção segura"]);
  });
});
