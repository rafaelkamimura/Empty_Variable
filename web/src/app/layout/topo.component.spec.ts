import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import type { UsuarioMe } from "../core/usuario";
import { TopoComponent } from "./topo.component";

const usuario = (jogador: boolean): UsuarioMe => ({
  id: "u1",
  discordUsername: "ana",
  globalName: "Ana",
  avatarUrl: null,
  papel: "MEMBRO",
  jogador: jogador ? ({ id: "j1", apelido: "Ana" } as UsuarioMe["jogador"]) : null,
  vinculoPendente: false,
});

describe("TopoComponent", () => {
  function montar() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideNoopAnimations()] });
    const f = TestBed.createComponent(TopoComponent);
    return { f, el: f.nativeElement as HTMLElement };
  }

  it("saldo em pt-BR para quem tem vínculo; 'Sem vínculo' para quem não tem", () => {
    const { f, el } = montar();
    f.componentRef.setInput("usuario", usuario(true));
    f.componentRef.setInput("saldo", 1234);
    f.detectChanges();
    expect(el.querySelector("[data-testid=saldo-topo]")?.textContent).toContain("1.234 pts");
    expect(el.querySelector("[aria-label='Menu do perfil']")?.textContent?.trim()).toBe("A");
    expect(el.querySelector("a[aria-label='Empty Variable, início']")).not.toBeNull();

    f.componentRef.setInput("usuario", usuario(false));
    f.detectChanges();
    expect(el.querySelector("[data-testid=saldo-topo]")?.textContent).toContain("Sem vínculo");
  });

  it("é noturno e tem um botão de tema, ao lado do perfil, com os três temas e o atual marcado", async () => {
    const { f, el } = montar();
    f.componentRef.setInput("usuario", usuario(true));
    f.componentRef.setInput("tema", "claro");
    f.detectChanges();
    expect(el.hasAttribute("data-noite")).toBeTrue();
    const escolhas: string[] = [];
    f.componentInstance.temaChange.subscribe((t) => escolhas.push(t));
    const botao = el.querySelector<HTMLButtonElement>("[data-testid=topo-tema]")!;
    expect(botao.getAttribute("aria-label")).toBe("Tema: Claro");
    const botoesDoTopo = Array.from(el.querySelectorAll(".topo > button")).map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(botoesDoTopo).toEqual(["Tema: Claro", "Menu do perfil"]);
    botao.click();
    f.detectChanges();
    await f.whenStable();
    const radios = Array.from(document.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]"));
    expect(radios.map((r) => r.textContent?.trim())).toEqual(["Escuro", "Claro", "Automático (do sistema)"]);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    radios[2]!.click();
    expect(escolhas).toEqual(["automatico"]);
  });
});
