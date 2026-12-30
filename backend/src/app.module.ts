import { Global, Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AuditoriaModule } from "./auditoria/auditoria.service.js";
import { AuthModule } from "./auth/auth.module.js";
import { CadastrosModule } from "./cadastros/cadastros.module.js";
import { DatamineModule } from "./datamine/datamine.controller.js";
import { EventosModule } from "./eventos/eventos.controller.js";
import { EstoqueModule } from "./estoque/estoque.module.js";
import { FarmModule } from "./farm/farm.controller.js";
import { LojaModule } from "./loja/loja.module.js";
import { NebulaModule } from "./nebula/nebula.module.js";
import { ImagensModule } from "./imagens/imagens.controller.js";
import { GruposInstanciaModule } from "./instancias/grupos-instancia.controller.js";
import { InstanciasModule } from "./instancias/instancias.controller.js";
import { GruposProgramadosIntegracaoModule } from "./integracao/grupos-programados.controller.js";
import { ConsultasIntegracaoModule } from "./integracao/consultas.controller.js";
import { IntegracaoModule } from "./integracao/integracao.controller.js";
import { NotificacoesModule } from "./notificacoes/notificacoes.controller.js";
import { PainelModule } from "./painel/painel.controller.js";
import { FiltroErrosPrisma } from "./comum/filtro-prisma.js";
import { CONFIGURACAO, carregarConfiguracao } from "./configuracao.js";
import { JogadoresModule } from "./jogadores/jogadores.module.js";
import { LedgerModule } from "./ledger/ledger.module.js";
import { RunsModule } from "./runs/runs.module.js";
import { FiltroErroDominio } from "./comum/filtro-dominio.js";
import { PrismaModule } from "./prisma/prisma.service.js";
import { RadarModule } from "./radar/radar.controller.js";
import { ArquivosReplayController } from "./replays/arquivos.controller.js";
import { ReplaysController } from "./replays/replays.controller.js";
import { SaudeController } from "./saude/saude.controller.js";
import { SimuladorModule } from "./simulador/simulador.controller.js";

@Global()
@Module({
  providers: [{ provide: CONFIGURACAO, useFactory: () => carregarConfiguracao() }],
  exports: [CONFIGURACAO],
})
export class ConfiguracaoModule {}

@Module({
  imports: [
    ConfiguracaoModule,
    PrismaModule,
    AuditoriaModule,
    AuthModule,
    JogadoresModule,
    SimuladorModule,
    CadastrosModule,
    LedgerModule,
    RunsModule,
    EstoqueModule,
    LojaModule,
    NebulaModule,
    PainelModule,
    ImagensModule,
    InstanciasModule,
    GruposInstanciaModule,
    EventosModule,
    IntegracaoModule,
    NotificacoesModule,
    GruposProgramadosIntegracaoModule,
    ConsultasIntegracaoModule,
    FarmModule,
    DatamineModule,
    RadarModule,
  ],
  controllers: [SaudeController, ReplaysController, ArquivosReplayController],
  providers: [
    { provide: APP_FILTER, useClass: FiltroErrosPrisma },
    { provide: APP_FILTER, useClass: FiltroErroDominio },
  ],
})
export class AppModule {}
