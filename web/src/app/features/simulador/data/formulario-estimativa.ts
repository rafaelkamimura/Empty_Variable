// Formulário da estimativa de dano (D57, D59): estado, preenchimento pela ficha e pelo monstro, e os
// corpos das duas simulações. Tudo puro: nenhuma função muda o que recebe.
import {
  BONUS_FISICO_ZERADO,
  BONUS_MAGICO_ZERADO,
  type BonusFisico,
  type BonusMagico,
  ELEMENTOS,
  type Elemento,
  type Tamanho,
  type TipoArma,
} from "@betel/simulador";
import type { PersonagemResumo } from "../../../shared/dominio/vinculo";
import { atributoDaBuild, refinoEGrau } from "../../../shared/dominio/build";
import type { Pendencia } from "../../../shared/utils/pendencias";
import { CAMPOS_ALVO, ROTULOS_RACA } from "./estimativa.modelos";
import type { ChefeAlvo, MonstroAlvo } from "./simulador.modelos";

export type TipoDano = "FISICO" | "MAGICO";

/** Atributos totais do atacante; vazio vai como zero. */
export interface Atacante {
  readonly nivelBase: number | null;
  readonly str: number | null;
  readonly dex: number | null;
  readonly int: number | null;
  readonly luk: number | null;
  readonly pow: number | null;
  readonly spl: number | null;
  readonly con: number | null;
}

/** Ataque à mão: propriedade, % e acertos da habilidade e a arma. */
export interface Ataque {
  readonly elemento: Elemento;
  readonly pct: number | null;
  readonly acertos: number | null;
  readonly tipoArma: TipoArma;
  readonly ataqueArma: number | null;
  readonly nivelArma: number | null;
  readonly refinoArma: number | null;
}

export interface AlvoFormulario {
  readonly nome: string;
  readonly nivel: number | null;
  readonly hp: number | null;
  readonly def: number | null;
  readonly mdef: number | null;
  readonly vit: number | null;
  readonly int: number | null;
  readonly res: number | null;
  readonly mres: number | null;
  readonly tamanho: Tamanho;
  readonly elemento: Elemento;
  readonly nivelElemento: number | null;
  readonly danoRecebidoPct: number | null;
  /** Raça do alvo; vazio quando não foi informada. Só entra na conta com a build da ficha. */
  readonly raca: string;
  readonly chefe: boolean;
}

/** Bônus digitados em campos numéricos (vazio vai como zero). */
export type BonusFisicoDigitado = {
  -readonly [K in keyof BonusFisico]: BonusFisico[K] extends number ? number | null : BonusFisico[K];
};
export type BonusMagicoDigitado = { -readonly [K in keyof BonusMagico]: number | null };

export const atacanteVazio = (): Atacante => ({
  nivelBase: 1,
  str: 0,
  dex: 0,
  int: 0,
  luk: 0,
  pow: 0,
  spl: 0,
  con: 0,
});

export const ataqueInicial = (): Ataque => ({
  elemento: "NEUTRO",
  pct: 100,
  acertos: 1,
  tipoArma: "SEM_ARMA",
  ataqueArma: 0,
  nivelArma: 1,
  refinoArma: 0,
});

export const alvoVazio = (): AlvoFormulario => ({
  nome: "",
  nivel: null,
  hp: null,
  def: null,
  mdef: null,
  vit: null,
  int: null,
  res: null,
  mres: null,
  tamanho: "MEDIO",
  elemento: "NEUTRO",
  nivelElemento: 1,
  danoRecebidoPct: 100,
  raca: "",
  chefe: false,
});

export const bonusFisicoZerado = (): BonusFisicoDigitado => ({ ...BONUS_FISICO_ZERADO });
export const bonusMagicoZerado = (): BonusMagicoDigitado => ({ ...BONUS_MAGICO_ZERADO });

/** O que a ficha preenche: atacante, refino e propriedade, se a build já liga os efeitos, e a nota. */
export interface PreenchimentoDaFicha {
  readonly atacante: Atacante;
  readonly refinoArma: number;
  readonly elemento: Elemento | null;
  readonly comEfeitos: boolean;
  readonly nota: string;
}

/**
 * Preenche o atacante com o que a ficha guarda da build: nível, atributos (base mais bônus de
 * classe), talentos, refino da arma, propriedade do ataque e o nome da habilidade. Se a ficha
 * tem a build importada (D59), a simulação já parte com os efeitos dos itens ligados.
 */
export function preencherPelaFicha(p: PersonagemResumo): PreenchimentoDaFicha {
  const a = p.atributos;
  const armaDaFicha = p.equipamentos?.["arma"];
  const item = typeof armaDaFicha === "object" ? armaDaFicha : null;
  const semBuild = !a || Object.keys(a).length === 0;
  const nota = semBuild
    ? "Esta ficha não tem os atributos da build: importe o link do simulador na ficha ou preencha à mão."
    : [
        item ? `Arma: ${[item.nome, refinoEGrau(item)].filter((x) => x !== "").join(" ")}.` : "",
        a.habilidade
          ? `Habilidade da build: ${a.habilidade.nome}${a.habilidade.nivel ? ` nv. ${a.habilidade.nivel}` : ""}.`
          : "",
        "À mão, os atributos abaixo são os da build (base mais bônus de classe), sem os bônus dos equipamentos.",
      ]
        .filter((x) => x !== "")
        .join(" ");
  return {
    atacante: {
      nivelBase: p.nivelBase ?? 1,
      str: atributoDaBuild(a, "str"),
      dex: atributoDaBuild(a, "dex"),
      int: atributoDaBuild(a, "int"),
      luk: atributoDaBuild(a, "luk"),
      pow: a?.talentos?.pow ?? 0,
      spl: a?.talentos?.spl ?? 0,
      con: a?.talentos?.con ?? 0,
    },
    refinoArma: item?.refino ?? 0,
    elemento: ELEMENTOS.find((e) => e === a?.elementoAtaque) ?? null,
    comEfeitos: Boolean(a?.token || a?.classeSimulador),
    nota,
  };
}

/** Copia os atributos do monstro para o alvo (o que a fonte não trouxe fica em branco) e descreve a fonte. */
export function alvoDoMonstro(monstro: MonstroAlvo, nome?: string): { alvo: AlvoFormulario; nota: string } {
  const alvo: AlvoFormulario = {
    nome: nome ?? monstro.nome ?? `Monstro ${monstro.idJogo}`,
    nivel: monstro.nivel,
    hp: monstro.hp,
    def: monstro.def,
    mdef: monstro.mdef,
    vit: monstro.vit,
    int: monstro.int,
    res: monstro.res,
    mres: monstro.mres,
    tamanho: monstro.tamanho ?? "MEDIO",
    elemento: monstro.elemento ?? "NEUTRO",
    nivelElemento: monstro.nivelElemento ?? 1,
    danoRecebidoPct: monstro.danoRecebidoPct ?? 100,
    raca: monstro.raca ?? "",
    chefe: monstro.chefe ?? false,
  };
  const faltam = [
    ...CAMPOS_ALVO.filter(([chave]) => chave !== "danoRecebidoPct" && monstro[chave] === null).map(
      ([, rotulo]) => rotulo,
    ),
    ...(monstro.tamanho === null ? ["tamanho"] : []),
    ...(monstro.elemento === null || monstro.nivelElemento === null ? ["propriedade"] : []),
  ];
  const nota = [
    monstro.origem === "LATAM_TOOLS"
      ? "Atributos do simulador da latam-tools (RO LATAM)."
      : monstro.origem === "DIVINE_PRIDE"
        ? `Atributos da Divine Pride${monstro.servidor ? ` (servidor ${monstro.servidor})` : ""}.`
        : "Atributos de referência (banco de dados do kRO pela Divine Pride), não conferidos no LATAM.",
    monstro.raca ? `Raça: ${ROTULOS_RACA[monstro.raca] ?? monstro.raca}.` : "",
    monstro.chefe ? "É chefe." : "",
    faltam.length ? `A fonte não trouxe: ${faltam.join(", ")}. Preencha ou deixe em zero.` : "",
    monstro.fonte ? `Fonte: ${monstro.fonte}` : "",
  ]
    .filter((x) => x !== "")
    .join(" ");
  return { alvo, nota };
}

/** O chefe escolhido vira o alvo; sem atributos guardados, só o nome. */
export function alvoDoChefe(chefe: ChefeAlvo): { alvo: AlvoFormulario; nota: string } {
  return chefe.monstro
    ? alvoDoMonstro(chefe.monstro, chefe.nome)
    : {
        alvo: { ...alvoVazio(), nome: chefe.nome },
        nota: "Este chefe ainda não tem atributos guardados: busque pelo ID ou preencha os atributos do alvo.",
      };
}

/** Troca os vazios de um objeto por zero (os campos em branco entram na conta como zero). */
const semNulos = <T extends object>(dados: T): { [K in keyof T]: Exclude<T[K], null> } =>
  Object.fromEntries(Object.entries(dados).map(([chave, valor]) => [chave, valor ?? 0])) as {
    [K in keyof T]: Exclude<T[K], null>;
  };

export interface FormularioEstimativa {
  readonly tipo: TipoDano;
  readonly atacante: Atacante;
  readonly ataque: Ataque;
  readonly bonusFisico: BonusFisicoDigitado;
  readonly bonusMagico: BonusMagicoDigitado;
  readonly alvo: AlvoFormulario;
}

/** Alvo do corpo das simulações: vazio vai como zero, o nível como 1, e o HP só se informado. */
function corpoDoAlvo(a: AlvoFormulario) {
  return {
    nivel: a.nivel ?? 1,
    def: a.def ?? 0,
    mdef: a.mdef ?? 0,
    vit: a.vit ?? 0,
    int: a.int ?? 0,
    res: a.res ?? 0,
    mres: a.mres ?? 0,
    tamanho: a.tamanho,
    elemento: a.elemento,
    nivelElemento: a.nivelElemento ?? 1,
    danoRecebidoPct: a.danoRecebidoPct ?? 100,
    ...(a.hp ? { hp: a.hp } : {}),
  };
}

const bonusDoTipo = (f: FormularioEstimativa) =>
  semNulos(f.tipo === "FISICO" ? f.bonusFisico : f.bonusMagico);

/** Corpo de POST /api/simulador/simular. */
export function corpoDaSimulacao(f: FormularioEstimativa) {
  const a = semNulos(f.ataque);
  return {
    tipo: f.tipo,
    atacante: semNulos(f.atacante),
    arma: { tipo: f.ataque.tipoArma, ataque: a.ataqueArma, nivel: a.nivelArma, refino: a.refinoArma },
    elementoAtaque: f.ataque.elemento,
    bonus: bonusDoTipo(f),
    habilidade: { pct: a.pct, acertos: a.acertos },
    alvo: corpoDoAlvo(f.alvo),
  };
}

/**
 * Corpo de POST /api/simulador/simular-build (D59): o personagem, o alvo com o ID do monstro, a
 * raça e a marca de chefe, a habilidade escolhida e os bônus digitados do tipo selecionado.
 */
export function corpoDaBuild(
  f: FormularioEstimativa,
  personagemId: string,
  idMonstro: number | null,
  habilidade: string,
) {
  const nome = f.alvo.nome.trim();
  return {
    personagemId,
    tipo: f.tipo,
    bonus: bonusDoTipo(f),
    ...(habilidade ? { habilidade } : {}),
    alvo: {
      ...corpoDoAlvo(f.alvo),
      ...(idMonstro ? { idMonstro } : {}),
      ...(nome ? { nome } : {}),
      ...(f.alvo.raca ? { raca: f.alvo.raca } : {}),
      chefe: f.alvo.chefe,
    },
  };
}

// ---- Busca do monstro (diretrizes §6.4: o erro fica no campo) ----

export const campoBusca = { nome: "busca.nome", id: "busca.idMonstro" } as const;

export const pendenciaBuscaNome = (texto: string): Pendencia[] =>
  texto.trim().length < 2 ? [{ campo: campoBusca.nome, mensagem: "Digite ao menos 2 letras do nome." }] : [];

export const pendenciaIdMonstro = (id: number | null): Pendencia[] =>
  id !== null && Number.isInteger(id) && id > 0
    ? []
    : [{ campo: campoBusca.id, mensagem: "Informe o ID do monstro no jogo, um número inteiro." }];
