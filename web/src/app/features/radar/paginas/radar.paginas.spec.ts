import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import {
  guiasDeExemplo,
  indiceDeExemplo,
  manifestoDeExemplo,
  pesquisasDeExemplo,
} from "../data/radar.exemplo";
import { telaLiberada } from "../../../core/telas-liberadas";
import { ROTAS_RADAR } from "../radar.routes";
import { ConteudoPage } from "./conteudo.page";
import { DivergenciasPage } from "./divergencias.page";
import { GuiaPage } from "./guia.page";
import { GuiasPage } from "./guias.page";
import { MudancasPage } from "./mudancas.page";
import { PesquisasPage } from "./pesquisas.page";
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
  for (const p of tela.http.match("/api/radar/pesquisas")) p.flush(pesquisasDeExemplo());
  await esperar();
  for (const g of guiasDeExemplo()) {
    for (const p of tela.http.match(`/api/radar/guias/${g.id}`)) p.flush(g);
  }
  await esperar();
  return tela.el;
}

describe("Páginas do Radar", () => {
  it("estão todas liberadas e pedem sessão", () => {
    for (const { path, canActivate } of ROTAS_RADAR) {
      expect(telaLiberada(`/${path}`))
        .withContext(String(path))
        .toBeTrue();
      expect(canActivate).withContext(String(path)).toHaveSize(1);
    }
  });

  it("mostram as abas, a data da conferência e o aviso de página de fã", async () => {
    const el = await montarPronta(DivergenciasPage);
    expect(enderecos(area(el, "radar-abas"))).toEqual([
      "/radar",
      "/radar/roadmap",
      "/radar/encantamentos",
      "/radar/guias",
      "/radar/mudancas",
      "/radar/pesquisas",
      "/radar/servidores",
      "/radar/divergencias",
    ]);
    expect(textos(area(el, "radar-abas"), "a")).toEqual([
      "Grafo 6",
      "Roadmap",
      "Encantamentos",
      "Guias 2",
      "Mudanças 6",
      "Pesquisas 4",
      "Servidores",
      "Divergências 1",
    ]);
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

  it("mudanças: data, tipo, conteúdos citados e fontes, com busca e filtro", async () => {
    const el = await montarPronta(MudancasPage);
    const lista = area(el, "lista-linhas");
    expect(lista.querySelectorAll("[data-testid=radar-mudanca]").length).toBe(6);
    expect(texto(lista.children[1])).toContain("18/12/2026 Correção");
    expect(enderecos(lista.children[1] as Element)).toEqual([
      "/radar/conteudos/aneis-de-exemplo",
      "https://example.com/aviso-de-exemplo",
    ]);

    const chips = Array.from(area(el, "lista-chips-tipo").querySelectorAll("button"));
    expect(chips.map(texto)).toEqual([
      "Todas 6",
      "Lançamento 1",
      "Roadmap 1",
      "Sistema 1",
      "Cliente 1",
      "Correção 1",
      "Radar 1",
    ]);
    chips.find((c) => texto(c).startsWith("Lançamento"))?.click();
    await esperar();
    expect(textos(el, "[data-testid=radar-mudanca] h2")).toEqual(["Lançamento de exemplo"]);
  });

  it("pesquisas: a confiança, a verificação e o que ficou em aberto ficam à vista", async () => {
    const el = await montarPronta(PesquisasPage);
    const cartoes = Array.from(el.querySelectorAll("[data-testid=radar-pesquisa]"));
    expect(cartoes.map((c) => texto(c.querySelector("app-selo-confianca")))).toEqual([
      "Fonte oficial",
      "Fontes cruzadas",
      "Estimativa",
      "Em aberto",
    ]);
    expect(texto(cartoes[2])).toContain("Como foi verificado: Comparação inventada");
    expect(texto(cartoes[2]?.querySelector("[data-testid=pesquisa-aberto]"))).toContain(
      "Não há data no roadmap de exemplo.",
    );
    expect(el.querySelector("details")).toBeNull();
  });

  it("pesquisas: a busca também acha o conteúdo citado e ignora acento", async () => {
    const el = await montarPronta(PesquisasPage);
    const busca = area(el, "lista-busca") as HTMLInputElement;
    busca.value = "episodio de exemplo";
    busca.dispatchEvent(new Event("input"));
    await esperar();
    expect(textos(el, "[data-testid=radar-pesquisa] h3")).toEqual([
      "Quantos Pós de Exemplo cada tentativa gasta?",
    ]);
  });

  it("ficha: traz as pesquisas que citam o conteúdo", async () => {
    const el = await montarPronta(ConteudoPage, { id: "aneis-de-exemplo" });
    expect(textos(area(el, "conteudo-pesquisas"), "h3")).toEqual(["Quando a Arma de Exemplo chega?"]);
  });

  it("ficha: continua de pé quando só as pesquisas falham", async () => {
    const { http, el } = montar(ConteudoPage, { id: "aneis-de-exemplo" });
    http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    http.expectOne("/api/radar/pesquisas").flush({ message: "Falhou." }, { status: 500, statusText: "x" });
    await esperar();
    expect(texto(area(el, "ficha-latam"))).toContain("Previsto para o 1º tri/2027");
    expect(texto(el.querySelector("[role=alert]"))).toContain("Falhou.");
    el.querySelector<HTMLButtonElement>("[role=alert] button")?.click();
    http.expectOne("/api/radar/pesquisas").flush(pesquisasDeExemplo());
    await esperar();
    expect(area(el, "conteudo-pesquisas").children.length).toBe(1);
  });

  it("ficha: avisa quando o conteúdo não existe e leva para a lista", async () => {
    const el = await montarPronta(ConteudoPage, { id: "sumiu" });
    expect(texto(el)).toContain("O Radar não tem esse conteúdo.");
    expect(enderecos(el)).toContain("/radar/servidores");
  });

  it("ficha: abre o guia completo", async () => {
    const el = await montarPronta(ConteudoPage, { id: "aneis-de-exemplo" });
    expect(textos(area(el, "ficha-guias"), "a")).toEqual(["Abrir o guia completo", "Simular: Anéis"]);
    expect(enderecos(area(el, "ficha-guias"))).toEqual([
      "/radar/guias/aneis-de-exemplo",
      "/radar/encantamentos?sistema=aneis-de-exemplo",
    ]);
  });

  it("guias: separa pela época de chegada, com o que já está no LATAM no fim", async () => {
    const el = await montarPronta(GuiasPage);
    const grupos = Array.from(el.querySelectorAll("[data-testid=guias-grupo]"));
    expect(grupos.flatMap(enderecos).sort()).toEqual([
      "/radar/guias/aneis-de-exemplo",
      "/radar/guias/arma-de-exemplo",
    ]);
    expect(textos(el, "[data-testid=guias-grupo] a")).toContain("Guia completo : Anéis de Exemplo");
  });

  it("guias: busca na API, destaca as palavras e leva à seção do guia", async () => {
    const { http, el } = montar(GuiasPage, { q: "pos exemplo" });
    http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    http.expectOne("/api/radar/busca?q=pos%20exemplo").flush({
      total: 90,
      itens: [
        { guia: "aneis-de-exemplo", secao: "chances", titulo: "Chances", trecho: "Leve 2 Pós de Exemplo." },
        { guia: "arma-de-exemplo", secao: "", titulo: "Arma de Exemplo", trecho: "Pó de Exemplo" },
      ],
    });
    await esperar();
    expect(texto(area(el, "guias-contagem"))).toBe("90 trechos, mostrando os 2 primeiros.");
    expect(enderecos(area(el, "guias-achados"))).toEqual([
      "/radar/guias/aneis-de-exemplo#secao-chances",
      "/radar/guias/arma-de-exemplo",
    ]);
    expect(textos(area(el, "guias-achados"), "mark")).toEqual(["Pós", "Exemplo", "Exemplo"]);
    expect(texto(area(el, "guias-achados"))).toContain("Anéis de Exemplo");
  });

  it("guias: diz quando nada foi achado e mostra o erro da busca", async () => {
    const vazia = montar(GuiasPage, { q: "zzz" });
    vazia.http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    vazia.http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    vazia.http.expectOne("/api/radar/busca?q=zzz").flush({ total: 0, itens: [] });
    await esperar();
    expect(texto(area(vazia.el, "guias-contagem"))).toBe("Nenhum trecho encontrado.");
    TestBed.resetTestingModule();

    const comFalha = montar(GuiasPage, { q: "grau" });
    comFalha.http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    comFalha.http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    comFalha.http
      .expectOne("/api/radar/busca?q=grau")
      .flush({ message: "Muitas buscas seguidas." }, { status: 429, statusText: "x" });
    await esperar();
    expect(texto(comFalha.el.querySelector("[role=alert]"))).toContain("Muitas buscas seguidas.");
  });

  it("guia: mostra os blocos com a formatação, os links e a fonte", async () => {
    const el = await montarPronta(GuiaPage, { id: "aneis-de-exemplo" });
    expect(texto(el.querySelector("h1"))).toBe("Anéis de Exemplo: guia completo");
    const corpo = el.querySelector("article")!;
    expect(textos(corpo, "h2, h3")).toEqual(["Como conseguir", "Chances"]);
    expect(corpo.querySelector("h3")?.id).toBe("secao-chances");
    expect(corpo.querySelector("p")?.textContent).toBe(
      "Texto de abertura com negrito e link dentro (abre em outra aba) e Arma de Exemplo.",
    );
    expect(enderecos(corpo)).toEqual([
      "https://example.com/link-dentro",
      "/radar/guias/arma-de-exemplo",
      "https://example.com/p-gina-de-exemplo",
    ]);
    expect(corpo.querySelector("a[target=_blank]")?.getAttribute("rel")).toContain("noopener");
    expect(textos(corpo, "ol > li > app-lista-guia li")).toEqual(["Leve 2 Pós de Exemplo."]);
    expect(textos(corpo, "blockquote p")).toEqual(["Aviso de exemplo.", "Segundo parágrafo do aviso."]);
    expect(corpo.querySelector("table")?.getAttribute("aria-label")).toBe("Chances");
    expect(textos(corpo, "th.numero, td.numero")).toEqual(["Chance", "60%", "40%"]);
    expect(texto(corpo.querySelector("p.fonte"))).toContain("Fontes:");
    expect(enderecos(area(el, "guia-relacionados"))).toEqual([
      "/radar/conteudos/aneis-de-exemplo",
      "/radar/encantamentos?sistema=aneis-de-exemplo",
    ]);
    expect(textos(area(el, "guia-secoes"), "a")).toEqual(["Como conseguir", "Chances"]);
  });

  it("guia: a tabela de muitas colunas rola na própria área, em vez de virar cartão", async () => {
    const { http, el } = montar(GuiaPage, { id: "aneis-de-exemplo" });
    http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    await esperar();
    const colunas = Array.from({ length: 7 }, (_, i) => `Coluna ${i + 1}`);
    http.expectOne("/api/radar/guias/aneis-de-exemplo").flush({
      ...guiasDeExemplo()[0]!,
      blocos: [
        {
          tipo: "tabela",
          cabecalho: colunas.map((c) => [c]),
          linhas: [colunas.map((c) => ({ filhos: [c] }))],
        },
      ],
    });
    await esperar();
    const tabela = el.querySelector("ui-area-rolavel table");
    expect(tabela?.classList).toContain("ui-tabela-larga");
    expect(tabela?.classList).not.toContain("ui-tabela");
    expect(tabela?.getAttribute("aria-label")).toBe("Anéis de Exemplo: guia completo");
  });

  it("guia: diz quando o endereço não existe, sem pedir o guia à API", async () => {
    const { http, el } = montar(GuiaPage, { id: "nao-existe" });
    http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    await esperar();
    http.expectNone("/api/radar/guias/nao-existe");
    expect(texto(el)).toContain("O Radar não tem esse guia.");
    expect(enderecos(el)).toContain("/radar/guias");
  });
});
