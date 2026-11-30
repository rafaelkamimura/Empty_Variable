// Parâmetros de pontuação (US-02): formulário da versão nova em unidades humanas (fatores 1,5 e
// percentuais 20), pendências por campo (diretrizes §6.4), corpo da API e a prévia por rank.
import { calcularParticipacao } from "@betel/scoring";
import {
  deCentesimos,
  type ParametrosApi,
  paraCentesimos,
  paraConfigMotor,
  type VersaoParametros,
} from "../../../shared/dominio/cadastros";
import type { Pendencia } from "../../../shared/utils/pendencias";

export type ChaveParametro =
  | "base"
  | "alpha"
  | "sConcluida"
  | "sFalha"
  | "sAbortada"
  | "pctEssencial"
  | "pctImportante"
  | "pctComplementar"
  | "tetoCredores";

export type ParametrosFormulario = Readonly<Record<ChaveParametro, number | null>>;

export interface CampoParametro {
  readonly chave: ChaveParametro;
  readonly rotulo: string;
  readonly sufixo?: string;
}

export const GRUPOS_PARAMETROS: readonly { titulo: string; campos: readonly CampoParametro[] }[] = [
  {
    titulo: "Base e peso",
    campos: [
      { chave: "base", rotulo: "B (pontos base)" },
      { chave: "alpha", rotulo: "α (inclinação do peso)" },
    ],
  },
  {
    titulo: "Multiplicador do status",
    campos: [
      { chave: "sConcluida", rotulo: "Concluída" },
      { chave: "sFalha", rotulo: "Falha no chefe" },
      { chave: "sAbortada", rotulo: "Abortada" },
    ],
  },
  {
    titulo: "Empréstimos",
    campos: [
      { chave: "pctEssencial", rotulo: "Essencial", sufixo: "%" },
      { chave: "pctImportante", rotulo: "Importante", sufixo: "%" },
      { chave: "pctComplementar", rotulo: "Complementar", sufixo: "%" },
      { chave: "tetoCredores", rotulo: "Teto dos credores", sufixo: "%" },
    ],
  },
];

/** Para onde vai cada campo na API (centésimos ou pontos-base). */
const NA_API: Record<Exclude<ChaveParametro, "base">, keyof ParametrosApi> = {
  alpha: "alphaCentesimos",
  sConcluida: "sConcluidaCentesimos",
  sFalha: "sFalhaCentesimos",
  sAbortada: "sAbortadaCentesimos",
  pctEssencial: "pctEssencialBp",
  pctImportante: "pctImportanteBp",
  pctComplementar: "pctComplementarBp",
  tetoCredores: "tetoCredoresBp",
};

/** Teto de cada campo convertido: 100,00 (10.000 centésimos ou pontos-base). */
const MAXIMO = 10_000;

export const campoParametro = (chave: ChaveParametro) => `parametro.${chave}`;
/** Pendência da versão inteira: igual à vigente. */
export const CAMPO_IGUAIS = "parametros.iguais";

export function formularioDaVersao(v: ParametrosApi): ParametrosFormulario {
  const f = { base: v.base } as Record<ChaveParametro, number | null>;
  for (const [chave, api] of Object.entries(NA_API)) f[chave as ChaveParametro] = deCentesimos(v[api]);
  return f;
}

/** Valor no formato do formulário, para exibir (ex.: "1,5", "20"). */
export const textoParametro = (v: ParametrosApi, chave: ChaveParametro): string =>
  (formularioDaVersao(v)[chave] ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/**
 * Valores prontos para a API, ou null se algum campo é inválido. Recusa mais de 2 casas em vez de
 * arredondar: um valor de regra de negócio não pode mudar sem o gestor ver.
 */
export function corpoParametros(f: ParametrosFormulario): ParametrosApi | null {
  if (f.base === null || !Number.isInteger(f.base) || f.base < 0) return null;
  const api = { base: f.base } as Record<keyof ParametrosApi, number>;
  for (const [chave, destino] of Object.entries(NA_API)) {
    const valor = f[chave as ChaveParametro];
    const c = valor === null ? null : paraCentesimos(valor);
    if (c === null || c > MAXIMO) return null;
    api[destino] = c;
  }
  return api;
}

export function pendenciasParametros(f: ParametrosFormulario, vigente: ParametrosApi | null): Pendencia[] {
  const lista: Pendencia[] = [];
  if (f.base === null || !Number.isInteger(f.base) || f.base < 0)
    lista.push({ campo: campoParametro("base"), mensagem: "Use um número inteiro a partir de 0." });
  for (const chave of Object.keys(NA_API) as ChaveParametro[]) {
    const valor = f[chave];
    const c = valor === null ? null : paraCentesimos(valor);
    if (c === null)
      lista.push({ campo: campoParametro(chave), mensagem: "Use um número a partir de 0, com até 2 casas." });
    else if (c > MAXIMO) lista.push({ campo: campoParametro(chave), mensagem: "O máximo é 100." });
  }
  const api = lista.length === 0 ? corpoParametros(f) : null;
  // Uma versão igual à vigente não muda nada: evita criar versões vazias.
  if (
    api !== null &&
    vigente !== null &&
    (Object.keys(api) as (keyof ParametrosApi)[]).every((k) => api[k] === vigente[k])
  )
    lista.push({
      campo: CAMPO_IGUAIS,
      mensagem: "Mude ao menos um valor: a versão nova está igual à vigente.",
    });
  return lista;
}

export interface LinhaPrevia {
  readonly rank: number;
  readonly atual: number;
  readonly nova: number | null;
}

/** Pontos por rank (encontro ×1, concluída, participação completa) na vigente e na nova. */
export function previaParametros(vigente: VersaoParametros, nova: ParametrosApi | null): LinhaPrevia[] {
  return [5, 4, 3, 2, 1].map((rank) => {
    const e = {
      rank,
      multiplicadorEncontroCentesimos: 100,
      status: "CONCLUIDA",
      fracaoCentesimos: 100,
    } as const;
    return {
      rank,
      atual: calcularParticipacao(e, paraConfigMotor(vigente)).pontos,
      nova: nova === null ? null : calcularParticipacao(e, paraConfigMotor(nova)).pontos,
    };
  });
}
