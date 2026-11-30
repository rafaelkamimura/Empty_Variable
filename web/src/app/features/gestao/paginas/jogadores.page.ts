import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { MatTabsModule } from "@angular/material/tabs";
import { Acao } from "../../../core/acao";
import { AuthService } from "../../../core/auth.service";
import { mensagemDeErro } from "../../../core/modelos";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { VazioComponent } from "../../../shared/ui/vazio/vazio.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { FormularioJogadorComponent } from "../componentes/formulario-jogador.component";
import { FormularioTextoComponent } from "../../../shared/ui/formulario-texto/formulario-texto.component";
import { TabelaJogadoresComponent } from "../componentes/tabela-jogadores.component";
import { TabelaSolicitacoesComponent } from "../componentes/tabela-solicitacoes.component";
import {
  campoJogador,
  corpoNovoJogador,
  type Jogador,
  nomeDiscord,
  pendenciasPersonagem,
  pendenciasRejeicao,
  type PersonagemResumo,
  type RascunhoJogador,
  type Solicitacao,
} from "../data/cadastros.modelos";
import { GestaoApi } from "../data/gestao.api";

interface DadosJogadores {
  readonly pendentes: Solicitacao[];
  readonly jogadores: Jogador[];
}

type Painel =
  | { tipo: "jogador" }
  | { tipo: "personagem"; jogador: Jogador }
  | { tipo: "rejeitar"; solicitacao: Solicitacao };

/** Jogadores (D12): a fila de solicitações de vínculo e o cadastro de jogadores e personagens. */
@Component({
  selector: "app-jogadores-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatTabsModule,
    BotaoComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioJogadorComponent,
    FormularioTextoComponent,
    PaginaComponent,
    PainelLateralComponent,
    TabelaJogadoresComponent,
    TabelaSolicitacoesComponent,
    VazioComponent,
  ],
  templateUrl: "./jogadores.page.html",
  styles: `
    .aba {
      padding-top: var(--esp-3);
    }
    .meta {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class JogadoresPage {
  private readonly api = inject(GestaoApi);
  private readonly acao = inject(Acao);
  private readonly auth = inject(AuthService);

  protected readonly estado = signal<Carregavel<DadosJogadores>>(carregando());
  protected readonly painel = signal<Painel | null>(null);
  protected readonly enviando = signal(false);
  protected readonly aprovando = signal<string | null>(null);
  protected readonly alternando = signal<string | null>(null);
  protected readonly campo = campoJogador;
  protected readonly regraPersonagem = pendenciasPersonagem;
  protected readonly regraMotivo = pendenciasRejeicao;
  protected readonly discord = nomeDiscord;
  protected readonly jogadorDoPainel = computed(() => {
    const p = this.painel();
    return p?.tipo === "personagem" ? p.jogador : null;
  });
  protected readonly solicitacaoDoPainel = computed(() => {
    const p = this.painel();
    return p?.tipo === "rejeitar" ? p.solicitacao : null;
  });
  protected readonly tituloPainel = computed(() => {
    const j = this.jogadorDoPainel();
    const s = this.solicitacaoDoPainel();
    if (j !== null) return `Novo personagem de ${j.apelido}`;
    if (s !== null) return `Rejeitar o vínculo de ${nomeDiscord(s.usuario)}`;
    return "Novo jogador";
  });

  constructor() {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      const [pendentes, jogadores] = await Promise.all([
        this.api.solicitacoesPendentes(),
        this.api.jogadores(),
      ]);
      this.estado.set(pronto({ pendentes, jogadores }));
    } catch (erro) {
      this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected async aprovar(s: Solicitacao): Promise<void> {
    this.aprovando.set(s.id);
    const ok = await this.acao.executar(() => this.api.aprovar(s.id), "Vínculo aprovado.");
    this.aprovando.set(null);
    // O próprio gestor pode ter aprovado o seu vínculo: o menu e a carteira mudam.
    if (ok && s.usuario.id === this.auth.usuario()?.id) await this.auth.carregar(true);
    await this.carregar();
  }

  protected rejeitar(s: Solicitacao, motivo: string): Promise<void> {
    return this.salvar(() => this.api.rejeitar(s.id, motivo), "Solicitação rejeitada.");
  }

  protected criarJogador(r: RascunhoJogador): Promise<void> {
    return this.salvar(() => this.api.criarJogador(corpoNovoJogador(r)), "Jogador cadastrado.");
  }

  protected adicionarPersonagem(j: Jogador, nome: string): Promise<void> {
    return this.salvar(() => this.api.adicionarPersonagem(j.id, nome), "Personagem adicionado.");
  }

  protected async alternar(p: PersonagemResumo): Promise<void> {
    this.alternando.set(p.id);
    await this.acao.executar(
      () => this.api.alterarPersonagem(p.id, { ativo: !p.ativo }),
      p.ativo ? "Personagem desativado." : "Personagem reativado.",
    );
    this.alternando.set(null);
    await this.carregar();
  }

  private async salvar(enviar: () => Promise<unknown>, sucesso: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(enviar, sucesso);
    this.enviando.set(false);
    if (ok) this.painel.set(null);
    await this.carregar();
  }
}
