// Leitura da exportação em disco. Só para Node: a web usa a entrada principal do pacote.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FORMATO, type Exportacao, type Manifesto } from "./tipos.js";
import { validarExportacao, validarManifesto } from "./validar.js";

const FIXOS = ["busca-guias.json", "icones.png", "indice.json", "pesquisas.json", "simulador.json"];
const GUIA = /^guias\/([a-z0-9-]+)\.json$/;

/** Exportação pequena com dados inventados, para testes e para quem não tem acesso ao Radar. */
export const PASTA_DO_EXEMPLO = fileURLToPath(new URL("../exemplo/", import.meta.url));

/** A pasta não tem uma exportação que este site saiba usar. */
export class ErroDaExportacao extends Error {
  constructor(readonly problemas: string[]) {
    const resto = problemas.length - 20;
    super(
      [
        "Exportação do Radar recusada:",
        ...problemas.slice(0, 20),
        ...(resto > 0 ? [`e mais ${resto}`] : []),
      ].join("\n- "),
    );
    this.name = "ErroDaExportacao";
  }
}

export interface ExportacaoLida {
  dados: Exportacao;
  /** Conteúdo de cada arquivo do manifesto, para servir sem gerar de novo. */
  arquivos: Map<string, Buffer>;
}

/** SHA-256 do motor sem depender de como o git grava as quebras de linha; igual ao do manifesto. */
export function hashDoMotor(codigo: string): string {
  return createHash("sha256").update(codigo.replace(/\r\n/g, "\n")).digest("hex");
}

function json(nome: string, b: Buffer): unknown {
  try {
    return JSON.parse(b.toString("utf8"));
  } catch {
    throw new ErroDaExportacao([`${nome}: não é JSON válido`]);
  }
}
function ler(pasta: string, nome: string): Buffer {
  try {
    return readFileSync(join(pasta, nome));
  } catch {
    throw new ErroDaExportacao([`${nome}: não foi possível ler em ${pasta}`]);
  }
}

/** Lê e confere uma exportação inteira. Lança `ErroDaExportacao` com a lista de problemas. */
export function lerExportacao(pasta: string): ExportacaoLida {
  const bruto = json("manifesto.json", ler(pasta, "manifesto.json"));
  const formato = (bruto as Partial<Manifesto> | null)?.formato;
  if (typeof formato === "number" && formato !== FORMATO)
    throw new ErroDaExportacao([`formato ${formato}; este site lê o formato ${FORMATO}`]);
  const problemas = validarManifesto(bruto);
  if (problemas.length) throw new ErroDaExportacao(problemas);
  const manifesto = bruto as Manifesto;

  for (const f of FIXOS) if (!manifesto.arquivos[f]) problemas.push(`${f}: falta no manifesto`);
  const arquivos = new Map<string, Buffer>();
  for (const [nome, esperado] of Object.entries(manifesto.arquivos)) {
    if (!FIXOS.includes(nome) && !GUIA.test(nome)) continue;
    const b = ler(pasta, nome);
    if (createHash("sha256").update(b).digest("hex") !== esperado.sha256)
      problemas.push(`${nome}: o conteúdo não bate com o manifesto`);
    arquivos.set(nome, b);
  }
  if (problemas.length) throw new ErroDaExportacao(problemas);

  const de = (nome: string): unknown => json(nome, arquivos.get(nome) ?? Buffer.alloc(0));
  const guias: Record<string, unknown> = {};
  for (const nome of arquivos.keys()) {
    const id = GUIA.exec(nome)?.[1];
    if (id) guias[id] = de(nome);
  }
  const dados = {
    manifesto,
    indice: de("indice.json"),
    pesquisas: de("pesquisas.json"),
    guias,
    busca: de("busca-guias.json"),
    simulador: de("simulador.json"),
  };
  problemas.push(...validarExportacao(dados));
  if (problemas.length) throw new ErroDaExportacao(problemas);
  return { dados: dados as Exportacao, arquivos };
}
