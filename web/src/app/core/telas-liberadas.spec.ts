import { computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { AppComponent } from "../app.component";
import { routes } from "../app.routes";
import { AuthService } from "./auth.service";
import type { UsuarioMe } from "./usuario";
import { SaldoService } from "./saldo.service";
import { telaLiberada } from "./telas-liberadas";

describe("Telas liberadas", () => {
  const liberadas = routes.map((r) => r.path);

  it("libera a revisão dos rascunhos de run: lista, assistente e detalhe", () => {
    expect(liberadas).toEqual(
      jasmine.arrayContaining(["gestao/runs", "gestao/runs/nova", "gestao/runs/:id"]),
    );
  });

  it("libera o Diário de farm (D48)", () => {
    expect(liberadas).toContain("farm");
    expect(telaLiberada("/farm")).toBeTrue();
  });

  it("libera a simulação de dano (D57)", () => {
    expect(liberadas).toContain("simulador");
    expect(telaLiberada("/simulador?personagem=abc")).toBeTrue();
    expect(telaLiberada("/simulador/estimativa")).toBeTrue();
  });

  it("libera todas as telas do Radar (D65)", () => {
    expect(liberadas.filter((path) => path?.startsWith("radar"))).toHaveSize(12);
    expect(telaLiberada("/radar?modo=lista")).toBeTrue();
    expect(telaLiberada("/radar/conteudos/episodio-20-o-imortal")).toBeTrue();
  });

  it("libera o download do loot filter", () => {
    expect(liberadas).toContain("lootfilter");
    expect(telaLiberada("/lootfilter")).toBeTrue();
  });

  it("libera as instâncias (lista e detalhe) e os usuários e papéis (D38)", () => {
    expect(liberadas).toEqual(
      jasmine.arrayContaining(["gestao/instancias", "gestao/instancias/:id", "admin/usuarios"]),
    );
    expect(telaLiberada("/gestao/instancias/nova")).toBeTrue();
    expect(telaLiberada("/admin/usuarios")).toBeTrue();
  });

  it("mantém de fora a correção de run e as demais telas de gestão", () => {
    for (const path of [
      "gestao",
      "gestao/runs/:id/corrigir",
      "gestao/saldos",
      "gestao/jogadores",
      "gestao/classes",
      "gestao/parametros",
      "gestao/receitas",
      "admin/runs/:id",
      "me",
    ]) {
      expect(liberadas).withContext(path).not.toContain(path);
    }
  });

  it("telaLiberada reconhece parâmetros e ignora a rota coringa", () => {
    expect(telaLiberada("/gestao/runs")).toBeTrue();
    expect(telaLiberada("/gestao/runs/nova?rascunho=abc")).toBeTrue();
    expect(telaLiberada("/gestao/runs/0b8e6a1c-0000-4000-8000-000000000000")).toBeTrue();
    expect(telaLiberada("/gestao/runs/0b8e6a1c/corrigir")).toBeFalse();
    expect(telaLiberada("/gestao/jogadores")).toBeFalse();
    expect(telaLiberada("/qualquer/coisa")).toBeFalse();
  });
});

describe("Menu do perfil", () => {
  function montar(papel: UsuarioMe["papel"]): HTMLElement {
    const usuario = signal<UsuarioMe | null>({
      id: "u1",
      discordUsername: "gestora",
      globalName: null,
      avatarUrl: null,
      papel,
      jogador: null,
      vinculoPendente: false,
    });
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: AuthService,
          useValue: {
            usuario,
            ehAdmin: computed(() => usuario()?.papel === "ADMIN"),
            ehGestor: computed(() => usuario()?.papel !== "MEMBRO"),
          },
        },
        { provide: SaldoService, useValue: { saldo: signal(null), limpar: () => undefined } },
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>("[aria-label='Menu do perfil']")
      ?.click();
    fixture.detectChanges();
    return document.body;
  }

  afterEach(() => {
    document.querySelectorAll(".cdk-overlay-container").forEach((e) => e.remove());
  });

  it("o gestor chega à lista de runs pelo menu", () => {
    const corpo = montar("GESTOR");
    const link = corpo.querySelector<HTMLAnchorElement>('a[href="/gestao/runs"]');
    expect(link?.textContent).toContain("Runs");
  });

  it("o membro não vê o item Runs", () => {
    expect(montar("MEMBRO").querySelector('a[href="/gestao/runs"]')).toBeNull();
  });

  it("o admin chega às instâncias e aos usuários e papéis pelo menu", () => {
    const corpo = montar("ADMIN");
    expect(corpo.querySelector('a[href="/gestao/instancias"]')?.textContent).toContain("Instâncias");
    expect(corpo.querySelector('a[href="/admin/usuarios"]')?.textContent).toContain("Usuários e papéis");
  });

  it("o gestor cria instâncias, mas não vê os usuários e papéis", () => {
    const corpo = montar("GESTOR");
    expect(corpo.querySelector('a[href="/gestao/instancias"]')).not.toBeNull();
    expect(corpo.querySelector('a[href="/admin/usuarios"]')).toBeNull();
  });

  it("o membro não vê instâncias nem usuários e papéis", () => {
    const corpo = montar("MEMBRO");
    expect(corpo.querySelector('a[href="/gestao/instancias"]')).toBeNull();
    expect(corpo.querySelector('a[href="/admin/usuarios"]')).toBeNull();
  });

  it("o membro chega ao Radar pelo menu principal", () => {
    montar("MEMBRO");
    const menu = document.querySelector('nav[aria-label="Menu principal"]');
    expect(menu?.querySelector('a[href="/radar"]')?.textContent).toContain("Radar LATAM");
  });
});
