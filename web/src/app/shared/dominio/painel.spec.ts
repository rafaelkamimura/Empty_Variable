import { atrasada, esperaDe } from "./painel";

const DIA = 86_400_000;
const agora = Date.parse("2026-11-16T12:00:00Z");
const ha = (dias: number) => new Date(agora - dias * DIA).toISOString();

describe("pendências dos painéis (paineis §4)", () => {
  it("espera e atraso das pendências", () => {
    expect(esperaDe({ quantidade: 0, maisAntiga: null }, agora)).toBe("Nada pendente");
    expect(esperaDe({ quantidade: 2, maisAntiga: ha(0.2) }, agora)).toBe("A mais antiga é de hoje");
    expect(esperaDe({ quantidade: 1, maisAntiga: ha(1.5) }, agora)).toBe("Esperando há 1 dia");
    expect(esperaDe({ quantidade: 3, maisAntiga: ha(4) }, agora)).toBe("Esperando há 4 dias");
    expect(atrasada({ quantidade: 1, maisAntiga: ha(1.9) }, agora)).toBe(false);
    expect(atrasada({ quantidade: 1, maisAntiga: ha(2) }, agora)).toBe(true);
  });
});
