// Números dos encantamentos em pt-BR. Funções puras, sem Angular.

/** "1.234" ou, quando a quantidade é média e pequena, "3,4". */
export function numero(n: number, casas?: number): string {
  const c = casas ?? (n < 100 && Math.abs(n - Math.round(n)) > 0.004 ? 1 : 0);
  return n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
}

/** Valor em zeny abreviado a partir do milhão: "950.000z", "1,25 mi z", "3,40 bi z". */
export function zenyCurto(n: number): string {
  if (n >= 1e9) return `${numero(n / 1e9, n >= 1e11 ? 0 : 2)} bi z`;
  if (n >= 1e6) return `${numero(n / 1e6, n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2)} mi z`;
  return zenyExato(n);
}

export function zenyExato(n: number): string {
  return `${numero(Math.round(n), 0)}z`;
}

/** Chance de 0 a 1 em "12,5%". Abaixo de 1%, com uma casa a mais. */
export function porcentagem(p: number): string {
  return `${(p * 100).toLocaleString("pt-BR", { maximumFractionDigits: p < 0.01 ? 3 : 2 })}%`;
}

/** "1 tentativa", "12 tentativas". */
export function contar(n: number, um: string, varios: string): string {
  return `${numero(n)} ${n === 1 ? um : varios}`;
}

/** A quantia inteira que a pessoa escreveu, com ou sem pontos: "1.500.000" ou "1500000". Sem número, zero. */
export function quantiaEscrita(texto: string): number {
  const inteiro = texto.replace(/,\d{1,2}$/, "").replace(/\D/g, "");
  return inteiro === "" ? 0 : Number(inteiro);
}
