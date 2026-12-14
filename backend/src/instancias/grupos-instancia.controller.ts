import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import type { Usuario } from "@prisma/client";
import { Papeis, UsuarioAtual } from "../auth/decoradores.js";
import { grupoDaClasseLatam } from "../cadastros/classes-latam.js";
import { inteiro, objeto, uuid } from "../comum/validacao.js";
import { PrismaService, type Tx } from "../prisma/prisma.service.js";

export type Vaga = {
  tipo: "OBRIGATORIA" | "SECUNDARIA" | "LIVRE";
  classeId: string | null;
  importancia: number | null;
  personagemId: string | null;
};

/** Lê e valida as 12 vagas de um grupo (corpo da requisição ou coluna `vagas`). */
export function lerVagas(valor: unknown): Vaga[] {
  if (!Array.isArray(valor) || valor.length !== 12) throw new BadRequestException("Informe as 12 vagas.");
  return valor.map((linha) => {
    const b = objeto(linha);
    const tipo = b["tipo"];
    if (tipo !== "OBRIGATORIA" && tipo !== "SECUNDARIA" && tipo !== "LIVRE") {
      throw new BadRequestException("Tipo de vaga invalido.");
    }
    return {
      tipo,
      classeId: tipo === "LIVRE" ? null : uuid(b["classeId"], "Classe"),
      importancia: tipo === "LIVRE" ? null : inteiro(b["importancia"], "Importancia", 1, 5),
      personagemId: b["personagemId"] == null ? null : uuid(b["personagemId"], "Personagem"),
    };
  });
}

/** true se `outra` reserva o mesmo tipo, classe e importância que a vaga (o ocupante não conta). */
function mesmaComposicao(vaga: Vaga, outra: unknown): boolean {
  if (typeof outra !== "object" || outra === null) return false;
  const o = outra as Record<string, unknown>;
  return (
    vaga.tipo === o["tipo"] &&
    vaga.classeId === (o["classeId"] ?? null) &&
    vaga.importancia === (o["importancia"] ?? null)
  );
}

/** Lê a data e hora do grupo: texto ISO com fuso (`Z` ou `-03:00`) e no futuro. */
function lerAgendamento(valor: unknown): Date {
  const agendadoEm =
    typeof valor === "string" && /(?:Z|[+-]\d{2}:\d{2})$/.test(valor) ? new Date(valor) : null;
  if (agendadoEm === null || !Number.isFinite(+agendadoEm) || +agendadoEm <= Date.now()) {
    throw new BadRequestException("Informe uma data e hora futura para o grupo.");
  }
  return agendadoEm;
}

const personagemElegivel = { ativo: true, jogador: { usuario: { ativo: true } } };
const instancia = { select: { id: true, nome: true } } as const;

async function travarGrupo(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM grupo_instancia WHERE id = ${id}::uuid FOR UPDATE`;
  const grupo = await tx.grupoInstancia.findUnique({ where: { id } });
  if (!grupo) throw new NotFoundException("Grupo não encontrado.");
  if (grupo.canceladoEm) throw new ConflictException("Este grupo foi cancelado.");
  if (grupo.fechadoEm) throw new ConflictException("Este grupo já foi fechado.");
  return grupo;
}

@Controller("instancias-programadas")
class InstanciasProgramadasController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async listar(@UsuarioAtual() usuario: Usuario) {
    const [grupos, classes, personagens] = await Promise.all([
      this.prisma.grupoInstancia.findMany({
        where: { agendadoEm: { gte: new Date() }, canceladoEm: null, instancia: { ativa: true } },
        select: { id: true, instancia, agendadoEm: true, fechadoEm: true, vagas: true },
        orderBy: { agendadoEm: "asc" },
        take: 100,
      }),
      this.prisma.classe.findMany({ select: { id: true, nomeOficial: true } }),
      this.prisma.personagem.findMany({
        where: { ativo: true, jogador: { usuarioId: usuario.id } },
        select: { id: true, nome: true, classeId: true },
        orderBy: { nome: "asc" },
      }),
    ]);
    const nomes = new Map(classes.map((classe) => [classe.id, classe.nomeOficial]));
    const meus = new Map(personagens.map((personagem) => [personagem.id, personagem.nome]));
    return {
      personagens,
      grupos: grupos.map(({ vagas, ...grupo }) => ({
        ...grupo,
        vagas: lerVagas(vagas).map(({ personagemId, ...vaga }) => ({
          ...vaga,
          classe: vaga.classeId ? (nomes.get(vaga.classeId) ?? null) : null,
          ocupada: personagemId !== null,
          meuPersonagem: personagemId ? (meus.get(personagemId) ?? null) : null,
        })),
      })),
    };
  }

  @Post(":id/participar")
  participar(@Param("id") valor: string, @Body() corpo: unknown, @UsuarioAtual() usuario: Usuario) {
    const id = uuid(valor, "Grupo");
    const b = objeto(corpo);
    const posicao = inteiro(b["vaga"], "Vaga", 1, 12) - 1;
    const personagemId = uuid(b["personagemId"], "Personagem");
    return this.prisma.$transaction(async (tx) => {
      const grupo = await travarGrupo(tx, id);
      if (
        +grupo.agendadoEm <= Date.now() ||
        !(await tx.instancia.findFirst({
          where: { id: grupo.instanciaId, ativa: true },
          select: { id: true },
        }))
      )
        throw new ConflictException("Este grupo não recebe mais inscrições.");

      const vagas = lerVagas(grupo.vagas);
      const vaga = vagas[posicao];
      if (!vaga || vaga.personagemId) throw new ConflictException("Esta vaga já está ocupada.");
      const personagem = await tx.personagem.findFirst({
        where: { id: personagemId, ativo: true, jogador: { usuarioId: usuario.id } },
        select: { jogadorId: true, classeId: true },
      });
      if (!personagem) throw new NotFoundException("Personagem ativo não encontrado na sua conta.");
      if (vaga.classeId && vaga.classeId !== personagem.classeId) {
        throw new BadRequestException("A classe do personagem precisa corresponder à vaga.");
      }
      const ocupantes = vagas.flatMap((item) => (item.personagemId ? [item.personagemId] : []));
      if (await tx.personagem.count({ where: { id: { in: ocupantes }, jogadorId: personagem.jogadorId } })) {
        throw new ConflictException("Você já tem um personagem neste grupo.");
      }
      vaga.personagemId = personagemId;
      await tx.grupoInstancia.update({ where: { id }, data: { vagas } });
      return { vaga: posicao + 1 };
    });
  }
}

@Controller("gestao/grupos")
@Papeis("GESTOR")
class GruposInstanciaController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("opcoes")
  async opcoes() {
    const [instancias, classes, personagens] = await Promise.all([
      this.prisma.instancia.findMany({
        where: { ativa: true },
        select: instancia.select,
        orderBy: { nome: "asc" },
      }),
      this.prisma.classe.findMany({
        where: { ativa: true },
        select: { id: true, nomeOficial: true },
        orderBy: { nomeOficial: "asc" },
      }),
      this.prisma.personagem.findMany({
        where: personagemElegivel,
        select: {
          id: true,
          nome: true,
          classeId: true,
          jogadorId: true,
          jogador: { select: { apelido: true } },
        },
        orderBy: { nome: "asc" },
      }),
    ]);
    return {
      instancias,
      classes: classes.map((classe) => ({ ...classe, grupo: grupoDaClasseLatam(classe.nomeOficial) })),
      personagens,
    };
  }

  @Get()
  listar() {
    return this.prisma.grupoInstancia.findMany({
      include: { instancia },
      orderBy: { agendadoEm: "desc" },
      take: 100,
    });
  }

  /**
   * Quem está escalado no grupo, na ordem das vagas, com a classe de cada personagem: é o que o
   * registro da run usa para abrir já com a instância, a data e os participantes.
   */
  @Get(":id/escalados")
  async escalados(@Param("id") valor: string) {
    const id = uuid(valor, "Grupo");
    const grupo = await this.prisma.grupoInstancia.findUnique({ where: { id }, include: { instancia } });
    if (!grupo) throw new NotFoundException("Grupo não encontrado.");
    const ids = lerVagas(grupo.vagas).flatMap((vaga) => (vaga.personagemId ? [vaga.personagemId] : []));
    const personagens = await this.prisma.personagem.findMany({
      where: { id: { in: ids } },
      select: { id: true, classeId: true },
    });
    const classes = new Map(personagens.map((p) => [p.id, p.classeId]));
    return {
      id: grupo.id,
      instancia: grupo.instancia,
      agendadoEm: grupo.agendadoEm,
      fechadoEm: grupo.fechadoEm,
      canceladoEm: grupo.canceladoEm,
      escalados: ids.map((personagemId) => ({ personagemId, classeId: classes.get(personagemId) ?? null })),
    };
  }

  /**
   * Ponto de partida de um grupo novo: as 12 vagas de um grupo (`?grupo=`) ou a party de uma run
   * (`?run=`) que já aconteceu, qualquer que tenha sido o desfecho. Nada é gravado: a tela mostra o
   * que veio e cria o grupo pelo POST normal, com a data nova. De um grupo vêm a composição e os
   * escalados; de uma run, cada participante numa vaga livre. Quem não pode mais ser escalado
   * (personagem inativo, jogador sem conta ativa ou classe diferente da reservada) fica de fora e é
   * listado em `fora`; reserva de classe desativada vira vaga livre.
   */
  @Get("modelo")
  async modelo(@Query("grupo") grupo?: string, @Query("run") run?: string) {
    if ((grupo === undefined) === (run === undefined)) {
      throw new BadRequestException("Informe o grupo ou a run de origem.");
    }
    const base =
      grupo !== undefined
        ? await this.modeloDeGrupo(uuid(grupo, "Grupo"))
        : await this.modeloDeRun(uuid(run, "Run"));
    const reservadas = [...new Set(base.vagas.flatMap((vaga) => (vaga.classeId ? [vaga.classeId] : [])))];
    const ocupantes = base.vagas.flatMap((vaga) => (vaga.personagemId ? [vaga.personagemId] : []));
    const [classes, personagens] = await Promise.all([
      this.prisma.classe.findMany({
        where: { id: { in: reservadas }, ativa: true },
        select: { id: true, nomeOficial: true },
      }),
      this.prisma.personagem.findMany({
        where: { id: { in: ocupantes } },
        select: {
          id: true,
          nome: true,
          classeId: true,
          ativo: true,
          jogador: { select: { apelido: true, usuario: { select: { ativo: true } } } },
        },
      }),
    ]);
    const nomeClasse = new Map(classes.map((classe) => [classe.id, classe.nomeOficial]));
    const porId = new Map(personagens.map((personagem) => [personagem.id, personagem]));
    const fora: { nome: string; motivo: string }[] = [];
    const vistos = new Set<string>();
    const vagas = base.vagas.map((vaga) => {
      const reserva: Vaga =
        vaga.classeId && nomeClasse.has(vaga.classeId)
          ? vaga
          : { tipo: "LIVRE", classeId: null, importancia: null, personagemId: vaga.personagemId };
      const classe = reserva.classeId ? (nomeClasse.get(reserva.classeId) ?? null) : null;
      const vazia = { ...reserva, personagemId: null, classe, personagem: null };
      if (reserva.personagemId === null || vistos.has(reserva.personagemId)) return vazia;
      vistos.add(reserva.personagemId);
      const personagem = porId.get(reserva.personagemId);
      const motivo = !personagem
        ? "o personagem não existe mais"
        : !personagem.ativo
          ? "o personagem está inativo"
          : !personagem.jogador.usuario?.ativo
            ? "o jogador está sem conta ativa"
            : reserva.classeId && personagem.classeId !== reserva.classeId
              ? "mudou de classe"
              : null;
      if (!personagem || motivo !== null) {
        fora.push({ nome: personagem?.nome ?? "Personagem removido", motivo: motivo ?? "" });
        return vazia;
      }
      return {
        ...reserva,
        classe,
        personagem: { nome: personagem.nome, jogador: personagem.jogador.apelido },
      };
    });
    return { origem: base.origem, instancia: base.instancia, vagas, fora };
  }

  private async modeloDeGrupo(id: string) {
    const grupo = await this.prisma.grupoInstancia.findUnique({
      where: { id },
      include: { instancia: { select: { id: true, nome: true, ativa: true } } },
    });
    if (!grupo) throw new NotFoundException("Grupo não encontrado.");
    return {
      origem: { tipo: "GRUPO" as const, id, data: grupo.agendadoEm },
      instancia: grupo.instancia,
      vagas: lerVagas(grupo.vagas),
    };
  }

  private async modeloDeRun(id: string) {
    const run = await this.prisma.run.findUnique({
      where: { id },
      select: {
        data: true,
        versaoInstancia: { select: { instancia: { select: { id: true, nome: true, ativa: true } } } },
        participacoes: { select: { personagemId: true }, orderBy: { personagem: { nome: "asc" } } },
      },
    });
    if (!run) throw new NotFoundException("Run não encontrada.");
    const livre = (personagemId: string | null): Vaga => ({
      tipo: "LIVRE",
      classeId: null,
      importancia: null,
      personagemId,
    });
    const party = run.participacoes.slice(0, 12).map((p) => livre(p.personagemId));
    return {
      origem: { tipo: "RUN" as const, id, data: run.data },
      instancia: run.versaoInstancia.instancia,
      vagas: [...party, ...Array.from({ length: 12 - party.length }, () => livre(null))],
    };
  }

  @Post()
  criar(@Body() corpo: unknown, @UsuarioAtual() usuario: Usuario) {
    const b = objeto(corpo);
    const instanciaId = uuid(b["instanciaId"], "Instancia");
    const agendadoEm = lerAgendamento(b["agendadoEm"]);
    const vagas = lerVagas(b["vagas"]);
    return this.prisma.$transaction(async (tx) => {
      if (
        !(await tx.instancia.findFirst({ where: { id: instanciaId, ativa: true }, select: { id: true } }))
      ) {
        throw new BadRequestException("Selecione uma instancia ativa.");
      }
      await this.validarVagas(tx, vagas);
      return tx.grupoInstancia.create({ data: { instanciaId, agendadoEm, criadoPorId: usuario.id, vagas } });
    });
  }

  @Patch(":id")
  salvar(@Param("id") valor: string, @Body() corpo: unknown) {
    const id = uuid(valor, "Grupo");
    const b = objeto(corpo);
    const vagas = lerVagas(b["vagas"]);
    const fechar = b["fechar"] === true;
    return this.prisma.$transaction(async (tx) => {
      const grupo = await travarGrupo(tx, id);
      const anteriores = lerVagas(grupo.vagas);
      const ocupacao = b["ocupacaoAnterior"];
      if (
        !Array.isArray(ocupacao) ||
        ocupacao.length !== anteriores.length ||
        anteriores.some((vaga, i) => vaga.personagemId !== ocupacao[i])
      ) {
        throw new ConflictException("A escala mudou. Atualize a página antes de salvar.");
      }
      // A composição pode mudar depois da criação, desde que a tela tenha partido da que está salva.
      // Sem `composicaoAnterior` (tela antiga), só passa quem não mexeu na composição.
      const composicaoVista = b["composicaoAnterior"];
      if (
        composicaoVista === undefined
          ? vagas.some((vaga, i) => !mesmaComposicao(vaga, anteriores[i]))
          : !Array.isArray(composicaoVista) ||
            composicaoVista.length !== anteriores.length ||
            anteriores.some((vaga, i) => !mesmaComposicao(vaga, composicaoVista[i]))
      ) {
        throw new ConflictException("A composição do grupo mudou. Atualize a página antes de salvar.");
      }
      if (fechar && vagas.some((vaga) => vaga.tipo === "OBRIGATORIA" && vaga.personagemId === null)) {
        throw new ConflictException("Preencha todas as vagas obrigatorias antes de fechar o grupo.");
      }
      await this.validarVagas(tx, vagas);
      return tx.grupoInstancia.update({
        where: { id },
        data: { vagas, ...(fechar ? { fechadoEm: new Date() } : {}) },
      });
    });
  }

  /**
   * Cancela o grupo, aberto ou já fechado. Ele continua na lista da gestão, como cancelado, sai da
   * agenda dos membros e não aceita mais inscrição nem escala. As vagas ficam como estavam.
   */
  @Post(":id/cancelar")
  cancelar(@Param("id") valor: string) {
    const id = uuid(valor, "Grupo");
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM grupo_instancia WHERE id = ${id}::uuid FOR UPDATE`;
      const grupo = await tx.grupoInstancia.findUnique({ where: { id } });
      if (!grupo) throw new NotFoundException("Grupo não encontrado.");
      if (grupo.canceladoEm) throw new ConflictException("Este grupo já foi cancelado.");
      return tx.grupoInstancia.update({ where: { id }, data: { canceladoEm: new Date() } });
    });
  }

  /**
   * Muda a data e hora do grupo, aberto ou já fechado, para um horário futuro. As vagas ficam como
   * estavam: quem já se inscreveu continua no grupo. Um grupo cancelado não é reagendado.
   */
  @Post(":id/reagendar")
  reagendar(@Param("id") valor: string, @Body() corpo: unknown) {
    const id = uuid(valor, "Grupo");
    const agendadoEm = lerAgendamento(objeto(corpo)["agendadoEm"]);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM grupo_instancia WHERE id = ${id}::uuid FOR UPDATE`;
      const grupo = await tx.grupoInstancia.findUnique({ where: { id } });
      if (!grupo) throw new NotFoundException("Grupo não encontrado.");
      if (grupo.canceladoEm) throw new ConflictException("Este grupo foi cancelado.");
      return tx.grupoInstancia.update({ where: { id }, data: { agendadoEm } });
    });
  }

  /**
   * Confere as classes e os ocupantes das vagas. A gestão pode escalar mais de um personagem do mesmo
   * jogador (quem joga com duas contas); o mesmo personagem não ocupa duas vagas. Pela inscrição do
   * membro (`participar`) continua valendo um personagem por jogador.
   */
  private async validarVagas(tx: Tx, vagas: Vaga[]) {
    const classes = [...new Set(vagas.flatMap((vaga) => (vaga.classeId ? [vaga.classeId] : [])))];
    if (classes.length !== (await tx.classe.count({ where: { id: { in: classes }, ativa: true } }))) {
      throw new BadRequestException("Selecione apenas classes ativas.");
    }
    const ids = vagas.flatMap((vaga) => (vaga.personagemId ? [vaga.personagemId] : []));
    const personagens = await tx.personagem.findMany({
      where: { ...personagemElegivel, id: { in: ids } },
      select: { id: true, classeId: true },
    });
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException("O mesmo personagem não pode ocupar duas vagas.");
    }
    if (personagens.length !== ids.length) {
      throw new BadRequestException("Use personagens ativos de jogadores vinculados.");
    }
    const porId = new Map(personagens.map((p) => [p.id, p]));
    if (
      vagas.some(
        (vaga) =>
          vaga.classeId && vaga.personagemId && porId.get(vaga.personagemId)?.classeId !== vaga.classeId,
      )
    ) {
      throw new BadRequestException("A classe do personagem precisa corresponder a classe da vaga.");
    }
  }
}

@Module({ controllers: [GruposInstanciaController, InstanciasProgramadasController] })
export class GruposInstanciaModule {}
