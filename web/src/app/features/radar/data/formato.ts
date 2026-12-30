// Datas e endereços do Radar. Funções puras, sem Angular.

const DATA = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

/** "2026-10-29" vira "29/10/2026" e "2022-07" vira "07/2022". Sem data, null. */
export function formatarData(iso: string | null | undefined): string | null {
  const m = DATA.exec(iso ?? "");
  if (!m) return null;
  return [m[3], m[2], m[1]].filter((p) => p !== undefined).join("/");
}

/** Instante da data em UTC. Data só com o mês conta como o dia 1º. */
export function instanteDe(iso: string | null | undefined): number | null {
  const m = DATA.exec(iso ?? "");
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3] ?? 1)) : null;
}

const MES = 1000 * 60 * 60 * 24 * 30.44;

/** Meses entre duas datas, arredondados; negativo quando a segunda vem antes. */
export function mesesEntre(de: string | null | undefined, ate: string | null | undefined): number | null {
  const a = instanteDe(de);
  const b = instanteDe(ate);
  return a === null || b === null ? null : Math.round((b - a) / MES);
}

/** Site da fonte ("ro.gnjoyamericas.com"), para dar para ver de onde veio antes de abrir. */
export function siteDe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
