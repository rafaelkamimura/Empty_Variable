import { formatarData, mesesEntre, siteDe } from "./formato";

describe("Formato do Radar", () => {
  it("escreve a data completa e a que só tem o mês", () => {
    expect(formatarData("2026-10-29")).toBe("29/10/2026");
    expect(formatarData("2022-07")).toBe("07/2022");
  });

  it("não inventa data quando não há", () => {
    expect([formatarData(null), formatarData(undefined), formatarData(""), formatarData("2027")]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it("conta os meses entre duas datas, também para trás", () => {
    expect(mesesEntre("2020-01-15", "2022-03-08")).toBe(26);
    expect(mesesEntre("2021-05", "2023-10")).toBe(29);
    expect(mesesEntre("2022-03-08", "2020-01-15")).toBe(-26);
    expect(mesesEntre("2022-03-08", null)).toBeNull();
  });

  it("mostra o site da fonte, sem o www", () => {
    expect(siteDe("https://www.example.com/aviso?id=1")).toBe("example.com");
    expect(siteDe("não é endereço")).toBe("");
  });
});
