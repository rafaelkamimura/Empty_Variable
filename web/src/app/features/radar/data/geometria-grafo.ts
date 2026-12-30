// Distâncias e traços do grafo do Radar. Funções puras, sem Angular.

/** Distância entre duas linhas de nós: o nome e a data de um não encostam nos do outro. */
export const LINHA = 42;
/** Raio do círculo de cada nó. */
export const RAIO = 14;

export interface Ponto {
  readonly x: number;
  readonly y: number;
}
/**
 * O traço entre dois nós, sem passar por cima do nome do primeiro: sai depois do nome quando há
 * espaço até o outro; senão, sai por baixo ou por cima do nó. Na mesma coluna, faz a volta pela
 * esquerda, para não atravessar os nós do meio.
 */
export function tracar(de: Ponto, largura: number, para: Ponto): string {
  const saida = de.x + largura;
  if (para.x - saida > Math.max(24, Math.abs(para.y - de.y) * 0.4)) {
    const meio = (para.x - saida) / 2;
    return `M${saida},${de.y} C${saida + meio},${de.y} ${para.x - meio},${para.y} ${para.x},${para.y}`;
  }
  const volta = para.x - 40;
  const primeiro = Math.abs(para.x - de.x) < 20 ? `${volta},${de.y}` : `${de.x},${(de.y + para.y * 2) / 3}`;
  return `M${de.x},${de.y} C${primeiro} ${volta},${para.y} ${para.x},${para.y}`;
}

interface Caixa extends Ponto {
  readonly id: string;
  readonly largura: number;
}

/** Afasta na vertical os nós que ficaram com o nome em cima de outro. */
export function separarNomes(caixas: readonly Caixa[]): Caixa[] {
  const saida = caixas.map((c) => ({ ...c }));
  for (let volta = 0; volta < 200; volta++) {
    let mexeu = false;
    for (const [i, a] of saida.entries()) {
      for (const b of saida.slice(i + 1)) {
        const falta = LINHA - Math.abs(a.y - b.y);
        const lado = a.x < b.x ? a.x + a.largura + RAIO > b.x : b.x + b.largura + RAIO > a.x;
        if (!lado || falta < 0.5) continue;
        const passo = a.y <= b.y ? falta / 2 : -falta / 2;
        a.y -= passo;
        b.y += passo;
        mexeu = true;
      }
    }
    if (!mexeu) break;
  }
  return saida;
}
