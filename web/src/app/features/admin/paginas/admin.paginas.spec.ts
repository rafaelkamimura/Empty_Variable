import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { signal, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { AuthService } from "../../../core/auth.service";
import { Confirmacao } from "../../../core/confirmacao";
import type { UsuarioSistema } from "../data/usuarios.modelos";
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
    document.querySelectorAll("app-admin-inicio-page, app-usuarios-page").forEach((e) => e.remove()),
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
});
