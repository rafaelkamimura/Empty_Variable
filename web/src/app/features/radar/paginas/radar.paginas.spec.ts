import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { indiceDeExemplo, manifestoDeExemplo } from "../data/radar.exemplo";
import { ConteudoPage } from "./conteudo.page";
import { DivergenciasPage } from "./divergencias.page";
import { RoadmapPage } from "./roadmap.page";
import { ServidoresPage } from "./servidores.page";

const esperar = () => new Promise((r) => setTimeout(r));
const texto = (e: Element | null | undefined): string => e?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const textos = (el: Element, seletor: string): string[] =>
  Array.from(el.querySelectorAll(seletor)).map(texto);
const area = (el: Element, id: string): HTMLElement => {
  const achado = el.querySelector<HTMLElement>(`[data-testid=${id}]`);
  if (!achado) throw new Error(`Sem ${id} na tela`);
  return achado;
};
const enderecos = (el: Element): (string | null)[] =>
  Array.from(el.querySelectorAll("a")).map((a) => a.getAttribute("href"));

function montar(pagina: Type<unknown>, entradas: Record<string, unknown> = {}) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations()],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(pagina);
  for (const [nome, valor] of Object.entries(entradas)) f.componentRef.setInput(nome, valor);
  f.autoDetectChanges();
  return { http, el: f.nativeElement as HTMLElement };
}

async function montarPronta(pagina: Type<unknown>, entradas: Record<string, unknown> = {}) {
  const tela = montar(pagina, entradas);
  tela.http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
  tela.http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
  await esperar();
  return tela.el;
}

describe("Páginas do Radar", () => {
  it("mostram as abas, a data da conferência e o aviso de página de fã", async () => {
    const el = await montarPronta(DivergenciasPage);
    expect(enderecos(area(el, "radar-abas"))).toEqual([
      "/radar/roadmap",
      "/radar/servidores",
      "/radar/divergencias",
    ]);
    expect(texto(area(el, "radar-abas"))).toContain("Divergências 1");
    expect(texto(area(el, "radar-conferencia"))).toContain("LATAM conferido em 20/12/2026");
    expect(texto(el)).toContain("Página de fã, sem vínculo com a Gravity ou a GnJoy.");
  });

  it("mostram o erro da API, com a opção de tentar de novo", async () => {
    const { http, el } = montar(RoadmapPage);
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    http
      .expectOne("/api/radar/indice")
      .flush({ message: "O Radar não está disponível neste servidor." }, { status: 503, statusText: "x" });
    await esperar();
    expect(texto(el.querySelector("[role=alert]"))).toContain("O Radar não está disponível neste servidor.");
    expect(textos(el, "[role=alert] button")).toEqual(["Tentar novamente"]);
  });

  it("roadmap: data do aviso oficial, a ressalva, os trimestres e o que ficou de fora", async () => {
    const el = await montarPronta(RoadmapPage);
    const aviso = area(el, "roadmap-aviso");
    expect(texto(aviso)).toContain("Previsão oficial publicada em 01/12/2026.");
    expect(texto(aviso)).toContain("O roadmap de exemplo não promete datas.");
    expect(enderecos(aviso)).toEqual(["https://example.com/roadmap-de-exemplo"]);
    expect(textos(el, "[data-testid=radar-trimestre] h2")).toEqual([
      "1º tri/2027 janeiro a março",
      "2º tri/2027 abril a junho",
    ]);
    expect(texto(area(el, "radar-trimestre"))).toContain("Leitura provável, não confirmada.");
    expect(texto(area(el, "roadmap-fora"))).toContain("Classe de Exemplo Só no kRO O roadmap de exemplo");
  });

  it("servidores: nível, episódio e a chegada de cada conteúdo", async () => {
    const el = await montarPronta(ServidoresPage);
    expect(textos(el, "[data-testid=radar-servidores] strong")).toEqual([
      "kRO",
      "jRO",
      "twRO",
      "iRO",
      "thRO",
      "LATAM",
    ]);
    const linhas = Array.from(area(el, "radar-matriz").querySelectorAll("tbody tr"));
    expect(linhas.length).toBe(6);
    expect(textos(linhas[0] as Element, "td")).toEqual([
      "Masmorra de Exemplo",
      "Já no LATAM",
      "15/01/2020",
      "04/08/2020",
      "10/06/2020",
      "01/02/2021",
      "—",
      "08/03/2022",
      "26 meses",
    ]);
    expect(texto(linhas[2]?.children[7])).toBe("1º tri/2027 previsão");
  });

  it("ficha: situação, o que falta confirmar e as fontes ficam à vista", async () => {
    const el = await montarPronta(ConteudoPage, { id: "episodio-de-exemplo" });
    expect(texto(el.querySelector("h1"))).toBe("Episódio de Exemplo");
    expect(texto(area(el, "ficha-latam"))).toContain("Em parte, desde 10/2023");
    expect(texto(area(el, "ficha-pendencias"))).toContain("Falta confirmar se a segunda parte chegou.");
    expect(textos(area(el, "ficha-chegadas"), ".latam span")).toEqual(
      jasmine.arrayContaining(["10/2023", "só uma parte", "29 meses depois do kRO"]),
    );
    const fonte = area(el, "ficha-fontes").querySelector("a");
    expect([fonte?.href, fonte?.target, fonte?.rel]).toEqual([
      "https://example.com/fonte-de-exemplo",
      "_blank",
      "noopener noreferrer",
    ]);
    expect(texto(area(el, "ficha-fontes"))).toContain("example.com");
    expect(el.querySelector("details")).toBeNull();
  });

  it("ficha: tabela com nota, divergências, mudanças e o que vem antes", async () => {
    const el = await montarPronta(ConteudoPage, { id: "aneis-de-exemplo" });
    expect(texto(area(el, "ficha-divergencias"))).toContain("Duas fontes dão datas diferentes");
    expect(texto(area(el, "ficha-mudancas"))).toContain("18/12/2026");
    expect(textos(el, "app-tabela-conteudo thead th")).toEqual(["Item", "Quantidade", "Chance"]);
    expect(texto(el.querySelector("app-tabela-conteudo"))).toContain("Valores inventados.");
    expect(enderecos(el)).toContain("/radar/conteudos/episodio-de-exemplo");
  });

  it("ficha: avisa quando o conteúdo não existe e leva para a lista", async () => {
    const el = await montarPronta(ConteudoPage, { id: "sumiu" });
    expect(texto(el)).toContain("O Radar não tem esse conteúdo.");
    expect(enderecos(el)).toContain("/radar/servidores");
  });
});
