import { TestBed } from "@angular/core/testing";
import { CONFIG_V1 } from "@betel/scoring";
import { type RegraPo, REGRA_PO_NOVA } from "../data/previa-po";
import { catPo, runDeAceitacao } from "../data/previa-po.spec";
import { calcularPrevia } from "../data/previa-run";
import type { RascunhoRun } from "../data/runs.modelos";
import { PreviaRunComponent } from "./previa-run.component";

/** Monta a revisão como a página faz: as decisões voltam para o rascunho e a prévia é refeita. */
function montar(inicial: RascunhoRun, regra: RegraPo = REGRA_PO_NOVA) {
  const f = TestBed.createComponent(PreviaRunComponent);
  let r = inicial;
  const mostrar = () => {
    f.componentRef.setInput("previa", calcularPrevia(r, CONFIG_V1, catPo, regra));
    f.componentRef.setInput("resumo", "resumo");
    f.componentRef.setInput("destinoDiferenca", r.destinoDiferencaPo ?? null);
    f.componentRef.setInput("gerarCreditoPo", r.gerarCreditoPo ?? false);
    f.detectChanges();
  };
  f.componentInstance.mudar.subscribe((parte) => {
    r = { ...r, ...parte };
    mostrar();
  });
  mostrar();
  const el = f.nativeElement as HTMLElement;
  return { el, texto: (id: string) => el.querySelector(`[data-testid='${id}']`)?.textContent ?? "" };
}

describe("Revisão com os créditos dos pós (D64)", () => {
  it("mostra participação e créditos em colunas próprias, por personagem e por conta", () => {
    const { el, texto } = montar(runDeAceitacao());
    const colunas = (id: string) =>
      Array.from(el.querySelectorAll(`[data-testid='${id}'] th`)).map((th) => th.textContent?.trim());
    expect(colunas("runs-previa")).toContain("Participação");
    expect(colunas("runs-previa")).toContain("Créditos dos pós");
    expect(colunas("runs-ganho-por-jogador")).toEqual([
      "Conta",
      "Personagens",
      "Participação",
      "Créditos dos pós",
    ]);
    const primeira = el.querySelector("[data-testid='runs-ganho-por-jogador'] tbody tr");
    expect(Array.from(primeira!.children).map((td) => td.textContent?.trim())).toEqual([
      "mesugaki_uohhh",
      "Nanatty, Amilyn",
      "525 pts",
      "20.100 pts",
    ]);
    expect(texto("runs-total-contas")).toContain("11 contas");
    expect(texto("runs-total-contas")).toContain("3.600 pts");
    expect(texto("runs-total-contas")).toContain("144.600 pts");
  });

  it("diferença: sinaliza quanto sobra e some o pedido depois da escolha", () => {
    const base = runDeAceitacao();
    const { el, texto } = montar({
      ...base,
      participantes: base.participantes.slice(0, 7).map((p) => ({ ...p, classeId: "c-3" })),
      drops: [{ chave: "sta", itemId: "sta", quantidade: 10 }],
    });
    expect(texto("runs-po-diferenca")).toContain("Sobram 6 pts");
    const select = el.querySelector<HTMLSelectElement>("app-previa-po select")!;
    select.value = "p-nag_wa";
    select.dispatchEvent(new Event("change"));
    expect(texto("runs-po-diferenca")).toContain("vai para o personagem escolhido");
    expect(select.value).toBe("p-nag_wa");
    expect(texto("runs-total-contas")).toContain("1.000 pts");
  });

  it("run de antes da regra: só mostra créditos depois que o gestor pede", () => {
    const { el, texto } = montar(runDeAceitacao(), { precosGravados: new Map(), antesDaRegra: true });
    expect(texto("runs-total-contas")).toContain("créditos dos pós 0 pts");
    el.querySelector<HTMLButtonElement>("[data-testid='runs-po-antes-da-regra'] button")!.click();
    expect(texto("runs-total-contas")).toContain("144.600 pts");
  });
});
