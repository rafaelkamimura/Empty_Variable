// Instância de exemplo da gestão, só para os specs.
import type { Instancia } from "../../../shared/dominio/instancias";

export const instanciaExemplo = (parcial: Partial<Instancia> = {}): Instancia => ({
  id: "i1",
  nome: "Cripta",
  codigo: null,
  ativa: false,
  nivelMinimo: 100,
  retorno: "SEMANAL",
  modo: "GRUPO",
  dificuldade: null,
  requisito: null,
  premiacao: null,
  vigente: {
    id: "v1",
    versao: 1,
    vigenteDesde: "2026-11-01T12:00:00.000Z",
    criadaPor: null,
    encontros: [{ id: "e1", nome: "Guardião", codigo: null, multiplicadorCentesimos: 120 }],
    funcoes: [
      {
        id: "f1",
        nome: "Tanque",
        rank: 4,
        padrao: true,
        classe: { id: "c1", nomeOficial: "Mestre Taekwon", apelidoGrupo: "MTK", ativa: true },
      },
      {
        id: "f2",
        nome: "Suporte",
        rank: 3,
        padrao: false,
        classe: { id: "c2", nomeOficial: "Arcebispo", apelidoGrupo: null, ativa: true },
      },
    ],
  },
  ...parcial,
});
