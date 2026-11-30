// Estimativa de dano à mão e com a build da ficha (D57, D59): respostas da API, rótulos e campos.
import type {
  BonusFisico,
  BonusMagico,
  ContraHp,
  Elemento,
  ResultadoSimulacao,
  Tamanho,
} from "@betel/simulador";

export type RespostaSimulacao = ResultadoSimulacao & {
  tipo: "FISICO" | "MAGICO";
  contraHp: ({ hp: number } & ContraHp) | null;
};

export interface EfeitoLido {
  rotulo: string;
  valor: number;
}

/** D59: item da build que o motor leu, com os bônus que ele deu nesta conta. */
export interface ItemLido {
  slot: string;
  tipo: "EQUIPAMENTO" | "CARTA" | "ENCANTAMENTO";
  id: number;
  nome: string;
  refino?: number;
  grau?: string;
  efeitos: EfeitoLido[];
}

export interface ItemIgnorado {
  slot: string;
  tipo: "EQUIPAMENTO" | "CARTA" | "ENCANTAMENTO";
  id: number;
  nome: string | null;
  motivo: string;
}

/** D59: resposta de POST /api/simulador/simular-build. */
export interface RespostaBuild {
  modo: "BUILD";
  personagem: { id: string; nome: string };
  classe: { id: number; nome: string };
  nivelBase: number;
  nivelClasse: number;
  habilidade: {
    valor: string;
    nome: string;
    nivel: number | null;
    tipo: "FISICO" | "MAGICO" | "OUTRO";
    elemento: Elemento | null;
    acertos: number;
    pct: number | null;
    precisaoPct: number | null;
  };
  habilidadesDisponiveis: { valor: string; nome: string }[];
  dano: { minimo: number; maximo: number };
  porUso: { minimo: number; maximo: number; medio: number };
  basico: { minimo: number; maximo: number; criticoMinimo: number; criticoMaximo: number };
  atributos: {
    ataque: number;
    ataqueMagico: number;
    precisao: number;
    critico: number;
    velocidadeDeAtaque: number;
    hpMaximo: number;
    spMaximo: number;
  };
  alvo: { nome: string; reducaoPct: number; multiplicadorDef: number };
  itens: ItemLido[];
  conjuntos: { item: string; com: string[] }[];
  ignorados: ItemIgnorado[];
  consumiveis: string[];
  habilidadesEBuffs: string[];
  bonusTotais: EfeitoLido[];
  avisos: string[];
  bonusNaoAplicados: string[];
  contraHp: ({ hp: number } & ContraHp) | null;
  origem: { repositorio: string; commit: string };
}

export const ROTULOS_ELEMENTO: Record<Elemento, string> = {
  NEUTRO: "Neutro",
  AGUA: "Água",
  TERRA: "Terra",
  FOGO: "Fogo",
  VENTO: "Vento",
  VENENO: "Veneno",
  SAGRADO: "Sagrado",
  SOMBRIO: "Sombrio",
  FANTASMA: "Fantasma",
  MALDITO: "Maldito",
};
export const ROTULOS_TAMANHO: Record<Tamanho, string> = {
  PEQUENO: "Pequeno",
  MEDIO: "Médio",
  GRANDE: "Grande",
};
export const ROTULOS_RACA: Record<string, string> = {
  AMORFO: "Amorfo",
  MORTO_VIVO: "Morto-vivo",
  BRUTO: "Bruto",
  PLANTA: "Planta",
  INSETO: "Inseto",
  PEIXE: "Peixe",
  DEMONIO: "Demônio",
  HUMANOIDE: "Humanoide",
  ANJO: "Anjo",
  DRAGAO: "Dragão",
};
export const ROTULOS_ENCAIXE: Record<ItemLido["tipo"], string> = {
  EQUIPAMENTO: "",
  CARTA: "carta",
  ENCANTAMENTO: "encantamento",
};
export const ROTULOS_TIPO_DANO: Record<RespostaBuild["habilidade"]["tipo"], string> = {
  FISICO: "Físico",
  MAGICO: "Mágico",
  OUTRO: "Outro",
};

export const ATRIBUTOS_ATACANTE = [
  ["str", "FOR"],
  ["dex", "DES"],
  ["int", "INT"],
  ["luk", "SOR"],
  ["pow", "POD"],
  ["spl", "FEI"],
  ["con", "CON"],
] as const;

export const CAMPOS_FISICOS: readonly (readonly [
  Exclude<keyof BonusFisico, "ignoraPenalidadeDeTamanho">,
  string,
])[] = [
  ["atkEquipamento", "ATQ de equipamento, consumíveis e munição"],
  ["atkPct", "ATQ %"],
  ["racaPct", "Dano físico contra a raça %"],
  ["tamanhoPct", "Dano físico contra o tamanho %"],
  ["elementoPct", "Dano físico contra a propriedade %"],
  ["classePct", "Dano físico contra chefes %"],
  ["patk", "A.FÍS de equipamento"],
  ["atkMaestria", "ATQ de maestria"],
  ["distanciaPct", "Dano a distância ou corpo a corpo %"],
  ["habilidadePct", "Dano da habilidade %"],
  ["ignorarDefPct", "Ignorar DEF %"],
  ["ignorarResPct", "Ignorar RES %"],
  ["danoFinalPct", "Dano final %"],
];

export const CAMPOS_MAGICOS: readonly (readonly [keyof BonusMagico, string])[] = [
  ["matkEquipamento", "ATQM de equipamento e consumíveis"],
  ["matkPct", "ATQM %"],
  ["racaPct", "Dano mágico contra a raça %"],
  ["tamanhoPct", "Dano mágico contra o tamanho %"],
  ["elementoAlvoPct", "Dano mágico contra a propriedade do alvo %"],
  ["elementoHabilidadePct", "Dano mágico da propriedade da habilidade %"],
  ["classePct", "Dano mágico contra chefes %"],
  ["smatk", "A.MÁG de equipamento"],
  ["habilidadePct", "Dano da habilidade %"],
  ["ignorarMdefPct", "Ignorar DEFM %"],
  ["ignorarMresPct", "Ignorar RESM %"],
  ["danoFinalPct", "Dano final %"],
];

export const CAMPOS_ALVO = [
  ["nivel", "Nível"],
  ["hp", "HP"],
  ["def", "DEF"],
  ["mdef", "DEFM"],
  ["vit", "VIT"],
  ["int", "INT"],
  ["res", "RES"],
  ["mres", "RESM"],
  ["danoRecebidoPct", "Dano recebido %"],
] as const;

/** Raças na ordem do jogo, para o select. */
export const RACAS = Object.entries(ROTULOS_RACA);

/**
 * Bônus de um item num texto curto, como "ATQM +180, Dano mágico % +5".
 * @param efeitos Bônus lidos pelo motor
 */
export function textoDosEfeitos(efeitos: readonly EfeitoLido[]): string {
  if (!efeitos.length) return "nenhum efeito dele valeu nesta conta";
  return efeitos.map((efeito) => `${efeito.rotulo} ${efeito.valor > 0 ? "+" : ""}${efeito.valor}`).join(", ");
}

/** Nome de um encaixe com o tipo, como "Arma, carta". */
export const nomeDoEncaixe = (item: Pick<ItemLido, "slot" | "tipo">): string =>
  ROTULOS_ENCAIXE[item.tipo] ? `${item.slot}, ${ROTULOS_ENCAIXE[item.tipo]}` : item.slot;
