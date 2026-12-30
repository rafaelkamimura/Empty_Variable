// O que a pessoa escolhe fica guardado no navegador. Aqui, ler, gravar e conferir a forma do que
// foi guardado: uma versão antiga ou mexida à mão não pode derrubar a tela.

export const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const ehNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const ehTexto = (v: unknown): v is string => typeof v === "string";
export const ehListaDe =
  <T>(serve: (x: unknown) => x is T) =>
  (v: unknown): v is T[] =>
    Array.isArray(v) && v.every(serve);

/** Só as entradas do objeto que têm a forma esperada. */
export function filtrar<T>(v: unknown, serve: (x: unknown) => x is T): Record<string, T> {
  if (!ehObjeto(v)) return {};
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, T] => serve(e[1])));
}

/** O objeto escrito em JSON, ou null quando não é um. */
export function lerObjeto(texto: string | null): Record<string, unknown> | null {
  try {
    const lido: unknown = JSON.parse(texto ?? "");
    return ehObjeto(lido) ? lido : null;
  } catch {
    return null;
  }
}

export function lerDoNavegador(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function guardarNoNavegador(chave: string, valor: unknown): void {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Sem espaço ou bloqueado: vale só até fechar a página.
  }
}
