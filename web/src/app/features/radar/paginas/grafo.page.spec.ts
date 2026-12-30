import { BreakpointObserver } from "@angular/cdk/layout";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { of } from "rxjs";
import { indiceDeExemplo, manifestoDeExemplo, pesquisasDeExemplo } from "../data/radar.exemplo";
import { GrafoPage } from "./grafo.page";

const esperar = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const texto = (e: Element | null | undefined): string => e?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const textos = (el: Element, seletor: string): string[] =>
  Array.from(el.querySelectorAll(seletor)).map(texto);

async function abrir(endereco: string, larga = true) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "radar", component: GrafoPage }], withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: BreakpointObserver,
        useValue: { isMatched: () => larga, observe: () => of({ matches: larga, breakpoints: {} }) },
      },
    ],
  });
  const tela = await RouterTestingHarness.create();
  await tela.navigateByUrl(endereco);
  tela.fixture.autoDetectChanges();
  const http = TestBed.inject(HttpTestingController);
  http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
  http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
  await esperar(20);
  const el = tela.fixture.nativeElement as HTMLElement;
  const area = (id: string): HTMLElement => {
    const achado = el.querySelector<HTMLElement>(`[data-testid=${id}]`);
    if (!achado) throw new Error(`Sem ${id} na tela`);
    return achado;
  };
  const no = (id: string) => el.querySelector<SVGAElement>(`#no-${id}`)!;
  const clicar = async (alvo: Element) => {
    alvo.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await esperar(20);
  };
  return { http, el, area, no, clicar, router: TestBed.inject(Router) };
}

describe("GrafoPage", () => {
  it("em tela larga abre no grafo, com os servidores, os modos e um link por conteúdo", async () => {
    const { el, area } = await abrir("/radar");
    expect(textos(area("radar-servidores"), "strong").length).toBe(6);
    expect(textos(area("radar-modos"), "a")).toEqual(["Estreia no kRO", "Chegada ao LATAM", "Rede", "Lista"]);
    expect(texto(area("radar-modos").querySelector("[aria-current]"))).toBe("Estreia no kRO");
    expect(texto(area("radar-contagem"))).toBe("6 conteúdos");
    expect(Array.from(area("grafo").querySelectorAll("a")).map((a) => a.getAttribute("aria-label"))).toEqual([
      "Masmorra de Exemplo, Já no LATAM, 08/03/2022",
      "Episódio de Exemplo, Parcial no LATAM, 10/2023",
      "Anéis de Exemplo, No roadmap do LATAM, 1º tri/2027",
      "Arma de Exemplo, No roadmap do LATAM, 2º tri/2027",
      jasmine.stringMatching(/^Plano de Exemplo, /),
      jasmine.stringMatching(/^Classe de Exemplo, /),
    ]);
    expect(texto(el.querySelector("app-legenda-grafo"))).toContain("Só no kRO");
  });

  it("em tela estreita abre na lista, com as ligações por extenso", async () => {
    const { el, area } = await abrir("/radar", false);
    expect(el.querySelector("app-grafo")).toBeNull();
    expect(texto(area("radar-modos").querySelector("[aria-current]"))).toBe("Lista");
    expect(textos(el, "[data-testid=radar-epoca] h2")).toEqual([
      "Já no LATAM completo ou em parte",
      "1º tri/2027 janeiro a março",
      "2º tri/2027 abril a junho",
      "Sem previsão fora do roadmap",
    ]);
    const aneis = el.querySelectorAll("[data-testid=radar-epoca]")[1]!;
    expect(aneis.querySelector("a")?.getAttribute("href")).toBe("/radar/conteudos/aneis-de-exemplo");
    expect(texto(aneis)).toContain("Previsto para o 1º tri/2027");
    expect(texto(aneis)).toContain("Vem depois de: Episódio de Exemplo.");
  });

  it("escolher um conteúdo abre a ficha ao lado, acende a cadeia e fechar devolve o foco", async () => {
    const { el, area, no, clicar, router } = await abrir("/radar");
    await clicar(no("aneis-de-exemplo"));
    expect(router.url).toBe("/radar?no=aneis-de-exemplo");
    expect(texto(area("radar-painel").querySelector("h2"))).toBe("Anéis de Exemplo");
    expect(document.activeElement?.id).toBe("painel-titulo");
    expect(no("aneis-de-exemplo").getAttribute("aria-current")).toBe("true");
    expect(el.querySelectorAll(".aresta.acesa").length).toBe(2);
    expect(no("masmorra-de-exemplo").classList).not.toContain("apagado");
    expect(no("arma-de-exemplo").classList).toContain("apagado");

    await clicar(area("radar-painel").querySelector("button")!);
    expect(router.url).toBe("/radar");
    expect(el.querySelector("[data-testid=radar-painel]")).toBeNull();
    expect(document.activeElement?.id).toBe("no-aneis-de-exemplo");
  });

  it("em tela estreita o conteúdo do grafo leva à página da ficha", async () => {
    const { no } = await abrir("/radar?modo=rede&no=arma-de-exemplo", false);
    expect(no("arma-de-exemplo").getAttribute("href")).toBe("/radar/conteudos/arma-de-exemplo");
    expect(document.querySelector("[data-testid=radar-painel]")).toBeNull();
  });

  it("os botões aproximam, afastam e mostram tudo", async () => {
    const { el, clicar } = await abrir("/radar");
    await esperar(50);
    const escala = () =>
      Number(/scale\((.+)\)/.exec(el.querySelector("svg > g")!.getAttribute("transform")!)?.[1]);
    const [mais, menos, tudo] = Array.from(el.querySelectorAll("app-grafo button")) as HTMLButtonElement[];
    const antes = escala();
    await clicar(mais!);
    expect(escala()).toBeCloseTo(antes * 1.3, 5);
    await clicar(menos!);
    await clicar(menos!);
    expect(escala()).toBeCloseTo(antes / 1.3, 5);
    await clicar(tudo!);
    const { width } = el.querySelector("app-grafo svg")!.getBoundingClientRect();
    expect(escala()).toBeLessThanOrEqual(width / 1240 + 0.001);
  });

  it("o filtro por situação apaga os outros no grafo e atualiza a contagem", async () => {
    const { el, area, no, clicar } = await abrir("/radar");
    const chip = Array.from(el.querySelectorAll("ui-chips-filtro button")).find((b) =>
      texto(b).startsWith("No roadmap"),
    )!;
    expect(texto(chip)).toBe("No roadmap do LATAM 2");
    await clicar(chip);
    expect(texto(area("radar-contagem"))).toBe("2 de 6 conteúdos");
    expect(no("aneis-de-exemplo").classList).not.toContain("apagado");
    expect(no("masmorra-de-exemplo").classList).toContain("apagado");
  });

  it("a busca olha a ficha e diz em quantas pesquisas e trechos de guias o termo também está", async () => {
    const { http, el, area } = await abrir("/radar?q=Anéis");
    http.expectOne("/api/radar/pesquisas").flush(pesquisasDeExemplo());
    http.expectOne("/api/radar/busca?q=aneis").flush({ total: 3, itens: [] });
    await esperar(20);
    expect(texto(area("radar-contagem"))).toMatch(/^\d de 6 conteúdos$/);
    const links = Array.from(el.querySelectorAll("[data-testid=radar-outros]"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/radar/pesquisas?q=An%C3%A9is",
      "/radar/guias?q=An%C3%A9is",
    ]);
    expect(texto(links[0])).toMatch(/^Ver \d pesquisas?$/);
    expect(texto(links[1])).toBe("Ver 3 trechos nos guias");
  });

  it("digitar guarda a busca no endereço, e sem resultado a tela diz isso", async () => {
    const { http, el, area, router } = await abrir("/radar");
    const campo = area("radar-busca") as HTMLInputElement;
    campo.value = "zzz";
    campo.dispatchEvent(new Event("input"));
    await esperar(350);
    expect(router.url).toBe("/radar?q=zzz");
    http.expectOne("/api/radar/pesquisas").flush([]);
    http.expectOne("/api/radar/busca?q=zzz").flush({ total: 0, itens: [] });
    await esperar(20);
    expect(el.querySelector("app-grafo")).toBeNull();
    expect(texto(el.querySelector("ui-vazio"))).toContain("Nenhum conteúdo encontrado.");
    expect(el.querySelector("[data-testid=radar-outros]")).toBeNull();
  });

  it("destaca os últimos lançamentos, o próximo trimestre e o que só o kRO tem", async () => {
    const { area } = await abrir("/radar");
    expect(textos(area("radar-lancamentos"), "li > *")).toEqual(["02/11/2026", "Lançamento de exemplo"]);
    expect(texto(area("radar-proximo").querySelector("h2"))).toBe("Próximo: 1º tri/2027");
    expect(textos(area("radar-proximo"), "a")).toEqual(["Anéis de Exemplo"]);
    expect(texto(area("radar-so-kro"))).toContain("Classe de Exemplo");
  });
});
