// Dados de exemplo da estimativa (D57, D59), só para os specs.
import type { AtributosBuild, ItemEquipamento } from "../../../shared/dominio/build";
import type { SituacaoVinculo } from "../../../shared/dominio/vinculo";
import type { RespostaBuild } from "./estimativa.modelos";
import type { AlvosSimulacao, MonstroAlvo } from "./simulador.modelos";

export const ARMA: ItemEquipamento = {
  id: 600020,
  nome: "Espada de Duas Mãos",
  refino: 12,
  grau: "A",
  cartas: [
    { id: 4608, nome: "Carta Cavaleiro Branco" },
    { id: 4625, nome: null },
  ],
  encantamentos: [{ id: 4700, nome: "FOR+1" }],
};

export const ATRIBUTOS: AtributosBuild = {
  nivelClasse: 55,
  base: { str: 130, agi: 90, dex: 60, luk: 50 },
  bonusClasse: { str: 12, dex: 6 },
  talentos: { pow: 100, con: 50, crt: 0 },
  habilidade: { nome: "Dragonic Breath", nivel: 10 },
  elementoAtaque: "FOGO",
};

export const NAGHT: MonstroAlvo = {
  idJogo: 20996,
  nome: "Naght Sieger",
  origem: "REFERENCIA",
  servidor: null,
  fonte: "https://www.divine-pride.net/database/monster/20996",
  nivel: 250,
  hp: 300_000_000,
  def: 410,
  mdef: 80,
  vit: 90,
  int: 220,
  res: 300,
  mres: 200,
  raca: "DEMONIO",
  tamanho: "GRANDE",
  elemento: "FANTASMA",
  nivelElemento: 3,
  chefe: true,
  danoRecebidoPct: 100,
};

export const ALVOS: AlvosSimulacao = {
  divinePride: false,
  instancias: [
    { id: "i-covil", nome: "Covil de Vermes", nivelMinimo: 140, chefes: [] },
    {
      id: "i-torre",
      nome: "Torre da Constelação",
      nivelMinimo: 240,
      chefes: [
        {
          idMonstro: 20996,
          nome: "Naght Sieger",
          observacao: "Andar 25. Na instância o HP base é 300 milhões.",
          fonte: "https://browiki.org/wiki/Torre_da_Constelação",
          monstro: NAGHT,
        },
      ],
    },
  ],
};

export const SITUACAO: SituacaoVinculo = {
  jogador: {
    id: "j1",
    apelido: "Ana",
    personagens: [
      { id: "p-antigo", nome: "Ana-Antiga", ativo: true, nivelBase: 200, equipamentos: { arma: "Faca" } },
      {
        id: "p-dk",
        nome: "Ana-DK",
        ativo: true,
        nivelBase: 250,
        equipamentos: { arma: ARMA },
        atributos: ATRIBUTOS,
      },
      {
        id: "p-sage",
        nome: "Ana-Sage",
        ativo: true,
        nivelBase: 105,
        equipamentos: { arma: { id: 540031, nome: "Livro Feiticeiro do Éden" } },
        atributos: {
          nivelClasse: 50,
          habilidade: { nome: "Fire Bolt", nivel: 10 },
          classeSimulador: 8,
          token: "N4Igzg1glgNjBiB7ATgWwK4",
        },
      },
    ],
  },
  solicitacao: null,
};

export const RESPOSTA_BUILD: RespostaBuild = {
  modo: "BUILD",
  personagem: { id: "p-sage", nome: "Ana-Sage" },
  classe: { id: 8, nome: "Feiticeiro" },
  nivelBase: 105,
  nivelClasse: 50,
  habilidade: {
    valor: "Fire Bolt==10",
    nome: "Lanças de Fogo",
    nivel: 10,
    tipo: "MAGICO",
    elemento: "FOGO",
    acertos: 10,
    pct: 100,
    precisaoPct: 100,
  },
  habilidadesDisponiveis: [
    { valor: "Fire Bolt==10", nome: "Lanças de Fogo nv. 10" },
    { valor: "Cold Bolt==10", nome: "Lanças de Gelo nv. 10" },
  ],
  dano: { minimo: 75, maximo: 185 },
  porUso: { minimo: 750, maximo: 1850, medio: 1300 },
  basico: { minimo: 1, maximo: 1, criticoMinimo: 1, criticoMaximo: 1 },
  atributos: {
    ataque: 33,
    ataqueMagico: 44,
    precisao: 304,
    critico: 3,
    velocidadeDeAtaque: 156,
    hpMaximo: 6454,
    spMaximo: 1324,
  },
  alvo: { nome: "Naght Sieger", reducaoPct: 0, multiplicadorDef: 1 },
  itens: [
    {
      slot: "Arma",
      tipo: "EQUIPAMENTO",
      id: 540031,
      nome: "Livro Feiticeiro do Éden",
      refino: 7,
      efeitos: [
        { rotulo: "ATQM", valor: 180 },
        { rotulo: "Dano mágico %", valor: 5 },
      ],
    },
    { slot: "Arma", tipo: "CARTA", id: 4040, nome: "Carta Poring", efeitos: [] },
  ],
  conjuntos: [{ item: "Manopla Sombria do Paraíso Mágico", com: ["Malha Sombria do Paraíso"] }],
  ignorados: [
    {
      slot: "Acessório 1",
      tipo: "EQUIPAMENTO",
      id: 7508,
      nome: "Anel da Allysia",
      motivo: "o simulador da latam-tools ainda não tem os efeitos deste item",
    },
  ],
  consumiveis: ["Poção de Guaraná"],
  habilidadesEBuffs: ["Proteger Terreno nv. 5"],
  bonusTotais: [{ rotulo: "ATQM", valor: 105 }],
  avisos: [],
  bonusNaoAplicados: ["ATQ de maestria"],
  contraHp: {
    hp: 300_000_000,
    pctMinimo: 0.0003,
    pctMaximo: 0.0006,
    usosMinimo: 162_163,
    usosMaximo: 400_000,
  },
  origem: { repositorio: "https://github.com/adsonpleal/latam-ro-calc", commit: "5c9afd71c02a73bd" },
};
