import type { ResultadoDaBusca, ResumoDoRadar } from "@betel/radar";
import { lerExportacao } from "@betel/radar/node";
import { Inject, Injectable, Logger, type OnModuleInit, ServiceUnavailableException } from "@nestjs/common";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { CONFIGURACAO, type Configuracao } from "../configuracao.js";
import { buscarNosGuias, prepararBusca, type SecaoBuscavel } from "./busca.js";

/** Um arquivo da exportação pronto para servir. */
export interface ArquivoDoRadar {
  tipo: string;
  conteudo: Buffer;
  /** O mesmo conteúdo em gzip; null no que já é comprimido. */
  gzip: Buffer | null;
  /** Fraco: vale para o conteúdo com e sem gzip. */
  etag: string;
}

interface Carregado {
  resumo: ResumoDoRadar;
  arquivos: ReadonlyMap<string, ArquivoDoRadar>;
  busca: readonly SecaoBuscavel[];
}

/** Só a API usa: a busca devolve trechos, e o arquivo inteiro não vai ao navegador. */
const ARQUIVO_DA_BUSCA = "busca-guias.json";

/**
 * D66: dados do Radar RO LATAM, lidos e conferidos uma vez quando a API sobe. Ficam em memória, já
 * comprimidos, porque só mudam com um deploy. Sem os dados, ou com dados que não passam na
 * conferência, só as rotas do Radar param; o resto do sistema continua.
 */
@Injectable()
export class RadarService implements OnModuleInit {
  private readonly log = new Logger("Radar");
  private carregado: Carregado | null = null;

  constructor(@Inject(CONFIGURACAO) private readonly config: Configuracao) {}

  onModuleInit(): void {
    const pasta = this.config.radarDir;
    if (pasta === null || !existsSync(join(pasta, "manifesto.json"))) {
      this.log.warn("Sem os dados do Radar: as rotas /api/radar vão responder 503.");
      return;
    }
    try {
      this.carregado = this.carregar(pasta);
      const { commit, gerado, contagens } = this.carregado.resumo;
      this.log.log(
        `Dados carregados: ${contagens.conteudos} conteúdos e ${contagens.guias} guias, ` +
          `conferidos em ${gerado}, commit ${commit?.slice(0, 7) ?? "não informado"}.`,
      );
    } catch (e) {
      this.log.error(e instanceof Error ? e.message : String(e));
    }
  }

  resumo(): ResumoDoRadar {
    return this.dados().resumo;
  }

  /** null quando a exportação não tem o arquivo. */
  arquivo(nome: string): ArquivoDoRadar | null {
    return this.dados().arquivos.get(nome) ?? null;
  }

  buscar(busca: string): ResultadoDaBusca {
    return buscarNosGuias(this.dados().busca, busca);
  }

  private dados(): Carregado {
    if (this.carregado === null)
      throw new ServiceUnavailableException("O Radar não está disponível neste servidor.");
    return this.carregado;
  }

  private carregar(pasta: string): Carregado {
    const { dados, arquivos } = lerExportacao(pasta);
    const { manifesto } = dados;
    const prontos = new Map<string, ArquivoDoRadar>();
    for (const [nome, conteudo] of arquivos) {
      if (nome === ARQUIVO_DA_BUSCA) continue;
      const imagem = nome.endsWith(".png");
      prontos.set(nome, {
        tipo: imagem ? "image/png" : "application/json; charset=utf-8",
        conteudo,
        gzip: imagem ? null : gzipSync(conteudo),
        etag: `W/"${manifesto.arquivos[nome]?.sha256}"`,
      });
    }
    return {
      resumo: {
        commit: manifesto.commit,
        gerado: manifesto.gerado,
        pesquisa_outros: manifesto.pesquisa_outros,
        contagens: manifesto.contagens,
      },
      arquivos: prontos,
      busca: prepararBusca(dados.busca),
    };
  }
}
