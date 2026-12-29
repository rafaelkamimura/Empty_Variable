// Gera `exemplo/`: uma exportação pequena no mesmo formato da real, com dados INVENTADOS. É o que os
// testes, o CI e quem não tem acesso ao repositório do Radar usam. Nada aqui descreve o jogo.
//
// Uso (a partir de packages/radar): node scripts/gerar-exemplo.mjs
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const PACOTE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PASTA = join(PACOTE, "exemplo");
const FORMATO = 1;
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const fonte = (t) => ({ t, u: `https://example.com/${t.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` });

// ---------- conteúdos ----------

const SEM_DATAS = { kRO: null, jRO: null, twRO: null, iRO: null, thRO: null, LATAM: null };
const conteudo = (id, titulo, extra) => ({
  id,
  titulo,
  titulo_curto: titulo,
  categoria: "sistema",
  status_latam: "nao-lancado",
  situacao_latam: "Texto de exemplo sobre a situação no LATAM.",
  datas: { ...SEM_DATAS },
  resumo: `Resumo inventado de ${titulo}.`,
  requisitos: "Nível de base 100.",
  destaques: ["Primeiro destaque de exemplo.", "Segundo destaque de exemplo."],
  divergencias: [],
  pendencias: [],
  depende_de: [],
  fontes: [fonte("Fonte de exemplo")],
  ...extra,
});
const conteudos = [
  conteudo("masmorra-de-exemplo", "Masmorra de Exemplo", {
    categoria: "dungeon",
    status_latam: "lancado",
    datas: {
      kRO: "2020-01-15",
      jRO: "2020-08-04",
      twRO: "2020-06-10",
      iRO: "2021-02-01",
      thRO: null,
      LATAM: "2022-03-08",
    },
    nomes_latam: ["Masmorra de Exemplo"],
  }),
  conteudo("episodio-de-exemplo", "Episódio de Exemplo", {
    categoria: "episodio",
    status_latam: "parcial",
    datas: { ...SEM_DATAS, kRO: "2021-05", LATAM: "2023-10" },
    depende_de: ["masmorra-de-exemplo"],
    pendencias: ["Falta confirmar se a segunda parte chegou."],
  }),
  conteudo("aneis-de-exemplo", "Anéis de Exemplo", {
    categoria: "equipamento",
    previsao_latam: "2027-T1",
    datas: { ...SEM_DATAS, kRO: "2022-04-20", twRO: "2023-01-11" },
    depende_de: ["episodio-de-exemplo"],
    divergencias: ["Duas fontes dão datas diferentes para o twRO."],
    tabelas: [
      {
        titulo: "Tabela de exemplo",
        colunas: ["Item", "Quantidade", "Chance"],
        linhas: [
          ["Pó de Exemplo", "2", "60%"],
          ["Pedra de Exemplo", "1", "40%"],
        ],
        nota: "Valores inventados.",
      },
    ],
  }),
  conteudo("arma-de-exemplo", "Arma de Exemplo", {
    categoria: "equipamento",
    previsao_latam: "2027-T2",
    datas: { ...SEM_DATAS, kRO: "2023-07-05", jRO: "2024-02-06", twRO: "2024-01-10", iRO: "2024-09-01" },
  }),
  conteudo("plano-de-exemplo", "Plano de Exemplo", {
    anunciado: "2027",
    data_ref: "2027-06",
    pendencias: ["Só existe o anúncio."],
  }),
  conteudo("classe-de-exemplo", "Classe de Exemplo", {
    categoria: "classe",
    datas: { ...SEM_DATAS, kRO: "2025-11-19" },
    depende_de: ["arma-de-exemplo"],
  }),
];

const roadmap = {
  anunciado: "2026-12-01",
  fonte: fonte("Roadmap de exemplo"),
  aviso: "O roadmap de exemplo não promete datas.",
  trimestres: [
    {
      id: "2027-T1",
      nome: "1º tri/2027",
      periodo: "janeiro a março",
      itens: [
        { texto: "Anéis de Exemplo", nos: ["aneis-de-exemplo"], nota: "Leitura provável, não confirmada." },
      ],
    },
    {
      id: "2027-T2",
      nome: "2º tri/2027",
      periodo: "abril a junho",
      itens: [{ texto: "Arma de Exemplo", nos: ["arma-de-exemplo"] }],
    },
  ],
  fora: [{ id: "classe-de-exemplo", nota: "O roadmap de exemplo não cita." }],
};

const mudancas = [
  ["2026-12-20", "pagina", "Página de exemplo atualizada", []],
  ["2026-12-18", "correcao", "Correção de exemplo", ["aneis-de-exemplo"]],
  ["2026-12-10", "cliente", "Atualização de cliente de exemplo", ["arma-de-exemplo"]],
  ["2026-12-01", "roadmap", "Roadmap de exemplo publicado", ["aneis-de-exemplo", "arma-de-exemplo"]],
  ["2026-11-15", "sistema", "Sistema de exemplo alterado", []],
  ["2026-11-02", "lancamento", "Lançamento de exemplo", ["masmorra-de-exemplo"]],
].map(([data, tipo, titulo, nos]) => ({
  data,
  tipo,
  titulo,
  texto: `Texto inventado: ${titulo.toLowerCase()}.`,
  nos,
  fontes: nos.length ? [fonte("Aviso de exemplo")] : [],
}));

const pesquisas = [
  ["oficial", "A Masmorra de Exemplo já chegou?", []],
  ["cruzada", "Quantos Pós de Exemplo cada tentativa gasta?", []],
  ["estimativa", "Quando a Arma de Exemplo chega?", ["Não há data no roadmap de exemplo."]],
  ["aberta", "A Classe de Exemplo vem para o LATAM?", ["Nenhuma fonte responde."]],
].map(([confianca, pergunta, aberto], i) => ({
  id: `P${String(i + 1).padStart(3, "0")}`,
  data: `2026-12-${String(20 - i)}`,
  pergunta,
  resposta: "Resposta inventada para o exemplo.",
  confianca,
  como: "Comparação inventada entre duas páginas de exemplo.",
  aberto,
  nos: [conteudos[i].id],
  fontes: aberto.length ? [] : [fonte("Página de exemplo")],
}));

// ---------- guias ----------

const negrito = (...filhos) => ({ tipo: "negrito", filhos });
const link = (t) => ({ tipo: "link", url: fonte(t).u, filhos: [t] });
const titulo = (nivel, id, t) => ({ tipo: "titulo", nivel, id, filhos: [t] });
const p = (...filhos) => ({ tipo: "paragrafo", filhos });
const guias = [
  {
    id: "aneis-de-exemplo",
    no: "aneis-de-exemplo",
    titulo: "Anéis de Exemplo: guia completo",
    curto: "Anéis de Exemplo",
    blocos: [
      p(
        "Texto de abertura com ",
        negrito("negrito e ", link("link dentro")),
        " e ",
        {
          tipo: "guia",
          guia: "arma-de-exemplo",
          filhos: ["Arma de Exemplo"],
        },
        ".",
      ),
      titulo(2, "como-conseguir", "Como conseguir"),
      {
        tipo: "lista",
        ordenada: true,
        itens: [
          {
            filhos: ["Fale com o NPC de exemplo em ", { tipo: "codigo", filhos: ["exemplo 100 100"] }, "."],
            lista: { tipo: "lista", ordenada: false, itens: [{ filhos: ["Leve 2 Pós de Exemplo."] }] },
          },
          { filhos: ["Escolha o anel."] },
        ],
      },
      { tipo: "citacao", paragrafos: [["Aviso de exemplo."], ["Segundo parágrafo do aviso."]] },
      titulo(3, "chances", "Chances"),
      {
        tipo: "tabela",
        cabecalho: [["Encanto"], ["Chance"]],
        linhas: [
          [{ filhos: [negrito("Fogo")] }, { filhos: ["60%"], num: true }],
          [{ filhos: ["Gelo"] }, { filhos: ["40%"], num: true }],
        ],
      },
      { ...p("Fontes: ", link("Página de exemplo")), fonte: true },
    ],
  },
  {
    id: "arma-de-exemplo",
    no: "arma-de-exemplo",
    titulo: "Arma de Exemplo: guia completo",
    curto: "Arma de Exemplo",
    blocos: [
      titulo(2, "melhorias", "Melhorias"),
      p(
        "Primeira linha",
        { tipo: "quebra" },
        "segunda linha com ",
        { tipo: "italico", filhos: ["itálico"] },
        " e ",
        {
          tipo: "riscado",
          filhos: ["texto riscado"],
        },
        ".",
      ),
      titulo(3, "grau", "Grau"),
      { tipo: "pre", texto: "linha 1 de exemplo\nlinha 2 de exemplo" },
      titulo(4, "materiais", "Materiais"),
      p("Materiais inventados."),
      titulo(5, "detalhe", "Detalhe"),
      p("Detalhe inventado."),
    ],
  },
].map(({ blocos, ...g }) => ({
  ...g,
  indice: blocos
    .filter((b) => b.tipo === "titulo" && b.nivel <= 3)
    .map((b) => ({ nivel: b.nivel, id: b.id, titulo: b.filhos[0] })),
  blocos,
}));
const busca = [
  ["aneis-de-exemplo", "", "Introdução", "Texto de abertura com negrito e link dentro e Arma de Exemplo."],
  [
    "aneis-de-exemplo",
    "como-conseguir",
    "Como conseguir",
    "Fale com o NPC de exemplo em exemplo 100 100. · Leve 2 Pós de Exemplo. · Escolha o anel. · Aviso de exemplo. · Segundo parágrafo do aviso.",
  ],
  [
    "aneis-de-exemplo",
    "chances",
    "Chances",
    "Encanto · Chance · Fogo · 60% · Gelo · 40% · Fontes: Página de exemplo",
  ],
  ["arma-de-exemplo", "melhorias", "Melhorias", "Primeira linha segunda linha com itálico e texto riscado."],
  ["arma-de-exemplo", "grau", "Grau", "linha 1 de exemplo linha 2 de exemplo"],
  ["arma-de-exemplo", "materiais", "Materiais", "Materiais inventados."],
  ["arma-de-exemplo", "detalhe", "Detalhe", "Detalhe inventado."],
].map(([guia, secao, titulo, texto]) => ({ guia, secao, titulo, texto }));

// ---------- simulador ----------

const PO = 900001;
const PEDRA = 900002;
const GEMA = 900003;
const BENCAO = 900004;
const RARO = 900005;
const ANEL = 910001;
const ESPADA = 910002;
const materiais = {
  [PO]: "Pó de Exemplo",
  [PEDRA]: "Pedra de Exemplo",
  [GEMA]: "Gema de Exemplo",
  [BENCAO]: "Bênção de Exemplo",
  [RARO]: "Item Raro de Exemplo",
};
const niveis = (item, nome, n) => Array.from({ length: n }, (_, i) => [item + i, `${nome} +${i + 1}`]);
const resumos = [
  {
    id: "aneis-de-exemplo",
    nome: "Anéis de Exemplo",
    curto: "Anéis",
    quando: "2027-T1",
    no: "aneis-de-exemplo",
    guia: ["aneis-de-exemplo", "chances"],
    talvez: "se vierem junto com o episódio",
  },
  {
    id: "arma-de-exemplo",
    nome: "Arma de Exemplo",
    curto: "Arma",
    quando: "2027-T2",
    no: "arma-de-exemplo",
    guia: ["arma-de-exemplo", "melhorias"],
  },
];
const sistemas = [
  {
    // Dois slots sorteados: errar qualquer um obriga a resetar os dois.
    ...resumos[0],
    resumo: "Dois encantos sorteados, com reset que pode falhar.",
    avisos: ["Chances inventadas."],
    variantes: [
      {
        id: "unica",
        nome: "",
        pecas: [[ANEL, "Anel de Exemplo", "acessório"]],
        fabricar: [
          {
            r: "Fabricar o anel",
            c: { [PEDRA]: 3 },
            z: 1000,
            peca: ANEL,
            onde: "NPC de exemplo.",
            vira: ["arma-de-exemplo", ESPADA, "Transformar em arma"],
          },
        ],
        slots: [
          {
            n: 2,
            linhas: [
              { id: "fogo", nome: "Fogo", niveis: niveis(920001, "Fogo", 3) },
              { id: "gelo", nome: "Gelo", en: "Ice", niveis: niveis(920011, "Gelo", 3) },
            ],
            entrar: [
              {
                r: "Sortear",
                tipo: "sorteio",
                c: { [PO]: 2 },
                z: 500,
                tab: [
                  ["fogo", 1, 60],
                  ["gelo", 1, 40],
                ],
              },
            ],
            subir: [
              {
                de: 1,
                c: { [PO]: 1 },
                z: 100,
                res: [
                  [0.5, 2],
                  [0.5, 1],
                ],
              },
              {
                de: 2,
                c: { [PO]: 1 },
                z: 200,
                res: [
                  [0.25, 3],
                  [0.75, 1],
                ],
              },
            ],
          },
          {
            n: 1,
            linhas: [
              { id: "FOR", nome: "FOR", g: "Atributo", niveis: [[920021, "FOR +1", "Raro"]] },
              { id: "SOR", nome: "SOR", g: "Atributo", niveis: [[920031, "SOR +1"]] },
            ],
            entrar: [
              {
                r: "Sortear",
                tipo: "sorteio",
                c: { [PEDRA]: 1 },
                z: 0,
                tab: [
                  ["FOR", 1, 20],
                  ["SOR", 1, 80],
                ],
              },
            ],
            subir: [],
          },
        ],
        reset: { c: { [PEDRA]: 1 }, z: 1000, p: 0.5 },
      },
    ],
  },
  {
    // Encanto escolhido, sem sorteio nem reset; uma linha só se alcança subindo.
    ...resumos[1],
    resumo: "Um encanto escolhido, que pode virar outro.",
    avisos: [],
    variantes: [
      {
        id: "espada",
        nome: "Espada",
        pecas: [[ESPADA, "Espada de Exemplo", ""]],
        fabricar: [{ r: "Reformar o anel", c: { [PO]: 5 }, z: 0, peca: ESPADA, de: ANEL, alternativa: true }],
        slots: [
          {
            n: 4,
            linhas: [
              { id: "comum", nome: "Comum", niveis: niveis(920041, "Comum", 2) },
              { id: "nobre", nome: "Nobre", niveis: [[920051, "Nobre +1"]], soSubindo: true },
            ],
            entrar: [{ r: "Colocar", tipo: "escolha", c: { [PO]: 1 }, z: 0, so: ["comum"] }],
            subir: [
              { de: 1, r: "Melhorar", c: { [PO]: 2 }, z: 0, so: ["comum"], res: [[1, 2]] },
              { de: 2, r: "Enobrecer", c: { [RARO]: 1 }, z: 0, so: ["comum"], res: [[1, 1, "nobre"]] },
            ],
          },
        ],
        reset: null,
        refino: { r: "Refinador de exemplo, de +9 a +12", c: { [PEDRA]: 1 }, z: 0, de: 9, ate: 12 },
      },
    ],
  },
];
const receitas = [
  {
    grupo: "Materiais de exemplo",
    onde: "NPC de exemplo.",
    guia: ["arma-de-exemplo", "materiais"],
    itens: [
      { p: PEDRA, m: { [PO]: 10 }, z: 100, nota: "Nota inventada." },
      { p: GEMA, m: { [PEDRA]: 2 }, z: 50, servidor: "servidor de exemplo" },
      { p: BENCAO, m: { [PO]: 1 }, z: 0, manual: "Não compensa no exemplo." },
    ],
  },
];
const origens = {
  [PO]: [
    {
      k: "Drop",
      t: "Masmorra de Exemplo",
      u: fonte("Mapa de exemplo").u,
      m: [[930001, "Monstro de Exemplo", "12,5%"]],
    },
    { k: "Missão", t: "Missão diária de exemplo", g: ["aneis-de-exemplo", "como-conseguir"] },
  ],
  [BENCAO]: [{ k: "Caixa", t: "Caixa de exemplo", p: "3%" }],
};
const semOrigem = { [RARO]: "Nenhuma fonte de exemplo diz onde conseguir." };
const efeitos = {
  [ANEL]: {
    d: "Nv 100 · acessório",
    l: [
      ["Sempre", "ATQ +10"],
      ["+9", "Dano +1%"],
    ],
    g: ["aneis-de-exemplo", "chances"],
    n: "Efeito inventado.",
  },
  [ESPADA]: { d: "Nv 100 · arma", l: [["Sempre", "ATQ +100"]], g: ["arma-de-exemplo", "melhorias"] },
};
const etapas = (qs, zs) => qs.map((q, i) => ({ q, z: zs[i] }));
const grau = {
  guia: ["arma-de-exemplo", "grau"],
  nomes: ["sem grau", "D", "C", "B", "A"],
  refinos: [
    ["11", "+11"],
    ["12", "+12 ou mais"],
  ],
  chance: [{ 11: 50, 12: 80 }, { 11: 40, 12: 70 }, { 11: 30, 12: 60 }, { 12: 50 }],
  gema: [GEMA, GEMA, GEMA, GEMA],
  comum: etapas([1, 1, 1, 2], [1000, 2000, 3000, 4000]),
  segura: etapas([5, 5, 5, 10], [5000, 10000, 15000, 20000]),
  bencao: { id: BENCAO, por: [1, 2, 3, 4], max: 10 },
};

// ---------- folha de ícones ----------

const COLUNAS = 4;
const LADO = 24;
const comIcone = [
  ...Object.keys(materiais).map(Number),
  ANEL,
  ESPADA,
  ...sistemas.flatMap((s) =>
    s.variantes.flatMap((v) => v.slots.flatMap((t) => t.linhas.flatMap((l) => l.niveis.map((n) => n[0])))),
  ),
];

/** Quadrados de cores diferentes, com borda transparente, em PNG RGBA. */
function folhaDeIcones(quantos) {
  const largura = COLUNAS * LADO;
  const altura = Math.ceil(quantos / COLUNAS) * LADO;
  const pixels = Buffer.alloc(altura * (largura * 4 + 1));
  for (let y = 0; y < altura; y++)
    for (let x = 0; x < largura; x++) {
      const i = Math.floor(y / LADO) * COLUNAS + Math.floor(x / LADO);
      const borda = [x % LADO, y % LADO].some((v) => v < 3 || v >= LADO - 3);
      if (i >= quantos || borda) continue;
      pixels.set(
        [60 + ((i * 67) % 180), 60 + ((i * 131) % 180), 60 + ((i * 29) % 180), 255],
        y * (largura * 4 + 1) + 1 + x * 4,
      );
    }
  const parte = (tipo, dados) => {
    const corpo = Buffer.concat([Buffer.from(tipo, "latin1"), dados]);
    const b = Buffer.alloc(corpo.length + 8);
    b.writeUInt32BE(dados.length, 0);
    corpo.copy(b, 4);
    b.writeUInt32BE(crc32(corpo), corpo.length + 4);
    return b;
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho.set([8, 6, 0, 0, 0], 8);
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    assinatura,
    parte("IHDR", cabecalho),
    parte("IDAT", deflateSync(pixels)),
    parte("IEND", Buffer.alloc(0)),
  ]);
}

/** Refaz a pasta `exemplo/`. */
export function gerarExemplo() {
  const json = (v) => Buffer.from(JSON.stringify(v));
  const arquivos = {
    "indice.json": json({
      servidores: [
        ["kRO", "200/50"],
        ["jRO", "200/50"],
        ["twRO", "190/50"],
        ["iRO", "180/45"],
        ["thRO", "180/45"],
        ["LATAM", "170/40"],
      ].map(([id, nivel]) => ({ id, nivel, episodio: "Episódio de Exemplo" })),
      conteudos,
      roadmap,
      mudancas,
      divergencias: [
        { grupo: "Datas", texto: "Duas fontes de exemplo discordam.", nos: ["aneis-de-exemplo"] },
      ],
      guias: guias.map(({ id, no, titulo, curto }) => ({ id, no, titulo, curto })),
      sistemas: resumos,
    }),
    "pesquisas.json": json(pesquisas),
    "busca-guias.json": json(busca),
    "simulador.json": json({
      sistemas,
      receitas,
      materiais,
      origens,
      semOrigem,
      efeitos,
      grau,
      icones: { colunas: COLUNAS, lado: LADO, ids: Object.fromEntries(comIcone.map((id, i) => [id, i])) },
    }),
    "icones.png": folhaDeIcones(comIcone.length),
    ...Object.fromEntries(guias.map((g) => [`guias/${g.id}.json`, json(g)])),
  };
  const motor = readFileSync(join(PACOTE, "vendor", "motor.mjs"), "utf8").replace(/\r\n/g, "\n");
  const manifesto = json({
    formato: FORMATO,
    commit: null,
    gerado: "2026-12-20",
    pesquisa_outros: "2026-12-15",
    contagens: {
      conteudos: conteudos.length,
      guias: guias.length,
      mudancas: mudancas.length,
      pesquisas: pesquisas.length,
      divergencias: 1,
      sistemas: sistemas.length,
    },
    motor: sha256(motor),
    arquivos: Object.fromEntries(
      Object.keys(arquivos)
        .sort()
        .map((n) => [n, { bytes: arquivos[n].length, sha256: sha256(arquivos[n]) }]),
    ),
  });
  rmSync(PASTA, { recursive: true, force: true });
  mkdirSync(join(PASTA, "guias"), { recursive: true });
  for (const [n, b] of Object.entries({ ...arquivos, "manifesto.json": manifesto }))
    writeFileSync(join(PASTA, n), b);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  gerarExemplo();
  console.log("Exemplo gerado.");
}
