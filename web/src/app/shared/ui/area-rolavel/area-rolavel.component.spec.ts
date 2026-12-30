import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AreaRolavelComponent } from "./area-rolavel.component";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AreaRolavelComponent],
  template: `
    <div style="width: 300px">
      <ui-area-rolavel rotulo="Chances por slot">
        <div [style.width.px]="largura()">
          conteúdo <span class="sr-only" style="margin-left: 700px">só para leitor de tela</span>
        </div>
      </ui-area-rolavel>
    </div>
  `,
})
class TesteComponent {
  readonly largura = signal(900);
}

/** O ResizeObserver responde depois do próximo quadro. */
const quadros = () => new Promise((r) => setTimeout(r, 60));

describe("AreaRolavelComponent", () => {
  async function montar() {
    const f = TestBed.createComponent(TesteComponent);
    f.autoDetectChanges();
    document.body.appendChild(f.nativeElement as HTMLElement);
    await quadros();
    const el = f.nativeElement as HTMLElement;
    return { f, el, area: () => el.querySelector<HTMLElement>(".area") };
  }

  it("com conteúdo largo, rola por dentro, entra no Tab e diz o nome da área", async () => {
    const { el, area } = await montar();
    expect(area()?.getAttribute("tabindex")).toBe("0");
    expect(area()?.getAttribute("role")).toBe("region");
    expect(area()?.getAttribute("aria-label")).toBe("Chances por slot");
    expect(el.querySelector(".dica")?.textContent).toContain("Role para o lado");
    expect(area()?.clientWidth).toBeLessThanOrEqual(300);
  });

  it("texto só para leitor de tela, no fim do conteúdo largo, não faz a página rolar", async () => {
    const { el, area } = await montar();
    const escondido = el.querySelector<HTMLElement>(".sr-only");
    expect(getComputedStyle(escondido as HTMLElement).position).toBe("absolute");
    expect(escondido?.offsetParent).toBe(area());
  });

  it("quando tudo cabe, não vira uma parada a mais no Tab", async () => {
    const { f, el, area } = await montar();
    f.componentInstance.largura.set(100);
    await quadros();
    expect(area()?.hasAttribute("tabindex")).toBeFalse();
    expect(area()?.hasAttribute("role")).toBeFalse();
    expect(el.querySelector(".dica")).toBeNull();
  });
});
