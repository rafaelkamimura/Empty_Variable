import {
  campoClasse,
  campoJogador,
  corpoApelido,
  corpoNovaClasse,
  corpoNovoJogador,
  nomeDiscord,
  nomesDosPersonagens,
  pendenciasClasse,
  pendenciasJogador,
  pendenciasPersonagem,
  pendenciasRejeicao,
} from "./cadastros.modelos";

describe("cadastros da gestão (US-01, D12)", () => {
  it("classe: nome oficial obrigatório; apelido vazio não vai e, na edição, remove", () => {
    expect(pendenciasClasse({ nomeOficial: " A ", apelidoGrupo: "" }).map((p) => p.campo)).toEqual([
      campoClasse.nome,
    ]);
    expect(corpoNovaClasse({ nomeOficial: " Arcano ", apelidoGrupo: " " })).toEqual({
      nomeOficial: "Arcano",
    });
    expect(corpoNovaClasse({ nomeOficial: "Arcano", apelidoGrupo: " Magus " })).toEqual({
      nomeOficial: "Arcano",
      apelidoGrupo: "Magus",
    });
    expect(corpoApelido("  ")).toEqual({ apelidoGrupo: null });
  });

  it("jogador: apelido de 2 a 32, personagens separados por vírgula e sem repetição", () => {
    expect(nomesDosPersonagens(" Lia-MTK, , Lia-AB ")).toEqual(["Lia-MTK", "Lia-AB"]);
    expect(pendenciasJogador({ apelido: "L", personagens: "" }).map((p) => p.campo)).toEqual([
      campoJogador.apelido,
    ]);
    expect(pendenciasJogador({ apelido: "Lia", personagens: "A, a" }).map((p) => p.campo)).toEqual([
      campoJogador.personagens,
    ]);
    expect(corpoNovoJogador({ apelido: " Lia ", personagens: "Lia-MTK" })).toEqual({
      apelido: "Lia",
      personagens: ["Lia-MTK"],
    });
  });

  it("personagem e motivo da rejeição têm tamanho mínimo; o Discord mostra o nome de exibição", () => {
    expect(pendenciasPersonagem("A").length).toBe(1);
    expect(pendenciasPersonagem("Lia-MTK")).toEqual([]);
    expect(pendenciasRejeicao(" ok ").length).toBe(1);
    expect(pendenciasRejeicao("Não é do grupo")).toEqual([]);
    expect(nomeDiscord({ discordUsername: "lia", globalName: null })).toBe("lia");
    expect(nomeDiscord({ discordUsername: "lia", globalName: "Lia" })).toBe("Lia");
  });
});
