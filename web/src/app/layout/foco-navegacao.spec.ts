import { ChangeDetectionStrategy, Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router, RouterOutlet } from "@angular/router";
import { caminhoDe, focarTitulo, focarTituloAoNavegar } from "./foco-navegacao";

@Component({ changeDetection: ChangeDetectionStrategy.OnPush, template: `<h1>Loja</h1>` })
class LojaFalsaPage {}

@Component({ changeDetection: ChangeDetectionStrategy.OnPush, template: `<h1>Farm</h1>` })
class FarmFalsoPage {}

@Component({
  selector: "app-raiz-teste",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<button type="button">fora</button>
    <main><router-outlet /></main>`,
})
class RaizFalsaComponent {
  constructor() {
    focarTituloAoNavegar();
  }
}

const esperar = () => new Promise((r) => setTimeout(r));

describe("foco ao navegar (§7)", () => {
  it("caminho ignora query e fragmento", () => {
    expect(caminhoDe("/loja?categoria=CARTA")).toBe("/loja");
    expect(caminhoDe("/farm#topo")).toBe("/farm");
    expect(caminhoDe("/")).toBe("/");
  });

  it("focarTitulo dá tabindex -1 ao h1 e o foca; sem h1, foca o main", () => {
    const raiz = document.createElement("div");
    raiz.innerHTML = "<main><h1>Título</h1></main>";
    document.body.appendChild(raiz);
    focarTitulo(document);
    const h1 = raiz.querySelector("h1")!;
    expect(document.activeElement).toBe(h1);
    expect(h1.getAttribute("tabindex")).toBe("-1");
    h1.remove();
    focarTitulo(document);
    expect(document.activeElement).toBe(raiz.querySelector("main"));
    raiz.remove();
  });

  describe("com o router", () => {
    let el: HTMLElement;
    let router: Router;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([
            { path: "loja", component: LojaFalsaPage },
            { path: "farm", component: FarmFalsoPage },
          ]),
        ],
      });
      const f = TestBed.createComponent(RaizFalsaComponent);
      f.autoDetectChanges();
      el = f.nativeElement as HTMLElement;
      document.body.appendChild(el);
      router = TestBed.inject(Router);
      await router.navigateByUrl("/loja");
      await esperar();
    });
    afterEach(() => el.remove());

    it("a primeira navegação não mexe no foco", () => {
      expect(document.activeElement?.tagName).not.toBe("H1");
    });

    it("trocar de página foca o h1 da nova", async () => {
      await router.navigateByUrl("/farm");
      await esperar();
      expect(document.activeElement?.textContent).toBe("Farm");
    });

    it("mudar só a query não tira o foco de onde está", async () => {
      const botao = el.querySelector("button")!;
      botao.focus();
      await router.navigateByUrl("/loja?categoria=CARTA");
      await esperar();
      expect(document.activeElement).toBe(botao);
    });
  });
});
