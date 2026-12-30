import type { ResultadoDaBusca, ResumoDoRadar } from "@betel/radar";
import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Module,
  NotFoundException,
  Param,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { RadarService } from "./radar.service.js";

const ID_DO_GUIA = /^[a-z0-9-]{1,120}$/;
const MINIMO_DA_BUSCA = 2;
const MAXIMO_DA_BUSCA = 100;
/** O navegador guarda, mas pergunta antes de usar: um deploy com dados novos aparece na hora. */
const CACHE = "private, no-cache";

/**
 * D65/D66: `GET /api/radar/…`, os dados do Radar RO LATAM. Exige sessão, como o resto do sistema: o
 * Radar é privado, e por isso nada dele fica nos arquivos estáticos do site, que abrem sem login.
 */
@Controller("radar")
export class RadarController {
  constructor(private readonly radar: RadarService) {}

  /** De quando são os dados e quantos são. */
  @Get("manifesto")
  @Header("Cache-Control", CACHE)
  manifesto(): ResumoDoRadar {
    return this.radar.resumo();
  }

  /** Servidores, conteúdos, roadmap, mudanças, divergências e as listas de guias e de sistemas. */
  @Get("indice")
  indice(@Req() req: Request, @Res() res: Response): void {
    this.enviar("indice.json", req, res);
  }

  @Get("pesquisas")
  pesquisas(@Req() req: Request, @Res() res: Response): void {
    this.enviar("pesquisas.json", req, res);
  }

  @Get("guias/:id")
  guia(@Param("id") id: string, @Req() req: Request, @Res() res: Response): void {
    if (!ID_DO_GUIA.test(id)) throw new BadRequestException("Guia inválido.");
    this.enviar(`guias/${id}.json`, req, res);
  }

  /** Trechos dos guias com todas as palavras de `q`, sem diferenciar acento nem maiúscula. */
  @Get("busca")
  @Header("Cache-Control", CACHE)
  busca(@Query("q") q: unknown): ResultadoDaBusca {
    const busca = typeof q === "string" ? q.trim() : "";
    if (busca.length < MINIMO_DA_BUSCA || busca.length > MAXIMO_DA_BUSCA)
      throw new BadRequestException(`q deve ter de ${MINIMO_DA_BUSCA} a ${MAXIMO_DA_BUSCA} caracteres.`);
    return this.radar.buscar(busca);
  }

  /** Sistemas, receitas, origens, efeitos e a posição de cada ícone na folha. */
  @Get("simulador")
  simulador(@Req() req: Request, @Res() res: Response): void {
    this.enviar("simulador.json", req, res);
  }

  /** Folha de ícones (PNG). */
  @Get("icones")
  icones(@Req() req: Request, @Res() res: Response): void {
    this.enviar("icones.png", req, res);
  }

  private enviar(nome: string, req: Request, res: Response): void {
    const arquivo = this.radar.arquivo(nome);
    if (arquivo === null) throw new NotFoundException("O Radar não tem esse arquivo.");
    res.setHeader("ETag", arquivo.etag);
    res.setHeader("Cache-Control", CACHE);
    res.setHeader("Vary", "Accept-Encoding");
    if (req.fresh) {
      res.status(304).end();
      return;
    }
    res.setHeader("Content-Type", arquivo.tipo);
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (arquivo.gzip !== null && req.acceptsEncodings("gzip") === "gzip") {
      res.setHeader("Content-Encoding", "gzip");
      res.send(arquivo.gzip);
      return;
    }
    res.send(arquivo.conteudo);
  }
}

@Module({ controllers: [RadarController], providers: [RadarService] })
export class RadarModule {}
