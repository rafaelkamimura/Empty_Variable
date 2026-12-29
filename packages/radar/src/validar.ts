// Confere uma exportação do Radar: forma de cada arquivo e referências entre eles.
// Campo que este site não conhece é aceito e ignorado (ver `FORMATO` em tipos.ts).
import {
  CONFIANCAS,
  SERVIDORES,
  SITUACOES_LATAM,
  TIPOS_DE_MUDANCA,
  type Bloco,
  type CelulaDoGuia,
  type Conteudo,
  type Custo,
  type Divergencia,
  type EfeitoDaPeca,
  type Entrada,
  type Exportacao,
  type Fabricacao,
  type Fonte,
  type GrupoDeReceitas,
  type Guia,
  type Icones,
  type Indice,
  type ItemDoRoadmap,
  type Linha,
  type ListaDoGuia,
  type Manifesto,
  type Mudanca,
  type Origem,
  type Pesquisa,
  type Receita,
  type Refino,
  type Reset,
  type ResumoDoGuia,
  type ResumoDoSistema,
  type Roadmap,
  type Servidor,
  type Simulador,
  type Sistema,
  type Slot,
  type Subida,
  type TabelaDeGrau,
  type TabelaDoConteudo,
  type Trecho,
  type TrechoDeBusca,
  type Trimestre,
  type Variante,
} from "./tipos.js";

// ---------- peças ----------

interface Checa {
  (v: unknown, onde: string, erros: string[]): void;
  opcional?: false;
}
interface ChecaOpcional {
  (v: unknown, onde: string, erros: string[]): void;
  opcional: true;
}
/** Uma checagem por campo do tipo: esquecer um campo, ou errar se ele é opcional, não compila. */
type Campos<T> = { [K in keyof T]-?: object extends Pick<T, K> ? ChecaOpcional : Checa };

function mostra(v: unknown): string {
  const s = JSON.stringify(v) as string | undefined;
  return s === undefined ? "nada" : s.length > 60 ? `${s.slice(0, 60)}…` : s;
}
const folha =
  (nome: string, ok: (v: unknown) => boolean): Checa =>
  (v, onde, erros) => {
    if (!ok(v)) erros.push(`${onde}: esperava ${nome}, veio ${mostra(v)}`);
  };
const padrao = (nome: string, re: RegExp): Checa => folha(nome, (v) => typeof v === "string" && re.test(v));
const umDe = (valores: readonly string[]): Checa =>
  folha(valores.join(" ou "), (v) => typeof v === "string" && valores.includes(v));

const texto = folha("texto", (v) => typeof v === "string");
const textoCheio = folha("texto preenchido", (v) => typeof v === "string" && v.trim() !== "");
const logico = folha("verdadeiro ou falso", (v) => typeof v === "boolean");
const numero = folha("número a partir de zero", (v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
const inteiro = folha("inteiro a partir de zero", (v) => Number.isInteger(v) && (v as number) >= 0);
const positivo = folha("inteiro positivo", (v) => Number.isInteger(v) && (v as number) > 0);
const fracao = folha("chance de 0 a 1", (v) => typeof v === "number" && v >= 0 && v <= 1);
const chanceDoReset = folha("chance acima de 0 e até 1", (v) => typeof v === "number" && v > 0 && v <= 1);
const porcento = folha("chance de 0 a 100", (v) => typeof v === "number" && v >= 0 && v <= 100);
// O id de seção é cortado em 60 letras e pode terminar em hífen.
const id = padrao("id em minúsculas", /^[a-z0-9][a-z0-9-]*$/);
const dia = padrao("dia AAAA-MM-DD", /^\d{4}-\d{2}-\d{2}$/);
const data = padrao("data AAAA-MM ou AAAA-MM-DD", /^\d{4}-\d{2}(-\d{2})?$/);
const sha256 = padrao("SHA-256", /^[0-9a-f]{64}$/);
// Vai para href: só http e https.
const url = padrao("endereço http(s)", /^https?:\/\/[^\s"<>]+$/);

const ouNulo =
  (c: Checa): Checa =>
  (v, onde, erros) => {
    if (v !== null) c(v, onde, erros);
  };
const opc = (c: Checa): ChecaOpcional =>
  Object.assign(
    (v: unknown, onde: string, erros: string[]) => {
      if (v !== undefined) c(v, onde, erros);
    },
    { opcional: true as const },
  );
const lista =
  (c: Checa, minimo = 0): Checa =>
  (v, onde, erros) => {
    if (!Array.isArray(v)) return void erros.push(`${onde}: esperava lista, veio ${mostra(v)}`);
    if (v.length < minimo) erros.push(`${onde}: lista vazia`);
    v.forEach((x, i) => c(x, `${onde}[${i}]`, erros));
  };
const tupla =
  (cs: Checa[], opcionais = 0): Checa =>
  (v, onde, erros) => {
    if (!Array.isArray(v) || v.length > cs.length || v.length < cs.length - opcionais)
      return void erros.push(`${onde}: esperava ${cs.length} valores, veio ${mostra(v)}`);
    v.forEach((x, i) => cs[i]?.(x, `${onde}[${i}]`, erros));
  };
function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const mapa =
  (chave: RegExp, c: Checa): Checa =>
  (v, onde, erros) => {
    if (!ehObjeto(v)) return void erros.push(`${onde}: esperava objeto, veio ${mostra(v)}`);
    for (const [k, x] of Object.entries(v)) {
      if (!chave.test(k)) erros.push(`${onde}: chave inesperada ${mostra(k)}`);
      c(x, `${onde}.${k}`, erros);
    }
  };
const objeto =
  <T extends object>(campos: Campos<T>): Checa =>
  (v, onde, erros) => {
    if (!ehObjeto(v)) return void erros.push(`${onde}: esperava objeto, veio ${mostra(v)}`);
    for (const [k, c] of Object.entries<Checa | ChecaOpcional>(campos)) c(v[k], `${onde}.${k}`, erros);
  };

const ITEM = /^\d+$/;
const secao = tupla([id, id]);
const quantidades = mapa(
  ITEM,
  folha("quantidade acima de zero", (v) => typeof v === "number" && v > 0),
);
const custo: Campos<Custo> = { c: quantidades, z: numero };
const fontes = lista(objeto<Fonte>({ t: texto, u: url }));

// ---------- manifesto e índice ----------

const manifesto = objeto<Manifesto>({
  formato: positivo,
  commit: ouNulo(padrao("commit", /^[0-9a-f]{40}$/)),
  gerado: dia,
  pesquisa_outros: dia,
  contagens: objeto({
    conteudos: inteiro,
    guias: inteiro,
    mudancas: inteiro,
    pesquisas: inteiro,
    divergencias: inteiro,
    sistemas: inteiro,
  }),
  motor: sha256,
  arquivos: mapa(/^(guias\/)?[a-z0-9-]+\.(json|png)$/, objeto({ bytes: positivo, sha256 })),
});

const conteudo = objeto<Conteudo>({
  id,
  titulo: textoCheio,
  titulo_curto: textoCheio,
  categoria: texto,
  status_latam: umDe(SITUACOES_LATAM),
  situacao_latam: texto,
  previsao_latam: opc(texto),
  anunciado: opc(texto),
  data_ref: opc(data),
  datas: objeto<Conteudo["datas"]>({
    kRO: ouNulo(data),
    jRO: ouNulo(data),
    twRO: ouNulo(data),
    iRO: ouNulo(data),
    thRO: ouNulo(data),
    LATAM: ouNulo(data),
  }),
  resumo: texto,
  requisitos: texto,
  destaques: lista(texto),
  divergencias: lista(texto),
  pendencias: lista(texto),
  nomes_latam: opc(lista(texto)),
  tabelas: opc(
    lista(
      objeto<TabelaDoConteudo>({
        titulo: texto,
        colunas: lista(texto, 1),
        linhas: lista(lista(texto)),
        nota: opc(texto),
      }),
    ),
  ),
  depende_de: lista(id),
  fontes,
});
const resumoDoGuia: Campos<ResumoDoGuia> = { id, no: id, titulo: textoCheio, curto: textoCheio };
const resumoDoSistema: Campos<ResumoDoSistema> = {
  id,
  nome: textoCheio,
  curto: textoCheio,
  quando: texto,
  no: id,
  guia: secao,
  talvez: opc(textoCheio),
};
const roadmap = objeto<Roadmap>({
  anunciado: texto,
  fonte: objeto<Fonte>({ t: texto, u: url }),
  aviso: texto,
  trimestres: lista(
    objeto<Trimestre>({
      id: textoCheio,
      nome: textoCheio,
      periodo: texto,
      itens: lista(objeto<ItemDoRoadmap>({ texto, nos: lista(id), nota: opc(texto) })),
    }),
  ),
  fora: lista(objeto({ id, nota: texto })),
});
const indice = objeto<Indice>({
  servidores: lista(objeto<Servidor>({ id: umDe(SERVIDORES), nivel: texto, episodio: texto }), 1),
  conteudos: lista(conteudo, 1),
  roadmap,
  mudancas: lista(
    objeto<Mudanca>({
      data: dia,
      tipo: umDe(TIPOS_DE_MUDANCA),
      titulo: textoCheio,
      texto,
      nos: lista(id),
      fontes,
    }),
  ),
  divergencias: lista(objeto<Divergencia>({ grupo: texto, texto, nos: lista(id) })),
  guias: lista(objeto(resumoDoGuia), 1),
  sistemas: lista(objeto(resumoDoSistema)),
});
const pesquisas = lista(
  objeto<Pesquisa>({
    id: textoCheio,
    data: dia,
    pergunta: textoCheio,
    resposta: texto,
    confianca: umDe(CONFIANCAS),
    como: texto,
    aberto: lista(texto),
    nos: lista(id),
    fontes,
  }),
);

// ---------- guias ----------

type DoTipo<U, T> = Omit<Extract<U, { tipo: T }>, "tipo">;
/** Escolhe a checagem pelo campo `tipo`; tipo desconhecido é erro, para nada sumir da tela. */
const porTipo =
  (tipos: Record<string, Checa>): Checa =>
  (v, onde, erros) => {
    const tipo = ehObjeto(v) ? v["tipo"] : undefined;
    const c = typeof tipo === "string" && Object.hasOwn(tipos, tipo) ? tipos[tipo] : undefined;
    if (c) c(v, onde, erros);
    else erros.push(`${onde}: tipo desconhecido, veio ${mostra(v)}`);
  };
const filhos: Checa = (v, onde, erros) => lista(trecho)(v, onde, erros);
const comFilhos = objeto<{ filhos: Trecho[] }>({ filhos });
const trechoMarcado = porTipo({
  negrito: comFilhos,
  italico: comFilhos,
  riscado: comFilhos,
  codigo: comFilhos,
  quebra: () => undefined,
  link: objeto<DoTipo<Trecho, "link">>({ url, filhos }),
  guia: objeto<DoTipo<Trecho, "guia">>({ guia: id, filhos }),
});
const trecho: Checa = (v, onde, erros) => {
  if (typeof v !== "string") trechoMarcado(v, onde, erros);
};
const listaDoGuia: Checa = (v, onde, erros) =>
  objeto<Omit<ListaDoGuia, "tipo">>({
    ordenada: logico,
    itens: lista(objeto<ListaDoGuia["itens"][number]>({ filhos, lista: opc(listaDoGuia) }), 1),
  })(v, onde, erros);
const nivelDeTitulo = folha("nível de título de 2 a 5", (v) => [2, 3, 4, 5].includes(v as number));
const bloco = porTipo({
  titulo: objeto<DoTipo<Bloco, "titulo">>({ nivel: nivelDeTitulo, id, filhos }),
  paragrafo: objeto<DoTipo<Bloco, "paragrafo">>({ filhos, fonte: opc(logico) }),
  pre: objeto<DoTipo<Bloco, "pre">>({ texto }),
  citacao: objeto<DoTipo<Bloco, "citacao">>({ paragrafos: lista(filhos) }),
  tabela: objeto<DoTipo<Bloco, "tabela">>({
    cabecalho: lista(filhos, 1),
    linhas: lista(lista(objeto<CelulaDoGuia>({ filhos, num: opc(logico) }))),
  }),
  lista: listaDoGuia,
});
const guia = objeto<Guia>({
  ...resumoDoGuia,
  indice: lista(objeto({ nivel: nivelDeTitulo, id, titulo: textoCheio })),
  blocos: lista(bloco, 1),
});
const busca = lista(
  objeto<TrechoDeBusca>({
    guia: id,
    secao: folha("id ou vazio", (v) => typeof v === "string"),
    titulo: textoCheio,
    texto,
  }),
);

// ---------- simulador ----------

const idDeLinha = textoCheio;
const linha = objeto<Linha>({
  id: idDeLinha,
  nome: textoCheio,
  niveis: lista(tupla([positivo, textoCheio, textoCheio], 1), 1),
  g: opc(texto),
  en: opc(texto),
  soSubindo: opc(logico),
});
const slot = objeto<Slot>({
  n: positivo,
  linhas: lista(linha, 1),
  entrar: lista(
    objeto<Entrada>({
      ...custo,
      r: textoCheio,
      tipo: umDe(["sorteio", "escolha"]),
      tab: opc(lista(tupla([idDeLinha, positivo, porcento]), 1)),
      so: opc(lista(idDeLinha)),
    }),
    1,
  ),
  subir: lista(
    objeto<Subida>({
      ...custo,
      de: positivo,
      r: opc(texto),
      so: opc(lista(idDeLinha)),
      res: lista(tupla([fracao, inteiro, idDeLinha], 1), 1),
    }),
  ),
});
const variante = objeto<Variante>({
  id: textoCheio,
  nome: texto,
  pecas: lista(tupla([positivo, textoCheio, texto])),
  fabricar: lista(
    objeto<Fabricacao>({
      ...custo,
      r: textoCheio,
      peca: opc(positivo),
      onde: opc(texto),
      de: opc(positivo),
      alternativa: opc(logico),
      vira: opc(tupla([id, positivo, textoCheio])),
    }),
  ),
  slots: lista(slot),
  reset: ouNulo(objeto<Reset>({ ...custo, p: chanceDoReset })),
  refino: opc(objeto<Refino>({ ...custo, r: textoCheio, de: inteiro, ate: positivo })),
});
const gemas = lista(objeto({ q: positivo, z: numero }));
const simulador = objeto<Simulador>({
  sistemas: lista(
    objeto<Sistema>({
      ...resumoDoSistema,
      resumo: texto,
      avisos: lista(texto),
      variantes: lista(variante, 1),
    }),
    1,
  ),
  receitas: lista(
    objeto<GrupoDeReceitas>({
      grupo: textoCheio,
      onde: texto,
      guia: secao,
      itens: lista(
        objeto<Receita>({
          p: positivo,
          m: quantidades,
          z: numero,
          nota: opc(texto),
          manual: opc(texto),
          servidor: opc(texto),
        }),
      ),
    }),
  ),
  materiais: mapa(ITEM, textoCheio),
  origens: mapa(
    ITEM,
    lista(
      objeto<Origem>({
        k: textoCheio,
        t: textoCheio,
        p: opc(texto),
        u: opc(url),
        m: opc(lista(tupla([positivo, textoCheio, texto]))),
        g: opc(secao),
      }),
    ),
  ),
  semOrigem: mapa(ITEM, textoCheio),
  efeitos: mapa(
    ITEM,
    objeto<EfeitoDaPeca>({ d: texto, l: lista(tupla([texto, texto])), g: secao, n: opc(texto) }),
  ),
  grau: objeto<TabelaDeGrau>({
    guia: secao,
    nomes: lista(textoCheio, 1),
    refinos: lista(tupla([textoCheio, textoCheio]), 1),
    chance: lista(mapa(ITEM, porcento), 1),
    gema: lista(positivo, 1),
    comum: gemas,
    segura: gemas,
    bencao: objeto({ id: positivo, por: lista(positivo), max: inteiro }),
  }),
  icones: objeto<Icones>({ colunas: positivo, lado: positivo, ids: mapa(ITEM, inteiro) }),
});

// ---------- referências ----------

function conferirReferencias(e: Exportacao, erros: string[]): void {
  const { indice: ind, simulador: sim } = e;
  const unicos = (onde: string, ids: string[]): Set<string> => {
    const s = new Set<string>();
    for (const x of ids) {
      if (s.has(x)) erros.push(`${onde}: id repetido ${x}`);
      s.add(x);
    }
    return s;
  };
  const nos = unicos(
    "conteúdos",
    ind.conteudos.map((c) => c.id),
  );
  const guias = unicos(
    "guias",
    ind.guias.map((g) => g.id),
  );
  const trimestres = unicos(
    "trimestres",
    ind.roadmap.trimestres.map((t) => t.id),
  );
  const nosDe = (onde: string, ids: string[]): void => {
    for (const x of ids) if (!nos.has(x)) erros.push(`${onde}: conteúdo desconhecido ${x}`);
  };

  const secoes = new Map<string, Set<string>>();
  for (const g of Object.values(e.guias)) {
    const ids = g.blocos.flatMap((b) => (b.tipo === "titulo" ? [b.id] : []));
    secoes.set(g.id, unicos(`guia ${g.id}`, ids));
  }
  const alvo = (onde: string, [g, s]: readonly [string, string]): void => {
    if (!secoes.get(g)?.has(s)) erros.push(`${onde}: seção desconhecida ${g}#${s}`);
  };

  for (const c of ind.conteudos) {
    nosDe(`conteúdo ${c.id}`, c.depende_de);
    if (c.previsao_latam !== undefined && !trimestres.has(c.previsao_latam))
      erros.push(`conteúdo ${c.id}: trimestre desconhecido ${c.previsao_latam}`);
    for (const t of c.tabelas ?? [])
      if (t.linhas.some((l) => l.length !== t.colunas.length))
        erros.push(`conteúdo ${c.id}: tabela torta em ${t.titulo}`);
  }
  for (const t of ind.roadmap.trimestres) for (const i of t.itens) nosDe(`roadmap ${t.id}`, i.nos);
  nosDe(
    "fora do roadmap",
    ind.roadmap.fora.map((f) => f.id),
  );
  for (const m of ind.mudancas) nosDe(`mudança ${m.titulo}`, m.nos);
  for (const d of ind.divergencias) nosDe(`divergência ${d.grupo}`, d.nos);
  for (const p of e.pesquisas) nosDe(`pesquisa ${p.id}`, p.nos);

  for (const g of ind.guias) {
    nosDe(`guia ${g.id}`, [g.no]);
    if (e.guias[g.id]?.id !== g.id) erros.push(`guia ${g.id}: falta o arquivo do guia`);
  }
  for (const [nome, g] of Object.entries(e.guias)) {
    if (!guias.has(nome)) erros.push(`guia ${nome}: fora do índice`);
    for (const t of g.indice) alvo(`índice do guia ${nome}`, [g.id, t.id]);
    for (const x of linksDeGuia(g.blocos))
      if (!guias.has(x)) erros.push(`guia ${nome}: link para guia desconhecido ${x}`);
    for (const b of g.blocos)
      if (b.tipo === "tabela" && b.linhas.some((l) => l.length !== b.cabecalho.length))
        erros.push(`guia ${nome}: tabela torta`);
  }
  for (const t of e.busca) {
    if (t.secao) alvo("busca", [t.guia, t.secao]);
    else if (!guias.has(t.guia)) erros.push(`busca: guia desconhecido ${t.guia}`);
  }

  const sistemas = unicos(
    "sistemas",
    sim.sistemas.map((s) => s.id),
  );
  if (ind.sistemas.map((s) => s.id).join() !== [...sistemas].join())
    erros.push("sistemas: o índice e o simulador não têm a mesma lista");
  for (const s of sim.sistemas) {
    nosDe(`sistema ${s.id}`, [s.no]);
    alvo(`sistema ${s.id}`, s.guia);
    if (!["hoje", "fora"].includes(s.quando) && !trimestres.has(s.quando))
      erros.push(`sistema ${s.id}: trimestre desconhecido ${s.quando}`);
    for (const v of s.variantes) conferirVariante(`${s.id}/${v.id}`, v, sim, erros);
  }
  for (const g of sim.receitas) alvo(`receitas ${g.grupo}`, g.guia);
  for (const [i, l] of Object.entries(sim.origens)) for (const o of l) if (o.g) alvo(`origem de ${i}`, o.g);
  for (const [i, x] of Object.entries(sim.efeitos)) alvo(`efeito de ${i}`, x.g);
  alvo("grau", sim.grau.guia);
  const degraus = sim.grau.nomes.length - 1;
  const { chance, gema, comum, segura, bencao } = sim.grau;
  if ([chance, gema, comum, segura, bencao.por].some((l) => l.length !== degraus))
    erros.push(`grau: esperava ${degraus} etapas em todas as listas`);

  const n = e.manifesto.contagens;
  const veio: Record<keyof typeof n, number> = {
    conteudos: ind.conteudos.length,
    guias: ind.guias.length,
    mudancas: ind.mudancas.length,
    pesquisas: e.pesquisas.length,
    divergencias: ind.divergencias.length,
    sistemas: sim.sistemas.length,
  };
  for (const k of Object.keys(veio) as (keyof typeof n)[])
    if (n[k] !== veio[k]) erros.push(`contagem de ${k}: o manifesto diz ${n[k]}, vieram ${veio[k]}`);
}

/** O que faria o motor falhar ou contar errado: linha ou nível que não existe, sorteio sem tabela. */
function conferirVariante(onde: string, v: Variante, sim: Simulador, erros: string[]): void {
  for (const f of v.fabricar) {
    if (!f.vira) continue;
    const [sistema, peca] = f.vira;
    const destino = sim.sistemas.find((s) => s.id === sistema);
    if (!destino?.variantes.some((x) => x.pecas.some((p) => p[0] === peca)))
      erros.push(`${onde}: reforma para peça desconhecida ${sistema}/${peca}`);
  }
  for (const s of v.slots) {
    const niveis = new Map(s.linhas.map((l) => [l.id, l.niveis.length]));
    const tem = (l: string, n: number): boolean => n >= 1 && n <= (niveis.get(l) ?? 0);
    const linhasDe = (so: string[] | undefined): void => {
      for (const l of so ?? [])
        if (!niveis.has(l)) erros.push(`${onde} slot ${s.n}: linha desconhecida ${l}`);
    };
    for (const e of s.entrar) {
      linhasDe(e.so);
      if (e.tipo === "sorteio" && !e.tab) erros.push(`${onde} slot ${s.n}: sorteio sem tabela`);
      for (const [l, n] of e.tab ?? [])
        if (!tem(l, n)) erros.push(`${onde} slot ${s.n}: sorteio leva a ${l} nível ${n}, que não existe`);
    }
    for (const a of s.subir) {
      linhasDe(a.so);
      for (const l of a.so ?? niveis.keys())
        for (const [, n, outra] of a.res)
          if (tem(l, a.de) && !tem(outra ?? l, n))
            erros.push(`${onde} slot ${s.n}: subida leva a ${outra ?? l} nível ${n}, que não existe`);
    }
  }
}

/** Ids dos guias citados nos blocos. */
export function linksDeGuia(blocos: Bloco[]): Set<string> {
  const ids = new Set<string>();
  const ver = (ts: Trecho[]): void => {
    for (const t of ts) {
      if (typeof t === "string" || t.tipo === "quebra") continue;
      if (t.tipo === "guia") ids.add(t.guia);
      ver(t.filhos);
    }
  };
  const verLista = (l: ListaDoGuia): void => {
    for (const i of l.itens) {
      ver(i.filhos);
      if (i.lista) verLista(i.lista);
    }
  };
  for (const b of blocos) {
    if (b.tipo === "lista") verLista(b);
    else if (b.tipo === "citacao") b.paragrafos.forEach(ver);
    else if (b.tipo === "tabela") {
      b.cabecalho.forEach(ver);
      for (const l of b.linhas) for (const c of l) ver(c.filhos);
    } else if (b.tipo !== "pre") ver(b.filhos);
  }
  return ids;
}

/** Só o manifesto. Serve para recusar um formato desconhecido antes de ler o resto. */
export function validarManifesto(v: unknown): string[] {
  const erros: string[] = [];
  manifesto(v, "manifesto", erros);
  return erros;
}

/** Lista de problemas; vazia quando a exportação pode ser usada. */
export function validarExportacao(v: { [K in keyof Exportacao]: unknown }): string[] {
  const erros = validarManifesto(v.manifesto);
  indice(v.indice, "indice", erros);
  pesquisas(v.pesquisas, "pesquisas", erros);
  mapa(/^[a-z0-9-]+$/, guia)(v.guias, "guias", erros);
  busca(v.busca, "busca", erros);
  simulador(v.simulador, "simulador", erros);
  // As referências só fazem sentido quando a forma está certa.
  if (!erros.length) conferirReferencias(v as Exportacao, erros);
  return erros;
}
