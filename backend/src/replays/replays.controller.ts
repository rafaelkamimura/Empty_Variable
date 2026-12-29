import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import type { Prisma, Usuario } from "@prisma/client";
import { UsuarioAtual } from "../auth/decoradores.js";
import { booleano, inteiro, objeto, texto, uuid } from "../comum/validacao.js";
import { PrismaService } from "../prisma/prisma.service.js";

function validar(valor: unknown) {
  const b = objeto(valor);
  const hash = texto(b.hash, "Identificador", 64, 64);
  const gravado = new Date(texto(b.gravado, "Data", 10, 32));
  const duracao = inteiro(b.duracao, "Duração", 1, 86400000);
  const personagens = inteiro(b.personagens, "Personagens", 0, 500);
  const chefe = inteiro(b.chefe, "Chefe", 0, 2147483647);
  const erro = new BadRequestException("Análise de replay inválida.");
  if (
    !/^[a-f0-9]{64}$/.test(hash) ||
    !Number.isFinite(gravado.getTime()) ||
    b.versao !== 1 ||
    !Array.isArray(b.eventos) ||
    !b.eventos.length ||
    b.eventos.length > 80000
  )
    throw erro;
  let anterior = 0;
  const eventos = b.eventos.map((linha: unknown) => {
    if (!Array.isArray(linha) || linha.length !== 6) throw erro;
    const [t, k, a, z, h, d] = linha as [number, number, number, number, number, number];
    if (
      !linha.every(Number.isSafeInteger) ||
      t < anterior ||
      t > duracao ||
      k < 0 ||
      k > 2 ||
      a > personagens ||
      z > personagens ||
      a < -2147483647 ||
      z < -2147483647 ||
      h < 0 ||
      h > 65535 ||
      d < 0 ||
      d > 4294967295 ||
      (k !== 0 && d !== 0)
    )
      throw erro;
    anterior = t;
    return [t, k, a, z, h, d];
  });
  const base = {
    hash,
    gravado,
    duracao,
    personagens,
    chefe,
    eventos,
    abatido: chefe > 1 && eventos.some((e) => e[1] === 2 && e[2] === -chefe),
    busca: chefe === 20994 ? "Betelgeuse" : "",
  };
  if (b.identidade == null) return base;
  const info = objeto(b.identidade);
  if (
    !Array.isArray(info.nomes) ||
    info.nomes.length !== personagens ||
    !Array.isArray(info.chefes) ||
    info.chefes.length > 500
  )
    throw erro;
  const nomes = info.nomes.map((nome: unknown) => texto(nome, "Personagem", 0, 80));
  const chefes = info.chefes.map((item: unknown) => {
    const alvo = objeto(item);
    return { id: inteiro(alvo.id, "Espécie", 2, 2147483647), nome: texto(alvo.nome, "Chefe", 0, 100) };
  });
  let classes: (number | null)[] | undefined;
  if (info.classes !== undefined) {
    if (!Array.isArray(info.classes) || info.classes.length !== personagens) throw erro;
    classes = info.classes.map((id: unknown) => (id === null ? null : inteiro(id, "Classe", 0, 65535)));
  }
  const gravador = inteiro(info.gravador, "Gravador", 0, personagens);
  const arquivo = texto(info.arquivo, "Arquivo", 1, 255);
  if (/[\\/]/.test(arquivo)) throw erro;
  return {
    ...base,
    busca: [base.busca, ...nomes, ...chefes.map((c) => c.nome)].join(" "),
    identidade: { nomes, chefes, gravador, arquivo, ...(classes ? { classes } : {}) },
  };
}

function apresentar<
  T extends {
    usuarioId: string;
    identidade: unknown;
    original: { tamanho: number } | null;
    downloadPublico: boolean;
    publico: boolean;
    usuario: { discordUsername: string; globalName: string | null };
    preferencias: { favorito: boolean; marcadores?: unknown }[];
  },
>(registro: T, atual: string) {
  const { usuarioId, usuario, preferencias, ...dados } = registro;
  const meu = usuarioId === atual;
  if (!meu && dados.identidade && typeof dados.identidade === "object") {
    dados.identidade = { ...dados.identidade, arquivo: "" };
  }
  return {
    ...dados,
    original: meu || (dados.publico && dados.downloadPublico) ? dados.original : null,
    meu,
    autor: usuario.globalName || usuario.discordUsername,
    favorito: preferencias[0]?.favorito ?? false,
    marcadores: preferencias[0]?.marcadores ?? [],
  };
}
@Controller("replays")
export class ReplaysController {
  constructor(private readonly db: PrismaService) {}
  @Post() async salvar(@UsuarioAtual() u: Usuario, @Body() body: unknown) {
    const dados = validar(body);
    const valor = objeto(body).publico;
    const publico = valor === undefined ? true : booleano(valor, "Visibilidade");
    const escolha = objeto(body).downloadPublico;
    const downloadPublico = publico && (escolha === undefined || booleano(escolha, "Download"));
    const vinculos = await this.db.chefeInstancia.findMany({
      where: { idMonstro: dados.chefe, ativo: true },
      take: 2,
      select: { instancia: { select: { nome: true } } },
    });
    const instancia =
      vinculos.length === 1 && vinculos[0]
        ? vinculos[0].instancia.nome
        : [20994, 20996].includes(dados.chefe)
          ? "Torre da Constelação"
          : "";
    const { preferencias, ...salvo } = await this.db.replay.upsert({
      where: { usuarioId_hash: { usuarioId: u.id, hash: dados.hash } },
      create: { usuarioId: u.id, ...dados, publico, downloadPublico, instancia },
      // Reimportar a mesma gravação completa os nomes ausentes nos registros antigos.
      update: {
        ...("identidade" in dados ? dados : { hash: dados.hash }),
        ...(!publico ? { publico: false } : {}),
        ...(!downloadPublico ? { downloadPublico: false } : {}),
      },
      select: {
        id: true,
        publico: true,
        downloadPublico: true,
        original: { select: { tamanho: true } },
        titulo: true,
        descricao: true,
        instancia: true,
        resultado: true,
        abatido: true,
        preferencias: { where: { usuarioId: u.id }, select: { favorito: true, marcadores: true } },
      },
    });
    return {
      ...salvo,
      favorito: preferencias[0]?.favorito ?? false,
      marcadores: preferencias[0]?.marcadores ?? [],
    };
  }
  @Get() async listar(
    @UsuarioAtual() u: Usuario,
    @Query("pagina") pagina = "0",
    @Query("meus") meus?: string,
    @Query() filtros?: Record<string, string>,
  ) {
    const q = texto(filtros?.q ?? "", "Busca", 0, 120);
    const instancia = texto(filtros?.instancia ?? "", "Instância", 0, 100);
    const data = filtros?.data;
    const inicio = data ? new Date(data) : undefined;
    if (inicio && !Number.isFinite(inicio.getTime())) throw new BadRequestException("Data inválida.");
    const termo = { contains: q.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const };
    const where: Prisma.ReplayWhereInput = {
      AND: [
        meus === "true" ? { usuarioId: u.id } : { OR: [{ usuarioId: u.id }, { publico: true }] },
        q
          ? {
              OR: [
                { busca: termo },
                { titulo: termo },
                { usuario: { discordUsername: termo } },
                { usuario: { globalName: termo } },
                {
                  usuarioId: u.id,
                  identidade: { path: ["arquivo"], string_contains: termo.contains, mode: "insensitive" },
                },
              ],
            }
          : {},
      ],
      instancia: instancia ? { contains: instancia, mode: "insensitive" } : undefined,
      preferencias: filtros?.favoritos === "true" ? { some: { usuarioId: u.id, favorito: true } } : undefined,
      gravado: inicio ? { gte: inicio, lt: new Date(inicio.getTime() + 86400000) } : undefined,
    };
    const ordem = filtros?.ordem ?? "recentes";
    const orderBy: Prisma.ReplayOrderByWithRelationInput[] = [
      { gravado: ordem === "antigos" ? "asc" : "desc" },
      { criadoEm: "desc" },
      { id: "desc" },
    ];
    if (ordem === "curtos" || ordem === "longos")
      orderBy.unshift({ duracao: ordem === "curtos" ? "asc" : "desc" });
    let skip = 20 * inteiro(Number(pagina), "Página", 0, 100000);
    const select = {
      id: true,
      usuarioId: true,
      titulo: true,
      descricao: true,
      instancia: true,
      resultado: true,
      abatido: true,
      usuario: { select: { globalName: true, discordUsername: true } },
      preferencias: { where: { usuarioId: u.id }, select: { favorito: true } },
      publico: true,
      downloadPublico: true,
      original: { select: { tamanho: true } },
      gravado: true,
      chefe: true,
      identidade: true,
      personagens: true,
      duracao: true,
    } as const;
    const grupos: Prisma.ReplayWhereInput[] = [];
    if (ordem === "vitorias" || ordem === "derrotas") {
      const vitoria = { OR: [{ resultado: "Vitória" }, { resultado: "", abatido: true }] };
      const derrota = { resultado: "Derrota" };
      grupos.push(...(ordem === "vitorias" ? [vitoria, derrota] : [derrota, vitoria]), {
        resultado: "",
        abatido: false,
      });
    } else grupos.push({});
    const lista = [];
    for (const grupo of grupos) {
      const filtro = { AND: [where, grupo] };
      if (skip && grupos.length > 1) {
        const quantidade = await this.db.replay.count({ where: filtro });
        if (quantidade <= skip) {
          skip -= quantidade;
          continue;
        }
      }
      const take: number = 21 - lista.length;
      const linhas = await this.db.replay.findMany({
        where: filtro,
        select,
        orderBy,
        skip,
        take,
      });
      lista.push(...linhas.map((r) => apresentar(r, u.id)));
      if (lista.length === 21) break;
      skip = 0;
    }
    return lista;
  }
  @Get(":id") async ler(@UsuarioAtual() u: Usuario, @Param("id") id: string) {
    const r = await this.db.replay.findFirst({
      where: { id: uuid(id, "Replay"), OR: [{ usuarioId: u.id }, { publico: true }] },
      omit: { hash: true, busca: true },
      include: {
        original: { select: { tamanho: true } },
        usuario: { select: { globalName: true, discordUsername: true } },
        preferencias: { where: { usuarioId: u.id }, select: { favorito: true, marcadores: true } },
      },
    });
    if (!r) throw new NotFoundException("Replay não encontrado.");
    return apresentar(r, u.id);
  }
  @Patch(":id")
  async visibilidade(@UsuarioAtual() u: Usuario, @Param("id") id: string, @Body() body: unknown) {
    const publico = booleano(objeto(body).publico, "Visibilidade");
    const r = await this.db.replay.updateMany({
      where: { id: uuid(id, "Replay"), usuarioId: u.id },
      data: publico ? { publico } : { publico, downloadPublico: false },
    });
    if (!r.count) throw new NotFoundException("Replay não encontrado.");
    return { publico };
  }
  @Patch(":id/detalhes")
  async detalhes(@UsuarioAtual() u: Usuario, @Param("id") id: string, @Body() body: unknown) {
    const b = objeto(body);
    const data = {
      titulo: texto(b.titulo, "Título", 0, 100),
      descricao: texto(b.descricao, "Descrição", 0, 500),
      instancia: texto(b.instancia, "Instância", 0, 100),
      resultado: texto(b.resultado, "Resultado", 0, 12),
    };
    if (!["", "Vitória", "Derrota"].includes(data.resultado))
      throw new BadRequestException("Resultado inválido.");
    const r = await this.db.replay.updateMany({ where: { id: uuid(id, "Replay"), usuarioId: u.id }, data });
    if (!r.count) throw new NotFoundException("Replay não encontrado.");
    return data;
  }
  @Patch(":id/preferencias")
  async preferencias(@UsuarioAtual() u: Usuario, @Param("id") id: string, @Body() body: unknown) {
    const b = objeto(body);
    const chave = { usuarioId: u.id, replayId: uuid(id, "Replay") };
    const r = await this.db.replay.findFirst({
      where: { id: chave.replayId, OR: [{ usuarioId: u.id }, { publico: true }] },
      select: { duracao: true },
    });
    if (!r) throw new NotFoundException("Replay não encontrado.");
    const dados: { favorito?: boolean; marcadores?: { tempo: number; nome: string }[] } = {};
    if (b.favorito !== undefined) dados.favorito = booleano(b.favorito, "Favorito");
    else {
      if (!Array.isArray(b.marcadores) || b.marcadores.length > 100)
        throw new BadRequestException("Limite de 100 marcadores.");
      dados.marcadores = b.marcadores.map((item: unknown) => {
        const m = objeto(item);
        return { tempo: inteiro(m.tempo, "Tempo", 0, r.duracao), nome: texto(m.nome, "Marcador", 1, 80) };
      });
    }
    return this.db.replayPreferencia.upsert({
      where: { usuarioId_replayId: chave },
      create: { ...chave, ...dados },
      update: dados,
      select: { favorito: true, marcadores: true },
    });
  }
  @Delete(":id") async excluir(@UsuarioAtual() u: Usuario, @Param("id") id: string) {
    const r = await this.db.replay.deleteMany({ where: { id: uuid(id, "Replay"), usuarioId: u.id } });
    if (!r.count) throw new NotFoundException("Replay não encontrado.");
  }
}
