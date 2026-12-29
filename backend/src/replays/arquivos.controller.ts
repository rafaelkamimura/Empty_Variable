import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  PayloadTooLargeException,
  Post,
  Req,
  StreamableFile,
} from "@nestjs/common";
import type { Usuario } from "@prisma/client";
import type { Request } from "express";
import { createHash } from "node:crypto";
import { UsuarioAtual } from "../auth/decoradores.js";
import { booleano, objeto, uuid } from "../comum/validacao.js";
import { PrismaService } from "../prisma/prisma.service.js";

const limite = 32 * 1024 * 1024;
const assinatura = Buffer.from("<< Ragnarok Replay File Version 0.05 >>");
@Controller("replays/:id/arquivo")
export class ArquivosReplayController {
  constructor(private readonly db: PrismaService) {}

  @Post()
  async anexar(@UsuarioAtual() u: Usuario, @Param("id") id: string, @Req() req: Request) {
    const replayId = uuid(id, "Replay");
    const replay = await this.db.replay.findFirst({
      where: { id: replayId, usuarioId: u.id },
      select: { hash: true },
    });
    if (!req.is("application/octet-stream")) throw new BadRequestException("Envie o original .rrf.");
    if (Number(req.headers["content-length"]) > limite) throw new PayloadTooLargeException();
    const partes: Uint8Array[] = [];
    let tamanho = 0;
    for await (const parte of req as AsyncIterable<Uint8Array>) {
      tamanho += parte.length;
      if (tamanho > limite) throw new PayloadTooLargeException();
      if (replay) partes.push(parte);
    }
    if (!replay) throw new NotFoundException("Replay não encontrado.");
    const bytes = Buffer.concat(partes, tamanho);
    if (
      !bytes.subarray(0, assinatura.length).equals(assinatura) ||
      createHash("sha256").update(bytes).digest("hex") !== replay.hash
    )
      throw new BadRequestException("O arquivo não corresponde ao replay desta análise.");
    return this.db.replayArquivo.upsert({
      where: { replayId },
      create: { replayId, tamanho, conteudo: new Uint8Array(bytes) },
      update: {},
      select: { tamanho: true },
    });
  }

  @Get()
  @Header("Cache-Control", "private, no-store")
  @Header("X-Content-Type-Options", "nosniff")
  async baixar(@UsuarioAtual() u: Usuario, @Param("id") id: string) {
    const replayId = uuid(id, "Replay");
    const arquivo = await this.db.replayArquivo.findFirst({
      where: { replayId, replay: { OR: [{ usuarioId: u.id }, { publico: true, downloadPublico: true }] } },
      select: { conteudo: true },
    });
    if (!arquivo) throw new NotFoundException("Download indisponível.");
    return new StreamableFile(Buffer.from(arquivo.conteudo), {
      type: "application/octet-stream",
      disposition: 'attachment; filename="replay-' + replayId + '.rrf"',
    });
  }

  @Patch()
  async acesso(@UsuarioAtual() u: Usuario, @Param("id") id: string, @Body() body: unknown) {
    const downloadPublico = booleano(objeto(body).downloadPublico, "Download");
    const r = await this.db.replay.updateMany({
      where: { id: uuid(id, "Replay"), usuarioId: u.id, publico: true, original: { isNot: null } },
      data: { downloadPublico },
    });
    if (!r.count) throw new NotFoundException("Anexo público indisponível.");
    return { downloadPublico };
  }

  @Delete()
  async remover(@UsuarioAtual() u: Usuario, @Param("id") id: string) {
    const replayId = uuid(id, "Replay");
    await this.db.$transaction(async (tx) => {
      const r = await tx.replay.updateMany({
        where: { id: replayId, usuarioId: u.id },
        data: { downloadPublico: false },
      });
      if (!r.count) throw new NotFoundException("Replay não encontrado.");
      await tx.replayArquivo.deleteMany({ where: { replayId } });
    });
  }
}
