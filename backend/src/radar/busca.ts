import type { ResultadoDaBusca, TrechoDeBusca } from "@betel/radar";

const MAXIMO_DE_TRECHOS = 80;
const ANTES_DO_TERMO = 70;
const TAMANHO_DO_TRECHO = 230;

/** Uma seção de guia com o título e o texto já sem acento e em minúsculas. */
export interface SecaoBuscavel extends TrechoDeBusca {
  tituloNormal: string;
  textoNormal: string;
}

/** Minúsculas e sem acento: "Bênção" e "bencao" se acham. */
function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function prepararBusca(secoes: readonly TrechoDeBusca[]): SecaoBuscavel[] {
  return secoes.map((s) => {
    // O trecho mostrado sai das posições do texto normalizado, que só coincidem com texto composto.
    const texto = s.texto.normalize("NFC");
    return { ...s, texto, tituloNormal: normalizar(s.titulo), textoNormal: normalizar(texto) };
  });
}

/** Pedaço do texto em volta do primeiro termo, sem começar no meio de uma palavra. */
function recortar(secao: SecaoBuscavel, termos: readonly string[]): string {
  const { texto, textoNormal } = secao;
  const termo = termos.find((t) => textoNormal.includes(t));
  const posicao = termo === undefined ? 0 : textoNormal.indexOf(termo);
  const inicio = posicao <= ANTES_DO_TERMO ? 0 : texto.lastIndexOf(" ", posicao - ANTES_DO_TERMO) + 1;
  const fim = inicio + TAMANHO_DO_TRECHO;
  return `${inicio > 0 ? "…" : ""}${texto.slice(inicio, fim).trim()}${fim < texto.length ? "…" : ""}`;
}

/** Seções que têm todas as palavras da busca. As que têm todas no título vêm primeiro. */
export function buscarNosGuias(secoes: readonly SecaoBuscavel[], busca: string): ResultadoDaBusca {
  const termos = normalizar(busca)
    .split(/\s+/)
    .filter((t) => t !== "");
  const noTitulo: SecaoBuscavel[] = [];
  const noTexto: SecaoBuscavel[] = [];
  for (const s of secoes) {
    if (termos.every((t) => s.tituloNormal.includes(t))) noTitulo.push(s);
    else if (termos.every((t) => s.tituloNormal.includes(t) || s.textoNormal.includes(t))) noTexto.push(s);
  }
  const achadas = [...noTitulo, ...noTexto];
  return {
    total: achadas.length,
    itens: achadas.slice(0, MAXIMO_DE_TRECHOS).map((s) => ({
      guia: s.guia,
      secao: s.secao,
      titulo: s.titulo,
      trecho: recortar(s, termos),
    })),
  };
}
