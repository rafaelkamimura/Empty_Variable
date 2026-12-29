// Contas do Simulador. O build cola este arquivo dentro do radar.html (sem os "export"), e testes.mjs importa daqui.
// Custo é sempre um objeto { z: zeny, [id do material]: quantidade }.
export function soma(a, b, k = 1) { for (const i in b) a[i] = (a[i] || 0) + b[i] * k; return a; }
export function custoDe(x) { return soma({ z: x.z || 0 }, x.c || {}); }
export const serve = (x, linha) => !x.so || x.so.includes(linha);
export const slotDe = (v, n) => v.slots.find(s => s.n === +n);
export const linhaDe = (slot, id) => slot.linhas.find(l => l.id === id);
export const acoes = (slot, linha, nivel) => slot.subir.filter(a => a.de === nivel && serve(a, linha));
export const valor = (custo, precos) => { let v = 0, q = 0; for (const i in custo) { if (i === "z") v += custo[i]; else { v += custo[i] * (precos[i] || 0); q += custo[i]; } } return v + q * 1e-6; };

/** Estados que dá para alcançar a partir de linha@nivel. O alvo encerra a busca. */
function alcanca(slot, linha, nivel, chegou) {
  const fila = [[linha, nivel]], vistos = new Map([[linha + "@" + nivel, 0]]), est = [[linha, nivel]]; let achou = chegou(linha, nivel);
  while (fila.length) {
    const [l, n] = fila.shift(); if (chegou(l, n)) continue;
    for (const a of acoes(slot, l, n)) for (const [p, m, l2] of a.res) {
      const k = (l2 || l) + "@" + m; if (!p || vistos.has(k)) continue;
      vistos.set(k, est.length); est.push([l2 || l, m]); fila.push([l2 || l, m]); if (chegou(l2 || l, m)) achou = true;
    }
  }
  return { est, idx: vistos, achou };
}
/** Resolve A·x = b por eliminação de Gauss com pivô. */
function resolve(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14) return null;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  return x;
}
/** Visitas esperadas a cada estado, da largada ao alvo, seguindo a rota (índice da ação por estado). */
function visitas(slot, est, idx, chegou, rota, ini) {
  const n = est.length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j))), b = Array(n).fill(0); b[ini] = 1;
  est.forEach(([l, m], i) => { if (chegou(l, m)) return; const a = acoes(slot, l, m)[rota[i]]; if (a) for (const [p, k, l2] of a.res) A[idx.get((l2 || l) + "@" + k)][i] -= p; });
  return resolve(A, b);
}
/**
 * Custo médio para levar a linha do nível "de" ao "alvo" (ou mais).
 * escolhas: { nível: índice da ação } fixado pelo usuário; o resto usa a rota mais barata pelos preços.
 */
export function subida(slot, linha, de, alvo, { linhaFinal = linha, escolhas = {}, precos = {} } = {}) {
  const chegou = (l, n) => l === linhaFinal && n >= alvo;
  if (chegou(linha, de)) return { custo: { z: 0 }, tentativas: 0, rota: {}, passos: [] };
  const { est, idx, achou } = alcanca(slot, linha, de, chegou);
  if (!achou) return null;
  const ops = est.map(([l, n]) => chegou(l, n) ? [] : acoes(slot, l, n));
  const fixo = est.map(([l, n], i) => l === linha && ops[i][escolhas[n]] ? escolhas[n] : -1);
  // começa pelo que mais avança e melhora a rota até parar de mudar
  const nota = a => a.res.reduce((s, [p, n]) => s + p * n, 0);
  const rota = ops.map((o, i) => fixo[i] >= 0 ? fixo[i] : o.reduce((m, a, k) => nota(a) > nota(o[m]) ? k : m, 0));
  const cv = ops.map(o => o.map(a => valor(custoDe(a), precos)));
  for (let volta = 0; volta < 30; volta++) {
    const n = est.length, A = [], b = [];
    est.forEach(([l, m], i) => { const r = Array(n).fill(0); r[i] = 1; let bi = 0; if (!chegou(l, m) && ops[i].length) { const a = ops[i][rota[i]]; bi = cv[i][rota[i]]; for (const [p, k, l2] of a.res) r[idx.get((l2 || l) + "@" + k)] -= p; } A.push(r); b.push(bi); });
    const V = resolve(A, b); if (!V) break;
    let mudou = false;
    est.forEach(([l], i) => { if (fixo[i] >= 0 || ops[i].length < 2) return;
      const q = ops[i].map((a, k) => cv[i][k] + a.res.reduce((s, [p, m, l2]) => s + p * V[idx.get((l2 || l) + "@" + m)], 0));
      const m = q.reduce((x, y, k) => y < q[x] * (1 - 1e-9) ? k : x, rota[i]); if (m !== rota[i]) { rota[i] = m; mudou = true; } });
    if (!mudou) break;
  }
  const N = visitas(slot, est, idx, chegou, rota, 0); if (!N) return null;
  const custo = { z: 0 }, passos = []; let tentativas = 0; const r = {};
  est.forEach(([l, n], i) => { if (chegou(l, n) || !ops[i].length || !(N[i] > 1e-12)) return; const a = ops[i][rota[i]]; soma(custo, custoDe(a), N[i]); tentativas += N[i]; if (l === linha) r[n] = rota[i]; passos.push({ linha: l, de: n, vezes: N[i], acao: a, opcoes: ops[i], i: rota[i] }); });
  passos.sort((a, b) => (a.linha === linha ? 0 : 1) - (b.linha === linha ? 0 : 1) || a.de - b.de);
  return { custo, tentativas, rota: r, passos };
}

/** Resultados do sorteio que servem à meta de um slot, com o que falta subir depois de cada um. */
function aceitos(slot, m, precos) {
  const e = slot.entrar[m.via || 0]; if (!e) return null;
  const alvoDe = l => Math.min(m.alvo || 1, linhaDe(slot, l).niveis.length);
  if (e.tipo === "escolha") {
    const l = m.linhas[0], ini = linhaDe(slot, l).soSubindo ? slot.linhas.find(x => !x.soSubindo).id : l;
    const s = subida(slot, ini, 1, alvoDe(l), { linhaFinal: l, escolhas: m.rota, precos });
    return s && { q: 1, itens: [{ p: 1, linha: l, ini, nivel: 1, s }], e };
  }
  const itens = [];
  for (const [l, n, p] of e.tab) {
    if (!m.linhas.includes(l) || n < (m.min || 1)) continue;
    const s = subida(slot, l, n, alvoDe(l), { escolhas: m.rota, precos }); if (s) itens.push({ p: p / 100, linha: l, ini: l, nivel: n, s });
  }
  const q = itens.reduce((s, i) => s + i.p, 0);
  return q > 0 ? { q, itens, e } : null;
}
/**
 * Custo médio da meta inteira. meta = [{ n, linhas, min, alvo, via, rota }], na ordem dos slots.
 * Slot sorteado que não serve obriga a resetar e refazer todos; as subidas ficam para o fim.
 */
export function custoMeta(v, meta, { precos = {}, base = [] } = {}) {
  const partes = meta.map(m => ({ m, slot: slotDe(v, m.n), a: aceitos(slotDe(v, m.n), m, precos) }));
  const ruim = partes.find(p => !p.a); if (ruim) return { erro: `O slot ${ruim.m.n} não chega a essa meta.` };
  const ciclos = 1 / partes.reduce((s, p) => s * p.a.q, 1), resets = ciclos - 1;
  if (resets > 1e-9 && !v.reset) return { erro: "Esse sorteio não tem reset." };
  const total = { z: 0 }; let chega = ciclos; const etapas = [];
  for (const b of base) { soma(total, custoDe(b), b.vezes || 1); etapas.push({ tipo: "base", r: b.r, vezes: b.vezes || 1, custo: soma({}, custoDe(b), b.vezes || 1) }); }
  for (const p of partes) {
    const c = soma({}, custoDe(p.a.e), chega); soma(total, c);
    etapas.push({ tipo: "entrar", n: p.m.n, vezes: chega, q: p.a.q, custo: c, sorteio: p.a.e.tipo === "sorteio" }); chega *= p.a.q;
  }
  if (resets > 1e-9) { const c = soma({}, custoDe(v.reset), resets / v.reset.p); soma(total, c); etapas.push({ tipo: "reset", vezes: resets / v.reset.p, custo: c }); }
  for (const p of partes) {
    const c = { z: 0 }; let vezes = 0, passos = null;
    for (const i of p.a.itens) { soma(c, i.s.custo, i.p / p.a.q); vezes += i.s.tentativas * i.p / p.a.q; if (!passos || i.s.passos.length > passos.length) passos = i.s.passos; }
    if (vezes > 1e-9) { soma(total, c); etapas.push({ tipo: "subir", n: p.m.n, vezes, custo: c, passos }); }
  }
  return { total, ciclos, resets, etapas, sorte: ciclos > 1 + 1e-9 || etapas.some(e => e.passos && e.passos.some(x => x.acao.res.length > 1)) };
}

/** Repete a meta muitas vezes e devolve os custos de cada rodada (null quando demoraria demais). */
export function rodadas(v, meta, { precos = {}, base = [], n = 2000, passos = 5e6, rnd = Math.random } = {}) {
  const partes = meta.map(m => ({ m, slot: slotDe(v, m.n), a: aceitos(slotDe(v, m.n), m, precos) })); if (partes.some(p => !p.a)) return null;
  const Q = partes.reduce((s, p) => s * p.a.q, 1), out = [];
  const ent = partes.map(p => custoDe(p.a.e)), rst = v.reset && custoDe(v.reset);
  // chance de cada volta perdida parar em cada slot
  let ac = 1; const falha = partes.map(p => { const x = ac * (1 - p.a.q); ac *= p.a.q; return x; }), tf = falha.reduce((s, x) => s + x, 0);
  const geo = p => p >= 1 ? 1 : 1 + Math.floor(Math.log(1 - rnd()) / Math.log(1 - p));
  const caminho = partes.map(p => p.a.itens.map(i => { const t = new Map(); i.s.passos.forEach(x => t.set(x.linha + "@" + x.de, { c: x.acao, k: x })); return t; }));
  let gasto = 0;
  for (let r = 0; r < n; r++) {
    if (gasto > passos) break;
    const c = { z: 0 }; for (const b of base) soma(c, custoDe(b), b.vezes || 1);
    const F = geo(Q) - 1, vezes = partes.map(() => 1);
    if (F <= 300) { for (let f = 0; f < F; f++) { let x = rnd() * tf, i = 0; while (i < falha.length - 1 && (x -= falha[i]) > 0) i++; for (let j = 0; j <= i; j++) vezes[j]++; } gasto += F; }
    else { let resto = F; partes.forEach((_, i) => { vezes[i] += resto; resto -= F * falha[i] / tf; }); }
    partes.forEach((_, i) => soma(c, ent[i], vezes[i]));
    if (F && rst) { let t = 0; if (F <= 300) for (let f = 0; f < F; f++) t += geo(v.reset.p); else t = F / v.reset.p; soma(c, rst, t); }
    partes.forEach((p, i) => {
      let x = rnd() * p.a.q, k = 0; while (k < p.a.itens.length - 1 && (x -= p.a.itens[k].p) > 0) k++;
      const it = p.a.itens[k], t = caminho[i][k], cont = new Map(); let l = it.ini, nv = it.nivel;
      for (;;) { const a = t.get(l + "@" + nv); if (!a) break; cont.set(a.c, (cont.get(a.c) || 0) + 1); gasto++; let y = rnd(), z = 0; while (z < a.c.res.length - 1 && (y -= a.c.res[z][0]) > 0) z++; const s = a.c.res[z]; nv = s[1]; if (s[2]) l = s[2]; if (gasto > passos * 1.5) return; }
      cont.forEach((q, a) => soma(c, custoDe(a), q));
    });
    if (gasto > passos * 1.5) break;
    out.push(c);
  }
  return out.length >= 200 ? out : null;
}
export function percentil(lista, id, p) { const a = lista.map(c => c[id] || 0).sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; }

/** Sorteia um resultado da tabela [linha, nível, chance %]. */
export function sorteia(tab, rnd = Math.random) { let x = rnd() * tab.reduce((s, t) => s + t[2], 0); for (const t of tab) if ((x -= t[2]) < 0) return t; return tab[tab.length - 1]; }
export function tenta(acao, rnd = Math.random) { let x = rnd(); for (const r of acao.res) if ((x -= r[0]) < 0) return r; return acao.res[acao.res.length - 1]; }

/**
 * Abre um custo em materiais básicos. receitas: { id: { m, z } }; fazer: ids que o usuário fabrica em vez de comprar;
 * uma troca circular (Energias de estação) para no item que já está sendo feito; estoque: o que ele já tem (gasto primeiro). Devolve o que falta juntar, o que fabricar e o zeny.
 */
export function abre(custo, receitas, fazer, estoque = {}) {
  const tem = { ...estoque }, falta = {}, fabrica = {}, usado = {}; let z = custo.z || 0, zc = 0;
  const pede = (id, q, vem) => {
    const u = Math.min(tem[id] || 0, q); if (u > 0) { tem[id] -= u; usado[id] = (usado[id] || 0) + u; q -= u; }
    if (q <= 1e-9) return;
    const r = receitas[id];
    if (r && fazer.has(+id) && !vem.includes(+id)) { fabrica[id] = (fabrica[id] || 0) + q; z += q * r.z; zc += q * r.z; for (const m in r.m) pede(m, q * r.m[m], [...vem, +id]); }
    else falta[id] = (falta[id] || 0) + q;
  };
  for (const id in custo) if (id !== "z") pede(id, custo[id], []);
  return { falta, fabrica, usado, z, zenyDeCraft: zc };
}

/** Grau: chance por refino, custo médio por etapa. */
export function grau(tab, { de, para, refino, modo, bencao = 0 }) {
  const etapas = [], total = { z: 0 }; let sobrevive = 1, tentativas = 0;
  for (let g = de; g < para; g++) {
    const p0 = tab.chance[g][refino]; if (!p0) return { erro: `Com esse refino não dá para tentar o grau ${tab.nomes[g + 1]}.` };
    const p = Math.min(100, p0 + bencao) / 100, x = tab[modo][g], c = { z: x.z, [tab.gema[g]]: x.q }; if (bencao) c[tab.bencao.id] = bencao * tab.bencao.por[g];
    const vezes = modo === "segura" ? 1 / p : 1; soma(total, c, vezes); tentativas += vezes; sobrevive *= modo === "segura" ? 1 : p;
    etapas.push({ de: g, p, vezes, custo: soma({}, c, vezes) });
  }
  return { etapas, total, tentativas, sobrevive };
}

/** Soma de n sorteios geométricos: quantas tentativas até acertar n vezes, com chance p cada. Muitos acertos usam a curva normal. */
function geoN(n, p, rnd) {
  if (n <= 0) return 0; if (p >= 1) return n;
  if (n > 5e4) return Math.max(n, Math.round(n / p + Math.sqrt(n * (1 - p)) / p * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())));
  let t = 0; const l = Math.log(1 - p); for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.log(1 - rnd()) / l); return t;
}
/** "Repetir até sair": ps = chance de servir em cada slot, na ordem, até o pedido. Os anteriores começam prontos; toda falha reseta tudo. */
export function repeteAte(ps, pReset, rnd = Math.random) {
  const tent = ps.map(() => 0); let falhas = 0, precisa = 1;
  for (let i = ps.length - 1; i >= 0; i--) { tent[i] = geoN(precisa, ps[i], rnd); falhas += tent[i] - precisa; precisa = i === ps.length - 1 ? tent[i] - 1 : tent[i]; }
  return { tent, resets: geoN(falhas, pReset, rnd) };
}
