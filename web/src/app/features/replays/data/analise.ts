// Atores locais: positivos são personagens, zero é desconhecido, -1 é invocação e os demais são espécies.
export type Evento = [
  tempo: number,
  tipo: 0 | 1 | 2,
  origem: number,
  alvo: number,
  habilidade: number,
  dano: number,
];
export interface Identidade {
  nomes: string[];
  classes?: (number | null)[];
  chefes: { id: number; nome: string }[];
  gravador: number;
  arquivo: string;
}
export interface Acesso {
  id: string;
  publico: boolean;
  meu: boolean;
}
export interface Marcador {
  tempo: number;
  nome: string;
}
export interface Detalhes {
  titulo: string;
  descricao: string;
  instancia: string;
  resultado: string;
}
export interface Resumo extends Acesso, Partial<Detalhes> {
  original?: { tamanho: number } | null;
  downloadPublico?: boolean;
  autor?: string;
  favorito?: boolean;
  marcadores?: Marcador[];
  abatido?: boolean;
  identidade?: Identidade | null;
  gravado: string;
  duracao: number;
  personagens: number;
  chefe: number;
}
export interface Replay extends Omit<Resumo, keyof Acesso> {
  hash?: string;
  versao: 1;
  eventos: Evento[];
}
export const suporte: Record<number, string> = {
  78: "Lex Aeterna",
  74: "Magnificat",
  2045: "Praefatio",
  2047: "Lauda Agnus",
  2048: "Lauda Ramus",
  2041: "Clementia",
  2042: "Canto Candidus",
  33: "Angelus",
  66: "Impositio Manus",
  2050: "Renovatio",
  54: "Ressuscitar",
  34: "Bênção",
  29: "Aumentar Agilidade",
  361: "Assumptio",
  5278: "Competentia",
  2515: "Sacramentum",
};
const habilidades: Record<number, string> = {
  ...suporte,
  0: "Ataque",
  277: "Desconcentrar",
  779: "Praga Mortal",
  5001: "Garra Sombria",
  5470: "Alvorada",
  5469: "Chute Meia-Lua",
  5468: "Anoitecer",
  5455: "Chuva de Meteoritos",
  5280: "Prece Divina",
  5386: "Uivo Infernal",
  783: "Aura Assassina",
  2217: "Tetra Vortex",
  5456: "Tempestade de Júpiter",
  19: "Lanças de Fogo",
  768: "Julgamento Infernal",
  83: "Chuva de Meteoros",
  708: "Cometa",
  5429: "Talismã do Jabuti",
  5372: "Conflagração",
  5371: "Poço Venenoso",
  5370: "Tormenta",
  5286: "Adagas Voadoras",
  5289: "Talho Eterno",
  5474: "Firmamento",
  5473: "Explosão Galática",
  5471: "Constelação",
  2213: "Cometa",
  5294: "Revoada Sombria",
  2036: "Lâminas de Loki",
  5292: "Impacto Cratera",
  6006: "Espinhos Furiosos",
  5428: "Talismã da Fênix",
};
export function habilidade(id: number) {
  return habilidades[id] ?? "Habilidade #" + id;
}
export function ator(id: number, info?: Identidade | null) {
  const nome = id > 0 ? info?.nomes[id - 1] : info?.chefes.find((c) => c.id === -id)?.nome;
  if (nome) return nome;
  return id > 0
    ? "Personagem " + String(id).padStart(2, "0")
    : id === -20994
      ? "Betelgeuse"
      : id === -1
        ? "Invocação"
        : id === 0
          ? "Desconhecido"
          : "Monstro #" + -id;
}
export function titulo(r: Resumo | Replay) {
  return r.chefe ? ator(-r.chefe, r.identidade) : "Combate em grupo";
}
export function tempo(t: number, preciso = false) {
  return (
    [Math.floor(t / 60000), Math.floor(t / 1000) % 60].map((x) => String(x).padStart(2, "0")).join(":") +
    (preciso ? "," + String(t % 1000).padStart(3, "0") : "")
  );
}
export function categoria([, tipo, a, z, h]: Evento) {
  if (tipo === 2) return a > 0 ? "Morte" : "Abate";
  if (tipo === 1) return a > 0 && suporte[h] ? "Suporte" : "Conjuração";
  return z > 0 ? "Dano recebido" : a > 0 || a === -1 ? "Dano causado" : "Outro dano";
}
// O leitor ordena os eventos por tempo. Localize o último já ocorrido sem percorrer o replay a cada quadro.
export function acoesRecentes(eventos: Evento[], cursor: number, jogador: number | null, janelaMs: number) {
  let inicio = 0,
    fim = eventos.length;
  while (inicio < fim) {
    const meio = (inicio + fim) >> 1;
    if (eventos[meio][0] <= cursor) inicio = meio + 1;
    else fim = meio;
  }
  const lista: Evento[] = [];
  for (let i = inicio - 1; i >= 0 && eventos[i][0] > cursor - janelaMs; i--) {
    const e = eventos[i];
    const tipo = categoria(e);
    if (tipo === "Morte") {
      if (jogador === null || e[2] === jogador) lista.push(e);
    } else if (tipo === "Suporte") {
      if (jogador === null || e[2] === jogador || e[3] === jogador) lista.push(e);
    } else if (e[5] > 0 && (tipo === "Dano causado" || tipo === "Dano recebido")) {
      if (jogador === null || (tipo === "Dano recebido" ? e[3] : e[2]) === jogador) lista.push(e);
    }
  }
  return lista;
}
export function combate(r: Replay) {
  const ataques = r.eventos.filter(
    ([, k, a, z]) => k === 0 && (r.chefe ? a === -r.chefe || z === -r.chefe : true),
  );
  if (!ataques.length) return null;
  const inicio = ataques[0][0],
    ultimo = ataques[ataques.length - 1][0];
  const morte = r.eventos.find(([t, k, a]) => t >= ultimo && k === 2 && a === -r.chefe && r.chefe > 0);
  return { inicio, fim: Math.min(r.duracao, Math.max(inicio + 1, morte?.[0] ?? ultimo)) };
}
export function serie(eventos: Evento[], inicio: number, fim: number, curva = 0) {
  const n = Math.max(1, Math.ceil((fim - inicio) / 1000));
  const saida = Array<number>(n).fill(0),
    entrada = [...saida];
  const registros = new Map<number, Evento[]>();
  for (const e of eventos) {
    if (e[1] !== 0 || e[0] < inicio || e[0] > fim) continue;
    const i = Math.min(n - 1, Math.floor((e[0] - inicio) / 1000));
    const tipo = categoria(e);
    if (!e[5]) continue;
    if (tipo === "Dano causado") saida[i] += e[5];
    else if (tipo === "Dano recebido") entrada[i] += e[5];
    else continue;
    const lista = registros.get(i);
    if (lista) lista.push(e);
    else registros.set(i, [e]);
  }
  const max = Math.max(...(curva === 2 ? [0] : saida), ...(curva === 1 ? [0] : entrada));
  const largura = Math.max(1, fim - inicio);
  const centro = (i: number) => (100 * (i * 1000 + Math.min(1000, largura - i * 1000) / 2)) / largura;
  const altura = (v: number) => 100 - (96 * v) / (max || 1);
  const pontos = (v: number[]) =>
    n === 1
      ? "0," + altura(v[0]) + " 100," + altura(v[0])
      : v.map((x, i) => centro(i).toFixed(3) + "," + altura(x).toFixed(3)).join(" ");
  return {
    inicio,
    fim,
    n,
    curva,
    indice(t: number) {
      return Math.min(n - 1, Math.max(0, Math.floor((t - inicio) / 1000)));
    },
    ponto(i: number) {
      const de = inicio + i * 1000;
      return {
        de,
        ate: Math.min(de + 1000, fim),
        eventos: registros.get(i) ?? [],
        causado: saida[i],
        recebido: entrada[i],
        x: centro(i),
        ySaida: altura(saida[i]),
        yEntrada: altura(entrada[i]),
      };
    },
    saida: pontos(saida),
    entrada: pontos(entrada),
    max,
    causado: saida.reduce((a, b) => a + b, 0),
    recebido: entrada.reduce((a, b) => a + b, 0),
  };
}
export function contagens(eventos: Evento[]) {
  const mapa = new Map<number, number>();
  for (const e of eventos) if (categoria(e) === "Suporte") mapa.set(e[4], (mapa.get(e[4]) ?? 0) + 1);
  return Array.from(mapa, ([id, n]) => ({ id, n, nome: habilidade(id) })).sort((a, b) => b.n - a.n);
}
