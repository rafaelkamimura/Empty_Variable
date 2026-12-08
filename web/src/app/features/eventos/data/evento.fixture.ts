// Evento de exemplo dos specs (um bloco de cada jeito: com tom, sem atalho e a chave).
import type { ConteudoEvento, Evento } from "./eventos.modelos";

export const itemExemplo = (campos: Partial<ConteudoEvento["secoes"][number]["itens"][number]>) => ({
  titulo: "",
  texto: "",
  lista: [],
  destaque: "",
  tom: "" as const,
  ...campos,
});

export const conteudoExemplo: ConteudoEvento = {
  titulo: "Campeonato de PvP",
  chamada: "Clã Empty Variable",
  resumo: "Equipes 3x3.",
  rodape: "Regulamento preliminar",
  destaques: [{ valor: "12", rotulo: "jogadores" }],
  secoes: [
    {
      tipo: "placar",
      titulo: "Pontuação individual",
      atalho: "Pontuação",
      introducao: "",
      itens: [itemExemplo({ titulo: "Vitória", destaque: "2 x 0", lista: ["+3", "+3"], tom: "positivo" })],
      notas: ["Máximo de 12 pontos."],
    },
    {
      tipo: "lista",
      titulo: "Regras do pick/ban",
      atalho: "",
      introducao: "",
      itens: [itemExemplo({ texto: "Sem repetir classe." })],
      notas: [],
    },
    {
      tipo: "chave",
      titulo: "Chave do mata-mata",
      atalho: "Mata-mata",
      introducao: "",
      itens: ["Time A", "Time D", "Time B", "Time C"].map((titulo) =>
        itemExemplo({ titulo, texto: "1º · 8º" }),
      ),
      notas: [],
    },
  ],
};

export const eventoExemplo = (parte: Partial<Evento> = {}): Evento => ({
  ...conteudoExemplo,
  id: "0b0e7c9e-1111-4222-8333-444455556666",
  slug: "campeonato-de-pvp",
  publicadoEm: null,
  atualizadoEm: "2026-12-08T12:00:00.000Z",
  ...parte,
});
