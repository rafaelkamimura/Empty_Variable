import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter, Router } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import type { Papel } from "../../../core/usuario";
import { eventoExemplo, itemExemplo } from "../data/evento.fixture";
import { EventoPage } from "./evento.page";
import { EventosPage } from "./eventos.page";
import { GestaoEventoPage } from "./gestao-evento.page";

const esperar = () => new Promise((r) => setTimeout(r));

async function montar<T>(pagina: Type<T>, papel: Papel, entradas: Record<string, unknown> = {}) {
  const perguntar = jasmine.createSpy("perguntar").and.resolveTo(true);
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
  const sessao = TestBed.inject(AuthService).carregar();
  http.expectOne("/api/auth/me").flush({
    id: "u1",
    discordUsername: "ana",
    globalName: null,
    avatarUrl: null,
    papel,
    jogador: null,
    vinculoPendente: false,
  });
  await sessao;
  const f = TestBed.createComponent(pagina);
  for (const [nome, valor] of Object.entries(entradas)) f.componentRef.setInput(nome, valor);
  f.autoDetectChanges();
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  const campo = <C extends HTMLElement = HTMLInputElement>(rotulo: string, n = 0) =>
    (Array.from(el.querySelectorAll("label")).filter((l) => l.textContent?.trim() === rotulo)[n]?.control ??
      null) as C | null;
  const digitar = async (rotulo: string, valor: string, n = 0) => {
    const c = campo<HTMLInputElement | HTMLSelectElement>(rotulo, n)!;
    c.value = valor;
    c.dispatchEvent(new Event(c instanceof HTMLSelectElement ? "change" : "input"));
    await esperar();
  };
  const botao = (nome: string) =>
    Array.from(el.querySelectorAll("button")).find((b) => b.textContent?.trim() === nome)!;
  return { f, el, http, perguntar, campo, digitar, botao, remover: () => el.remove() };
}

describe("EventosPage", () => {
  const publicado = eventoExemplo({ publicadoEm: "2026-12-08T12:00:00.000Z" });

  it("o membro vê os eventos publicados, sem o atalho de criar", async () => {
    const { http, el, remover } = await montar(EventosPage, "MEMBRO");
    http.expectOne("/api/eventos").flush([publicado]);
    await esperar();
    const cartao = el.querySelector("app-cartao-evento a")!;
    expect(cartao.getAttribute("href")).toBe("/eventos/campeonato-de-pvp");
    expect(cartao.textContent).toContain("Publicado em 08/12/2026");
    expect(el.querySelector('[data-testid="eventos-novo"]')).toBeNull();
    remover();
  });

  it("o gestor vê o rascunho marcado e o atalho de criar", async () => {
    const { http, el, remover } = await montar(EventosPage, "GESTOR");
    http.expectOne("/api/eventos").flush([eventoExemplo()]);
    await esperar();
    expect(el.querySelector("ui-badge")?.textContent?.trim()).toBe("Rascunho");
    expect(el.querySelector('[data-testid="eventos-novo"]')?.getAttribute("href")).toBe(
      "/gestao/eventos/novo",
    );
    remover();
  });

  it("sem eventos, mostra o estado vazio; com erro, deixa tentar de novo", async () => {
    const { http, el, botao, remover } = await montar(EventosPage, "MEMBRO");
    http.expectOne("/api/eventos").flush({ message: "Falhou." }, { status: 500, statusText: "Erro" });
    await esperar();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain("Falhou.");
    botao("Tentar novamente").click();
    http.expectOne("/api/eventos").flush([]);
    await esperar();
    expect(el.textContent).toContain("Nenhum evento publicado ainda.");
    remover();
  });
});

describe("EventoPage", () => {
  it("monta os blocos, com um h1 só e no menu apenas as seções com atalho", async () => {
    const { http, el, remover } = await montar(EventoPage, "MEMBRO", { slug: "campeonato-de-pvp" });
    http
      .expectOne("/api/eventos/campeonato-de-pvp")
      .flush(eventoExemplo({ publicadoEm: "2026-12-08T12:00:00.000Z" }));
    await esperar();
    expect(Array.from(el.querySelectorAll("h1")).map((h) => h.textContent?.trim())).toEqual([
      "Campeonato de PvP",
    ]);
    const atalhos = Array.from(el.querySelectorAll(".atalhos button")).map((b) => b.textContent?.trim());
    expect(atalhos).toEqual(["Pontuação", "Mata-mata"]);
    expect(el.querySelector('[data-tipo="placar"] .resultado')?.getAttribute("data-tom")).toBe("positivo");
    expect(el.querySelectorAll('[data-tipo="placar"] .marcadores span').length).toBe(2);
    const chave = el.querySelector("app-chave-evento")!;
    expect(chave.textContent).toContain("Time A x Time D");
    expect(chave.querySelector("[role=group]")?.getAttribute("aria-label")).toContain("Time B contra Time C");
    expect(el.querySelector('[data-testid="evento-editar"]')).toBeNull();
    expect(el.querySelector("ui-aviso")).toBeNull();

    (el.querySelectorAll(".atalhos button")[1] as HTMLButtonElement).click();
    expect(document.activeElement?.textContent?.trim()).toBe("Chave do mata-mata");
    remover();
  });

  it("no rascunho, avisa que só a gestão vê e dá o atalho para editar", async () => {
    const evento = eventoExemplo();
    const { http, el, remover } = await montar(EventoPage, "GESTOR", { slug: evento.slug });
    http.expectOne(`/api/eventos/${evento.slug}`).flush(evento);
    await esperar();
    expect(el.querySelector("ui-aviso")?.textContent).toContain("Só a gestão vê");
    expect(el.querySelector('[data-testid="evento-editar"]')?.getAttribute("href")).toBe(
      `/gestao/eventos/${evento.id}`,
    );
    remover();
  });
});

describe("GestaoEventoPage", () => {
  it("sem título, aponta o campo e não envia; completo, cria o rascunho", async () => {
    const { f, http, el, campo, digitar, botao, remover } = await montar(GestaoEventoPage, "GESTOR");
    await esperar();
    expect(f.componentInstance.alterado()).toBeFalse();
    botao("Salvar rascunho").click();
    await esperar();
    const titulo = campo("Título")!;
    expect(titulo.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(titulo);
    http.expectNone("/api/gestao/eventos");

    await digitar("Título", " Torneio de Verão ");
    await digitar("Tipo de bloco", "chave");
    botao("Adicionar seção").click();
    await esperar();
    expect(el.querySelectorAll('[data-testid="evento-secao-0"] fieldset').length).toBe(4);
    await digitar("Título da seção", "Chave");
    for (let i = 0; i < 4; i++) await digitar("Time", `Time ${i + 1}`, i);
    expect(f.componentInstance.alterado()).toBeTrue();

    const navegar = spyOn(TestBed.inject(Router), "navigate").and.resolveTo(true);
    botao("Salvar rascunho").click();
    const pedido = http.expectOne({ method: "POST", url: "/api/gestao/eventos" });
    expect(pedido.request.body.titulo).toBe("Torneio de Verão");
    expect(pedido.request.body.publicado).toBeUndefined();
    expect(pedido.request.body.secoes[0].itens[3]).toEqual(itemExemplo({ titulo: "Time 4" }));
    pedido.flush(eventoExemplo({ id: "novo-id" }));
    await esperar();
    expect(navegar).toHaveBeenCalledWith(["/gestao/eventos", "novo-id"], { replaceUrl: true });
    expect(f.componentInstance.alterado()).toBeFalse();
    remover();
  });

  it("publica com a versão carregada e mantém o erro da API na tela, sem perder a edição", async () => {
    const evento = eventoExemplo();
    const { f, http, el, campo, digitar, botao, remover } = await montar(GestaoEventoPage, "GESTOR", {
      id: evento.id,
    });
    http.expectOne(`/api/gestao/eventos/${evento.id}`).flush(evento);
    await esperar();
    expect(el.querySelector('[data-testid="evento-situacao"]')?.textContent).toContain("Rascunho");

    await digitar("Resumo", "Texto novo.");
    botao("Salvar e publicar").click();
    const pedido = http.expectOne({ method: "PATCH", url: `/api/gestao/eventos/${evento.id}` });
    expect(pedido.request.body).toEqual(
      jasmine.objectContaining({ publicado: true, versao: evento.atualizadoEm, resumo: "Texto novo." }),
    );
    pedido.flush({ message: "Outra pessoa alterou este evento." }, { status: 409, statusText: "Conflict" });
    await esperar();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain("Outra pessoa alterou");
    expect(campo<HTMLTextAreaElement>("Resumo")?.value).toBe("Texto novo.");
    expect(f.componentInstance.alterado()).toBeTrue();
    remover();
  });

  it("a pré-visualização mostra a página com o que está no editor", async () => {
    const evento = eventoExemplo();
    const { http, el, digitar, botao, remover } = await montar(GestaoEventoPage, "GESTOR", { id: evento.id });
    http.expectOne(`/api/gestao/eventos/${evento.id}`).flush(evento);
    await esperar();
    await digitar("Título", "Título em edição");
    botao("Pré-visualizar").click();
    await esperar();
    expect(el.querySelector(".previa h2")?.textContent).toContain("Título em edição");
    expect(el.querySelector(".previa app-chave-evento")).not.toBeNull();
    remover();
  });

  it("excluir pede confirmação e volta para a lista", async () => {
    const evento = eventoExemplo();
    const { f, http, perguntar, botao, remover } = await montar(GestaoEventoPage, "GESTOR", {
      id: evento.id,
    });
    http.expectOne(`/api/gestao/eventos/${evento.id}`).flush(evento);
    await esperar();
    const navegar = spyOn(TestBed.inject(Router), "navigateByUrl").and.resolveTo(true);
    botao("Excluir evento").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledWith(jasmine.objectContaining({ confirmar: "Excluir evento" }));
    http.expectOne({ method: "DELETE", url: `/api/gestao/eventos/${evento.id}` }).flush(null);
    await esperar();
    expect(navegar).toHaveBeenCalledWith("/eventos");
    expect(f.componentInstance.alterado()).toBeFalse();
    remover();
  });
});
