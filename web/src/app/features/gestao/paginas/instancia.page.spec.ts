import { instanciaExemplo } from "../data/instancia.fixture";
import { esperar, montar } from "./montar-pagina.spec";
import { InstanciaPage } from "./instancia.page";

const CLASSES = [
  { id: "c1", nomeOficial: "Mestre Taekwon", apelidoGrupo: "MTK", ativa: true, funcoes: [] },
  { id: "c2", nomeOficial: "Arcebispo", apelidoGrupo: null, ativa: true, funcoes: [] },
];

describe("InstanciaPage (D44 a D46)", () => {
  async function abrir() {
    const m = montar(InstanciaPage, { id: "i1" });
    await esperar();
    m.http.expectOne("/api/instancias/i1").flush(instanciaExemplo());
    m.http.expectOne("/api/instancias/i1/versoes").flush([
      {
        id: "v1",
        versao: 1,
        vigenteDesde: "2026-11-01T12:00:00.000Z",
        criadaPor: null,
        runs: 3,
        encontros: [{ nome: "Guardião", multiplicadorCentesimos: 120 }],
        funcoes: [],
      },
    ]);
    m.http.expectOne((r) => r.url === "/api/classes").flush(CLASSES);
    await esperar();
    return m;
  }

  it("mostra a situação, a prévia do rank 5 e as classes sem função padrão", async () => {
    const { el, remover } = await abrir();
    expect(el.querySelector("h1")?.textContent).toContain("Cripta");
    expect(el.querySelector("ui-badge")?.textContent?.trim()).toBe("Inativa");
    expect(el.querySelector('[data-testid="gestao-encontros"]')?.textContent).toContain("360 pts");
    remover();
  });

  it("a versão nova aponta os erros nos campos, pede confirmação e envia a tabela inteira", async () => {
    const { http, perguntar, campo, digitar, botao, remover } = await abrir();
    botao("Nova versão").click();
    await esperar();
    expect(campo("Função", 0)?.value).toBe("Tanque");

    botao("Adicionar função").click();
    await esperar();
    expect(document.activeElement).toBe(campo("Classe", 2));
    botao("Criar versão v2").click();
    await esperar();
    const nome = campo("Função", 2)!;
    expect(nome.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(nome);
    expect(perguntar).not.toHaveBeenCalled();

    await digitar("Função", "DPS", 2);
    await digitar("Rank", "2", 2);
    perguntar.and.resolveTo(false);
    botao("Criar versão v2").click();
    await esperar();
    expect(perguntar).toHaveBeenCalledTimes(1);
    http.expectNone("/api/instancias/i1/versoes");

    perguntar.and.resolveTo(true);
    botao("Criar versão v2").click();
    await esperar();
    const pedido = http.expectOne((r) => r.url === "/api/instancias/i1/versoes" && r.method === "POST");
    expect(pedido.request.body).toEqual({
      encontros: [{ nome: "Guardião", multiplicadorCentesimos: 120 }],
      funcoes: [
        { classeId: "c1", nome: "Tanque", rank: 4, padrao: true },
        { classeId: "c2", nome: "Suporte", rank: 3, padrao: false },
        { classeId: "c1", nome: "DPS", rank: 2, padrao: false },
      ],
    });
    remover();
  });
});
