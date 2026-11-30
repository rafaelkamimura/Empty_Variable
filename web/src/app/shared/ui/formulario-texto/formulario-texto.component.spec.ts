import { TestBed } from "@angular/core/testing";
import type { Pendencia } from "../../utils/pendencias";
import { FormularioTextoComponent } from "./formulario-texto.component";

const esperar = () => new Promise((r) => setTimeout(r));

describe("FormularioTextoComponent", () => {
  it("mostra o erro da regra no campo, com foco; válido, envia o texto sem espaços nas pontas", async () => {
    const f = TestBed.createComponent(FormularioTextoComponent);
    f.componentRef.setInput("rotulo", "Motivo");
    f.componentRef.setInput("campo", "motivo");
    f.componentRef.setInput("acao", "Rejeitar");
    f.componentRef.setInput("pendencias", (t: string): Pendencia[] =>
      t.trim().length < 3 ? [{ campo: "motivo", mensagem: "Curto demais." }] : [],
    );
    const enviados: string[] = [];
    f.componentInstance.enviar.subscribe((t) => enviados.push(t));
    f.autoDetectChanges();
    const el = f.nativeElement as HTMLElement;
    document.body.appendChild(el);
    const campo = el.querySelector("input")!;
    el.querySelector("button")!.click();
    await esperar();
    expect(campo.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(campo);
    expect(enviados).toEqual([]);
    campo.value = "  Não é do grupo ";
    campo.dispatchEvent(new Event("input"));
    el.querySelector("button")!.click();
    expect(enviados).toEqual(["Não é do grupo"]);
    el.remove();
  });
});
