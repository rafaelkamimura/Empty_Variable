import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { signal, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import type { Anuncio } from "../data/anuncios.modelos";
import type { UsuarioSistema } from "../data/usuarios.modelos";
import { AnunciosPage } from "./anuncios.page";
import { InicioPage } from "./inicio.page";
import { UsuariosPage } from "./usuarios.page";

const esperar = () => new Promise((r) => setTimeout(r));

const usuario = (p: Partial<UsuarioSistema> = {}): UsuarioSistema => ({
  id: "u2",
  discordUsername: "gil",
  globalName: "Gil",
  papel: "MEMBRO",
  ativo: true,
  ultimoLogin: null,
  jogador: null,
  papelFixo: false,
  ...p,
});

const anuncio = (p: Partial<Anuncio> = {}): Anuncio => ({
  id: "a1",
  titulo: "Pontos zerados",
  mensagem: "Os pontos foram refeitos.\nConfiram o saldo.",
  mencionarTodos: true,
  autor: "Naga",
  status: "ENTREGUE",
  motivoFalha: null,
  criadaEm: "2026-12-10T01:00:00.000Z",
  confirmadaEm: "2026-12-10T01:00:30.000Z",
  ...p,
});

function escrever(el: HTMLElement, seletor: string, valor: string): void {
  const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(seletor)!;
  campo.value = valor;
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}

function montar<T>(pagina: Type<T>, confirma = true) {
  const perguntar = jasmine.createSpy("perguntar").and.resolveTo(confirma);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopAnimations(),
      { provide: Confirmacao, useValue: { perguntar } },
      { provide: AuthService, useValue: { usuario: signal({ id: "eu" }) } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(pagina);
  f.autoDetectChanges();
  const el = f.nativeElement as HTMLElement;
  document.body.appendChild(el);
  return { http, el, perguntar };
}

describe("Administração: páginas", () => {
  afterEach(() =>
    document
      .querySelectorAll("app-admin-inicio-page, app-usuarios-page, app-anuncios-page")
      .forEach((e) => e.remove()),
  );

  it("início mostra os atalhos com alerta no que espera há tempo", async () => {
    const { http, el } = montar(InicioPage);
    const antiga = new Date(Date.now() - 3 * 86_400_000).toISOString();
    http.expectOne("/api/painel/admin").flush({
      comprasAEntregar: { quantidade: 2, maisAntiga: antiga },
      nebulasAEntregar: { quantidade: 0, maisAntiga: null },
      ofertasAAnalisar: { quantidade: 1, maisAntiga: new Date().toISOString() },
      itensSemConferencia: 4,
    });
    await esperar();
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('[data-testid="admin-resumo"] a'));
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/admin/compras",
      "/admin/nebula",
      "/admin/ofertas",
      "/admin/itens",
    ]);
    expect(links[0]!.textContent).toContain("Compras a entregar");
    expect(links[3]!.textContent).toContain("4");
  });

  describe("UsuariosPage", () => {
    const selectDe = (el: HTMLElement) =>
      el.querySelector<HTMLSelectElement>('[data-testid="admin-usuarios"] select')!;

    async function escolher(el: HTMLElement, papel: string) {
      const s = selectDe(el);
      s.value = papel;
      s.dispatchEvent(new Event("change"));
      await esperar();
    }

    it("conta por papel; admin do .env e o próprio usuário não têm select", async () => {
      const { http, el } = montar(UsuariosPage);
      http
        .expectOne("/api/usuarios")
        .flush([
          usuario(),
          usuario({ id: "eu", papel: "ADMIN" }),
          usuario({ id: "u3", papel: "ADMIN", papelFixo: true }),
        ]);
      await esperar();
      expect(el.querySelector('[data-testid="admin-contagem-papeis"]')!.textContent).toContain(
        "Administrador: 2",
      );
      expect(el.querySelectorAll('[data-testid="admin-usuarios"] select').length).toBe(1);
      expect(el.querySelector("label")!.textContent).toContain("Papel de gil");
    });

    it("troca para gestor sem perguntar", async () => {
      const { http, el, perguntar } = montar(UsuariosPage);
      http.expectOne("/api/usuarios").flush([usuario()]);
      await esperar();
      await escolher(el, "GESTOR");
      expect(perguntar).not.toHaveBeenCalled();
      const req = http.expectOne((r) => r.method === "PATCH" && r.url === "/api/usuarios/u2");
      expect(req.request.body).toEqual({ papel: "GESTOR" });
      req.flush({});
      await esperar();
      http.expectOne("/api/usuarios").flush([usuario({ papel: "GESTOR" })]);
    });

    it("dar ADMIN pede confirmação; recusar desfaz a escolha", async () => {
      const { http, el, perguntar } = montar(UsuariosPage, false);
      http.expectOne("/api/usuarios").flush([usuario()]);
      await esperar();
      await escolher(el, "ADMIN");
      expect(perguntar).toHaveBeenCalledWith(jasmine.objectContaining({ perigo: true }));
      http.expectNone("/api/usuarios/u2");
      expect(selectDe(el).value).toBe("MEMBRO");
    });
  });

  it("anúncios: lista os enviados com o desfecho e o motivo da falha", async () => {
    const { http, el } = montar(AnunciosPage);
    http.expectOne("/api/admin/anuncios").flush([
      anuncio(),
      anuncio({
        id: "a2",
        titulo: "Evento",
        status: "FALHOU",
        motivoFalha: "canal não encontrado",
        mencionarTodos: false,
      }),
    ]);
    await esperar();
    const itens = [...el.querySelectorAll('[data-testid="admin-anuncios"] li')].map(
      (li) => li.textContent ?? "",
    );
    expect(itens.length).toBe(2);
    expect(itens[0]).toContain("Pontos zerados");
    expect(itens[0]).toContain("Publicado");
    expect(itens[0]).toContain("Com @everyone");
    expect(itens[1]).toContain("Não publicado");
    expect(itens[1]).toContain("canal não encontrado");
    expect(itens[1]).toContain("Sem notificação");
  });

  it("anúncios: sem nenhum enviado, mostra o estado vazio", async () => {
    const { http, el } = montar(AnunciosPage);
    http.expectOne("/api/admin/anuncios").flush([]);
    await esperar();
    expect(el.textContent).toContain("Nenhum anúncio enviado ainda.");
  });

  it("anúncios: formulário vazio mostra as pendências e não envia", async () => {
    const { http, el, perguntar } = montar(AnunciosPage);
    http.expectOne("/api/admin/anuncios").flush([]);
    await esperar();
    [...el.querySelectorAll("button")].find((b) => b.textContent?.includes("Novo anúncio"))!.click();
    await esperar();
    document
      .querySelector<HTMLFormElement>("app-formulario-anuncio form")!
      .dispatchEvent(new Event("submit"));
    await esperar();
    expect(document.querySelector("app-formulario-anuncio")!.textContent).toContain("Escreva o título");
    expect(document.querySelector("app-formulario-anuncio")!.textContent).toContain("Escreva a mensagem");
    expect(perguntar).not.toHaveBeenCalled();
    http.expectNone("/api/admin/anuncios");
  });

  it("anúncios: publicar pede confirmação, envia e recarrega a lista", async () => {
    const { http, el, perguntar } = montar(AnunciosPage);
    http.expectOne("/api/admin/anuncios").flush([]);
    await esperar();
    [...el.querySelectorAll("button")].find((b) => b.textContent?.includes("Novo anúncio"))!.click();
    await esperar();
    const formulario = document.querySelector<HTMLElement>("app-formulario-anuncio")!;
    escrever(formulario, "input[data-campo]", " Pontos zerados ");
    escrever(formulario, "textarea", "Os pontos foram refeitos.");
    formulario.querySelector<HTMLInputElement>('[data-testid="anuncio-mencionar-todos"]')!.click();
    formulario.querySelector("form")!.dispatchEvent(new Event("submit"));
    await esperar();
    expect(perguntar).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({
        titulo: 'Publicar "Pontos zerados" no Discord?',
        confirmar: "Publicar anúncio",
      }),
    );
    expect(perguntar.calls.mostRecent().args[0].descricao).toContain("@everyone");
    const envio = http.expectOne({ method: "POST", url: "/api/admin/anuncios" });
    expect(envio.request.body).toEqual({
      titulo: "Pontos zerados",
      mensagem: "Os pontos foram refeitos.",
      mencionarTodos: true,
    });
    envio.flush({ id: "a1" });
    await esperar();
    http.expectOne({ method: "GET", url: "/api/admin/anuncios" }).flush([anuncio({ status: "PENDENTE" })]);
    await esperar();
    expect(el.querySelector('[data-testid="admin-anuncios"]')!.textContent).toContain("Na fila");
    expect(document.querySelector("app-formulario-anuncio")).toBeNull();
  });

  it("anúncios: desistir na confirmação não envia nada", async () => {
    const { http, el } = montar(AnunciosPage, false);
    http.expectOne("/api/admin/anuncios").flush([]);
    await esperar();
    [...el.querySelectorAll("button")].find((b) => b.textContent?.includes("Novo anúncio"))!.click();
    await esperar();
    const formulario = document.querySelector<HTMLElement>("app-formulario-anuncio")!;
    escrever(formulario, "input[data-campo]", "Pontos zerados");
    escrever(formulario, "textarea", "Os pontos foram refeitos.");
    formulario.querySelector("form")!.dispatchEvent(new Event("submit"));
    await esperar();
    http.expectNone({ method: "POST", url: "/api/admin/anuncios" });
    expect(document.querySelector("app-formulario-anuncio")).not.toBeNull();
  });
});
