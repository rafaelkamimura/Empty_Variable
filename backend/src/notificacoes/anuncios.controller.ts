import { BadRequestException, Body, ConflictException, Controller, Get, Post } from "@nestjs/common";
import type { Usuario } from "@prisma/client";
import { AuditoriaService } from "../auditoria/auditoria.service.js";
import { Papeis, UsuarioAtual } from "../auth/decoradores.js";
import { booleano, objeto, texto } from "../comum/validacao.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { DadosAnuncio } from "./eventos.js";
import { NotificacoesService } from "./notificacoes.service.js";

/** Limites do anúncio: cabem com folga no título (256) e na descrição (4096) de um embed do Discord. */
export const MAXIMO_TITULO_ANUNCIO = 100;
export const MAXIMO_MENSAGEM_ANUNCIO = 2000;
/** Quantos anúncios a tela lista (os mais recentes; a fila apaga os confirmados depois da retenção). */
export const ANUNCIOS_LISTADOS = 20;

/** Texto de várias linhas: mantém as quebras, sem espaço no fim das linhas nem mais de uma linha em branco seguida. */
function mensagemDoAnuncio(valor: unknown): string {
  if (typeof valor !== "string") throw new BadRequestException("Mensagem é obrigatória.");
  const limpa = valor
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (limpa.length < 1 || limpa.length > MAXIMO_MENSAGEM_ANUNCIO) {
    throw new BadRequestException(`Mensagem deve ter entre 1 e ${MAXIMO_MENSAGEM_ANUNCIO} caracteres.`);
  }
  return limpa;
}

/**
 * Anúncios no Discord escritos pelo admin. O anúncio entra na fila de notificações como aviso de canal
 * (`ANUNCIO`, em ./eventos.ts) e o nag4eyes o publica no canal de anúncios na próxima busca. Este
 * sistema não fala com o Discord: a tela mostra o desfecho que o bot confirmou.
 */
@Controller("admin/anuncios")
@Papeis("ADMIN")
export class AnunciosController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificacoes: NotificacoesService,
    private readonly auditoria: AuditoriaService,
  ) {}

  /** Os anúncios mais recentes, com o desfecho da entrega. */
  @Get()
  async listar() {
    const linhas = await this.prisma.notificacao.findMany({
      where: { tipo: "ANUNCIO" },
      orderBy: { criadaEm: "desc" },
      take: ANUNCIOS_LISTADOS,
      select: { id: true, dados: true, status: true, motivoFalha: true, criadaEm: true, confirmadaEm: true },
    });
    return linhas.map(({ dados, ...linha }) => {
      const { autorDiscordId: _semUso, ...anuncio } = dados as unknown as DadosAnuncio;
      return { ...linha, ...anuncio };
    });
  }

  /** Corpo: `{ titulo, mensagem, mencionarTodos }`. Devolve o id do anúncio na fila. */
  @Post()
  async publicar(@Body() corpo: unknown, @UsuarioAtual() admin: Usuario): Promise<{ id: string }> {
    const b = objeto(corpo);
    const dados: DadosAnuncio = {
      titulo: texto(b["titulo"], "Título", 3, MAXIMO_TITULO_ANUNCIO),
      mensagem: mensagemDoAnuncio(b["mensagem"]),
      mencionarTodos: booleano(b["mencionarTodos"], "mencionarTodos"),
      autor: admin.globalName ?? admin.discordUsername,
      autorDiscordId: admin.discordId,
    };
    return this.prisma.$transaction(async (tx) => {
      const id = await this.notificacoes.registrarAvisoCanal(tx, { tipo: "ANUNCIO", dados });
      if (id === null) {
        throw new ConflictException(
          "A integração com o bot do Discord está desligada: não há quem publique o anúncio.",
        );
      }
      await this.auditoria.registrar(
        {
          usuarioId: admin.id,
          acao: "ANUNCIO_PUBLICADO",
          entidade: "notificacao",
          entidadeId: id,
          depois: dados,
        },
        tx,
      );
      return { id };
    });
  }
}
