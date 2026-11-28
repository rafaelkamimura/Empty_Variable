import { ChangeDetectionStrategy, Component, ElementRef, inject, Injector, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Pendencia } from "../../utils/pendencias";
import { ValidacaoFormulario } from "./validacao-formulario";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<input data-campo="a" id="a" /><input data-campo="b" id="b" />`,
})
class FormularioComponent {
  readonly pend = signal<readonly Pendencia[]>([]);
  readonly validacao = new ValidacaoFormulario(this.pend);
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly injector = inject(Injector);
}

describe("ValidacaoFormulario", () => {
  it("mostra o erro só depois de sair do campo ou de tentar enviar, e foca o primeiro inválido", async () => {
    const f = TestBed.createComponent(FormularioComponent);
    document.body.appendChild(f.nativeElement);
    f.autoDetectChanges();
    const c = f.componentInstance;
    c.pend.set([
      { campo: "b", mensagem: "Preencha B." },
      { campo: "a", mensagem: "Preencha A." },
    ]);
    expect(c.validacao.erros().size).toBe(0);

    const a = f.nativeElement.querySelector("#a") as HTMLInputElement;
    c.validacao.sair({ target: a } as unknown as FocusEvent);
    expect([...c.validacao.erros().keys()]).toEqual(["a"]);

    expect(c.validacao.enviar(c.host, c.injector)).toBe(false);
    await new Promise((r) => setTimeout(r));
    expect(c.validacao.erros().get("b")).toBe("Preencha B.");
    expect(document.activeElement?.id).toBe("b");

    c.validacao.limpar();
    expect(c.validacao.erros().size).toBe(0);
    c.pend.set([]);
    expect(c.validacao.enviar(c.host, c.injector)).toBe(true);
    f.nativeElement.remove();
  });
});
