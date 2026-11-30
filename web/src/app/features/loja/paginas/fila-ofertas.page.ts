import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from "@angular/core";
import { Acao } from "../../../core/acao";
import { Confirmacao } from "../../../core/confirmacao";
import { mensagemDeErro } from "../../../core/modelos";
import { ChipsFiltroComponent } from "../../../shared/ui/chips-filtro/chips-filtro.component";
import { ComoFuncionaComponent } from "../../../shared/ui/como-funciona/como-funciona.component";
import { EstadoComponent, EstadoProntoDirective } from "../../../shared/ui/estado/estado.component";
import { FormularioTextoComponent } from "../../../shared/ui/formulario-texto/formulario-texto.component";
import { PaginaComponent } from "../../../shared/ui/pagina/pagina.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { type Carregavel, carregando, comErro, pronto } from "../../../shared/utils/carregavel";
import { type AcaoOferta, TabelaFilaOfertasComponent } from "../componentes/tabela-fila-ofertas.component";
import {
  CAMPO_MOTIVO,
  type FiltroOfertas,
  FILTROS_OFERTAS,
  filtroDe,
  pendenciasMotivo,
} from "../data/admin-loja.modelos";
import { LojaApi } from "../data/loja.api";
import type { Oferta } from "../data/loja.modelos";

/** T-36: fila de ofertas — aprovar ao receber o item, rejeitar com motivo e concluir retiradas. */
@Component({
  selector: "app-fila-ofertas-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChipsFiltroComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioTextoComponent,
    PaginaComponent,
    PainelLateralComponent,
    TabelaFilaOfertasComponent,
  ],
  template: `
    <ui-pagina titulo="Ofertas de jogadores" subtitulo="Itens que os jogadores querem vender pela loja.">
      <ui-como-funciona>
        <p>
          Aprove só depois de receber o item no jogo: ele entra à venda pelo preço do catálogo, como lote do
          vendedor. Em "Retirada pedida", devolva no jogo o que sobrou e conclua a retirada.
        </p>
      </ui-como-funciona>
      <ui-chips-filtro
        rotulo="Situação das ofertas"
        [opcoes]="filtros"
        [selecionado]="filtro()"
        (selecionadoChange)="filtro.set(filtroDe(filtros, $event))"
      />
      <ui-estado
        [valor]="estado()"
        formatoCarregando="tabela"
        mensagemVazio="Nenhuma oferta nesta situação."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-ofertas>
          <app-tabela-fila-ofertas
            [ofertas]="ofertas"
            [emAndamento]="emAndamento()"
            (acao)="agir($event.oferta, $event.acao)"
          />
        </ng-template>
      </ui-estado>
      <ui-painel-lateral
        [titulo]="'Rejeitar a oferta de ' + (rejeitando()?.jogador?.apelido ?? '')"
        [aberto]="rejeitando() !== null"
        (fechar)="rejeitando.set(null)"
      >
        @if (rejeitando(); as o) {
          <ui-formulario-texto
            rotulo="Motivo da rejeição"
            dica="O jogador vê o motivo."
            acao="Rejeitar"
            [campo]="campoMotivo"
            [maximo]="300"
            [perigo]="true"
            [pendencias]="regraMotivo"
            [enviando]="enviando()"
            (enviar)="rejeitar(o, $event)"
          >
            <p class="meta">{{ o.quantidade }}× {{ o.item.nome }}, oferecido por {{ o.jogador.apelido }}.</p>
          </ui-formulario-texto>
        }
      </ui-painel-lateral>
    </ui-pagina>
  `,
  styles: `
    .meta {
      margin: 0;
      color: var(--texto-suave);
    }
  `,
})
export class FilaOfertasPage {
  private readonly api = inject(LojaApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly filtros = FILTROS_OFERTAS;
  protected readonly filtroDe = filtroDe;
  protected readonly filtro = signal<FiltroOfertas>("PENDENTE");
  protected readonly estado = signal<Carregavel<Oferta[]>>(carregando());
  protected readonly emAndamento = signal<string | null>(null);
  protected readonly rejeitando = signal<Oferta | null>(null);
  protected readonly enviando = signal(false);
  protected readonly campoMotivo = CAMPO_MOTIVO;
  protected readonly regraMotivo = pendenciasMotivo;
  private versao = 0;

  constructor() {
    effect(() => {
      const filtro = this.filtro();
      untracked(() => void this.carregar(filtro));
    });
  }

  async carregar(filtro = this.filtro()): Promise<void> {
    const versao = ++this.versao;
    if (this.estado().estado !== "pronto") this.estado.set(carregando());
    try {
      const ofertas = await this.api.ofertas(filtro);
      if (versao === this.versao) this.estado.set(pronto(ofertas));
    } catch (erro) {
      if (versao === this.versao) this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  protected agir(o: Oferta, acao: AcaoOferta): void {
    if (acao === "rejeitar") this.rejeitando.set(o);
    else void (acao === "aprovar" ? this.aprovar(o) : this.concluir(o));
  }

  protected async rejeitar(o: Oferta, motivo: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(() => this.api.rejeitarOferta(o.id, motivo), "Oferta rejeitada.");
    this.enviando.set(false);
    if (ok) this.rejeitando.set(null);
    await this.carregar();
  }

  /** Aprovar põe o item à venda: confirma antes que ele foi recebido no jogo. */
  private async aprovar(o: Oferta): Promise<void> {
    const recebi = await this.confirmacao.perguntar({
      titulo: "Aprovar a oferta?",
      descricao: `Você recebeu ${o.quantidade}× ${o.item.nome} de ${o.jogador.apelido} no jogo. O item entra à venda pelo preço do catálogo.`,
      confirmar: "Recebi, aprovar",
    });
    if (recebi)
      await this.executar(o, () => this.api.aprovarOferta(o.id), "Oferta aprovada: o item está à venda.");
  }

  private async concluir(o: Oferta): Promise<void> {
    const devolvi = await this.confirmacao.perguntar({
      titulo: "Concluir a retirada?",
      descricao: `Você devolveu a ${o.jogador.apelido} as unidades que sobraram de ${o.item.nome}.`,
      confirmar: "Devolvi, concluir",
    });
    if (devolvi) await this.executar(o, () => this.api.concluirRetirada(o.id), "Retirada concluída.");
  }

  private async executar(o: Oferta, fazer: () => Promise<unknown>, sucesso: string): Promise<void> {
    this.emAndamento.set(o.id);
    await this.acao.executar(fazer, sucesso);
    this.emAndamento.set(null);
    await this.carregar();
  }
}
