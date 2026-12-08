import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import type { Evento, Prisma, Usuario } from "@prisma/client";
import { AuditoriaService } from "../auditoria/auditoria.service.js";
import { Papeis, UsuarioAtual } from "../auth/decoradores.js";
import { booleano, objeto, uuid } from "../comum/validacao.js";
import { PrismaService, type Tx } from "../prisma/prisma.service.js";
import { type ConteudoEvento, lerConteudo, slugDoTitulo } from "./conteudo-evento.js";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const resumoDoEvento = {
  id: true,
  slug: true,
  titulo: true,
  chamada: true,
  resumo: true,
  destaques: true,
  publicadoEm: true,
  atualizadoEm: true,
} as const;

const podeGerir = (usuario: Usuario) => usuario.papel !== "MEMBRO";

function dadosDoConteudo(conteudo: ConteudoEvento) {
  return {
    titulo: conteudo.titulo,
    chamada: conteudo.chamada,
    resumo: conteudo.resumo,
    rodape: conteudo.rodape,
    destaques: conteudo.destaques as unknown as Prisma.InputJsonValue,
    secoes: conteudo.secoes as unknown as Prisma.InputJsonValue,
  };
}

/** Primeiro endereço livre: o do título ou, se já existir, com um número no fim. */
async function slugLivre(tx: Tx, titulo: string): Promise<string> {
  const base = slugDoTitulo(titulo);
  const usados = new Set(
    (await tx.evento.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(
      (evento) => evento.slug,
    ),
  );
  if (!usados.has(base)) return base;
  for (let n = 2; ; n++) if (!usados.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** Leitura para qualquer membro logado: só o que está publicado (o gestor também vê os rascunhos). */
@Controller("eventos")
class EventosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  listar(@UsuarioAtual() usuario: Usuario) {
    return this.prisma.evento.findMany({
      where: podeGerir(usuario) ? {} : { publicadoEm: { not: null } },
      select: resumoDoEvento,
      orderBy: [{ publicadoEm: { sort: "desc", nulls: "first" } }, { criadoEm: "desc" }],
      take: 100,
    });
  }

  @Get(":slug")
  async ver(@Param("slug") slug: string, @UsuarioAtual() usuario: Usuario) {
    const evento = SLUG.test(slug) ? await this.prisma.evento.findUnique({ where: { slug } }) : null;
    if (!evento || (evento.publicadoEm === null && !podeGerir(usuario))) {
      throw new NotFoundException("Evento não encontrado.");
    }
    return evento;
  }
}

/** Escrita: gestor e admin (D37). */
@Controller("gestao/eventos")
@Papeis("GESTOR")
class GestaoEventosController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoria: AuditoriaService,
  ) {}

  @Get(":id")
  async ver(@Param("id") valor: string) {
    const evento = await this.prisma.evento.findUnique({ where: { id: uuid(valor, "Evento") } });
    if (!evento) throw new NotFoundException("Evento não encontrado.");
    return evento;
  }

  @Post()
  criar(@Body() corpo: unknown, @UsuarioAtual() usuario: Usuario) {
    const conteudo = lerConteudo(corpo);
    const publicado = objeto(corpo)["publicado"] === true;
    return this.prisma.$transaction(async (tx) => {
      const evento = await tx.evento.create({
        data: {
          ...dadosDoConteudo(conteudo),
          slug: await slugLivre(tx, conteudo.titulo),
          publicadoEm: publicado ? new Date() : null,
          criadoPorId: usuario.id,
        },
      });
      await this.registrar(tx, usuario, "EVENTO_CRIADO", evento);
      return evento;
    });
  }

  /** Salva o conteúdo inteiro e, se `publicado` vier, publica ou volta para rascunho. */
  @Patch(":id")
  salvar(@Param("id") valor: string, @Body() corpo: unknown, @UsuarioAtual() usuario: Usuario) {
    const id = uuid(valor, "Evento");
    const b = objeto(corpo);
    const conteudo = lerConteudo(corpo);
    const publicado = b["publicado"] === undefined ? undefined : booleano(b["publicado"], "Publicado");
    const versao = b["versao"];
    if (typeof versao !== "string") throw new BadRequestException("Versão do evento é obrigatória.");
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM evento WHERE id = ${id}::uuid FOR UPDATE`;
      const atual = await tx.evento.findUnique({ where: { id } });
      if (!atual) throw new NotFoundException("Evento não encontrado.");
      if (atual.atualizadoEm.toISOString() !== versao) {
        throw new ConflictException("Outra pessoa alterou este evento. Atualize a página antes de salvar.");
      }
      const publicadoEm =
        publicado === undefined ? atual.publicadoEm : publicado ? (atual.publicadoEm ?? new Date()) : null;
      const evento = await tx.evento.update({
        where: { id },
        data: { ...dadosDoConteudo(conteudo), publicadoEm, atualizadoEm: new Date() },
      });
      await this.registrar(tx, usuario, "EVENTO_ALTERADO", evento);
      return evento;
    });
  }

  @Delete(":id")
  @HttpCode(204)
  async excluir(@Param("id") valor: string, @UsuarioAtual() usuario: Usuario): Promise<void> {
    const id = uuid(valor, "Evento");
    await this.prisma.$transaction(async (tx) => {
      const evento = await tx.evento.findUnique({ where: { id } });
      if (!evento) throw new NotFoundException("Evento não encontrado.");
      await tx.evento.delete({ where: { id } });
      await this.auditoria.registrar(
        { usuarioId: usuario.id, acao: "EVENTO_EXCLUIDO", entidade: "evento", entidadeId: id, antes: evento },
        tx,
      );
    });
  }

  private registrar(tx: Tx, usuario: Usuario, acao: string, evento: Evento): Promise<void> {
    return this.auditoria.registrar(
      {
        usuarioId: usuario.id,
        acao,
        entidade: "evento",
        entidadeId: evento.id,
        depois: { slug: evento.slug, titulo: evento.titulo, publicado: evento.publicadoEm !== null },
      },
      tx,
    );
  }
}

@Module({ controllers: [EventosController, GestaoEventosController] })
export class EventosModule {}
