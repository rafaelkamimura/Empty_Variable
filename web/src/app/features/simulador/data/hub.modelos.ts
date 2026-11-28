// Simulador completo dentro do sistema (D61, D62): tipos da API e regras puras da tela.
import type { AlvosSimulacao, ChefeAlvo, InstanciaAlvo } from "./simulador.modelos";

/** Pasta, dentro do sistema, em que a interface do simulador é servida (`web/public/simulador-latam`). */
export const PASTA_DO_SIMULADOR = "simulador-latam/";

/** Chaves que a interface do simulador usa no armazenamento do navegador (mesma origem do sistema). */
export const CHAVE_BUILD = "ro-set";
export const CHAVE_COMPARACAO = "ro-set-compare";
export const CHAVE_MONSTRO = "monster";
/** Personagem cuja build foi aberta por último no simulador, para conferir antes de gravar. */
export const CHAVE_PERSONAGEM_ABERTO = "ev-simulador-personagem";

/** Tempo que a interface do simulador tem para abrir a build de um link antes de a tela desistir. */
export const PRAZO_DO_QUADRO_MS = 20_000;
export const INTERVALO_DO_QUADRO_MS = 100;
/** Letras que o token de um link de compartilhamento usa; todas cabem num endereço sem conversão. */
const TOKEN_DE_BUILD = /^[A-Za-z0-9.\-$]+$/;

/** Chefe de instância com a marca de que o simulador o tem na lista de alvos. */
export type ChefeDoHub = ChefeAlvo & { noSimulador: boolean };
export type InstanciaDoHub = Omit<InstanciaAlvo, "chefes"> & { chefes: ChefeDoHub[] };

/** Resposta de GET /api/simulador/personagens/:id/build. */
export interface BuildAberta {
  personagem: { id: string; nome: string };
  build: Record<string, unknown>;
  avisos: string[];
}

/** Resposta de POST /api/simulador/personagens/:id/build. */
export interface BuildSalva {
  personagem: { id: string; nome: string; nivelBase: number | null; classe: string | null };
  equipamentos: number;
  buildInteira: boolean;
  avisos: string[];
}

/** Resposta de POST /api/simulador/link. */
export interface LinkImportado {
  token: string;
  personalizados: boolean;
}

/**
 * Endereço da interface do simulador dentro do sistema. Com um token, a interface abre essa build
 * no lugar do rascunho, como faz com um link de compartilhamento no site de origem. O token vai
 * depois do "#": assim não é enviado ao servidor, que recusaria um endereço tão comprido, e a
 * interface o lê como está, sem conversão.
 * @param base Endereço base do sistema (`document.baseURI`)
 * @param recarga Número da carga, que faz o quadro carregar de novo
 * @param token Token já conferido pela API (só letras, números e ".-$")
 */
export function enderecoDoSimulador(base: string, recarga: number, token?: string): string {
  const build = token === undefined ? "" : `#/?b=${token}`;
  return new URL(`${PASTA_DO_SIMULADOR}index.html?v=${recarga}${build}`, base).href;
}

/** O token que a API devolveu cabe no endereço do quadro sem conversão. */
export const tokenValido = (token: string): boolean => TOKEN_DE_BUILD.test(token);

/** Só as instâncias com chefes servem de alvo no hub. */
export const instanciasComChefes = (alvos: AlvosSimulacao): InstanciaDoHub[] =>
  (alvos.instancias as InstanciaDoHub[]).filter((i) => i.chefes.length > 0);

/** O primeiro chefe que o simulador conhece (ou o primeiro, se nenhum). */
export const chefeInicial = (chefes: readonly ChefeDoHub[]): number =>
  (chefes.find((c) => c.noSimulador) ?? chefes[0])?.idMonstro ?? 0;

/**
 * Personagem escolhido ao abrir: o pedido na URL, senão o aberto por último no simulador, senão o
 * primeiro. Só valem personagens do membro.
 */
export function personagemInicial(
  personagens: readonly { readonly id: string }[],
  pedido: string | null,
  aberto: string | null,
): string {
  return [pedido, aberto].find((id) => personagens.some((p) => p.id === id)) ?? personagens[0]?.id ?? "";
}

/** Build do rascunho do simulador, ou null se não há rascunho ou ele não é JSON. */
export function buildDoRascunho(rascunho: string | null): unknown {
  if (rascunho === null) return null;
  try {
    return JSON.parse(rascunho);
  } catch {
    return null;
  }
}

export function notaBuildSalva(salva: BuildSalva): string {
  const classe = salva.personagem.classe ? `${salva.personagem.classe}, ` : "";
  return `Ficha de ${salva.personagem.nome} atualizada: ${classe}nível ${salva.personagem.nivelBase ?? "?"}, ${salva.equipamentos} equipamento(s).`;
}

/** Resultado da última ação do hub, mostrado acima do quadro. */
export interface RetornoHub {
  readonly tom: "info" | "erro";
  readonly texto: string;
  readonly avisos: readonly string[];
}

export const retornoInfo = (texto: string, avisos: readonly string[] = []): RetornoHub => ({
  tom: "info",
  texto,
  avisos,
});
export const retornoErro = (texto: string): RetornoHub => ({ tom: "erro", texto, avisos: [] });

/** Retorno de um link aberto no simulador (D62): a build ainda não está em nenhuma ficha. */
export function retornoDoLink(temFichas: boolean, personalizados: boolean): RetornoHub {
  return retornoInfo(
    temFichas
      ? "Build do link aberta no simulador. Ela ainda não está em nenhuma ficha: para guardar, use Salvar na ficha."
      : "Build do link aberta no simulador.",
    personalizados
      ? ["O link traz itens personalizados do simulador, que não entram na conta do sistema."]
      : [],
  );
}
