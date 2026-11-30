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
import { TabelaFilaComprasComponent } from "../componentes/tabela-fila-compras.component";
import {
  CAMPO_MOTIVO,
  type FiltroCompras,
  FILTROS_COMPRAS,
  filtroDe,
  pendenciasMotivo,
} from "../data/admin-loja.modelos";
import { LojaApi } from "../data/loja.api";
import type { Compra } from "../data/loja.modelos";

/** US-12 (T-33): fila de entregas da loja. Pendentes das mais antigas para as mais novas (D19, D25, D28). */
@Component({
  selector: "app-fila-compras-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChipsFiltroComponent,
    ComoFuncionaComponent,
    EstadoComponent,
    EstadoProntoDirective,
    FormularioTextoComponent,
    PaginaComponent,
    PainelLateralComponent,
    TabelaFilaComprasComponent,
  ],
  template: `
    <ui-pagina
      titulo="Compras da loja"
      subtitulo="Entregas pendentes primeiro, das mais antigas para as mais novas."
    >
      <ui-como-funciona>
        <p>
          Entregue o item no jogo e depois marque "Entregue". Só então os vendedores consignados recebem os
          pontos. Cancelar uma compra pendente devolve os pontos ao comprador e as unidades ao estoque.
        </p>
      </ui-como-funciona>
      <ui-chips-filtro
        rotulo="Situação das compras"
        [opcoes]="filtros"
        [selecionado]="filtro()"
        (selecionadoChange)="filtro.set(filtroDe(filtros, $event))"
      />
      <ui-estado
        [valor]="estado()"
        formatoCarregando="tabela"
        mensagemVazio="Nenhuma compra nesta situação."
        (tentarNovamente)="carregar()"
      >
        <ng-template uiEstadoPronto [tipo]="estado()" let-compras>
          <app-tabela-fila-compras
            [compras]="compras"
            [emAndamento]="entregando()"
            (entregar)="entregar($event)"
            (cancelar)="cancelando.set($event)"
          />
        </ng-template>
      </ui-estado>
      <ui-painel-lateral
        [titulo]="'Cancelar a compra de ' + (cancelando()?.comprador?.apelido ?? '')"
        [aberto]="cancelando() !== null"
        (fechar)="cancelando.set(null)"
      >
        @if (cancelando(); as c) {
          <ui-formulario-texto
            rotulo="Motivo do cancelamento"
            dica="O comprador vê o motivo."
            acao="Cancelar a compra"
            [campo]="campoMotivo"
            [maximo]="300"
            [perigo]="true"
            [pendencias]="regraMotivo"
            [enviando]="enviando()"
            (enviar)="cancelar(c, $event)"
          >
            <p class="meta">
              {{ c.quantidade }}× {{ c.item.nome }} para {{ c.comprador.apelido }}. Os pontos voltam ao
              comprador e as unidades, ao estoque.
            </p>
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
export class FilaComprasPage {
  private readonly api = inject(LojaApi);
  private readonly acao = inject(Acao);
  private readonly confirmacao = inject(Confirmacao);

  protected readonly filtros = FILTROS_COMPRAS;
  protected readonly filtroDe = filtroDe;
  protected readonly filtro = signal<FiltroCompras>("PENDENTE_ENTREGA");
  protected readonly estado = signal<Carregavel<Compra[]>>(carregando());
  protected readonly entregando = signal<string | null>(null);
  protected readonly cancelando = signal<Compra | null>(null);
  protected readonly enviando = signal(false);
  protected readonly campoMotivo = CAMPO_MOTIVO;
  protected readonly regraMotivo = pendenciasMotivo;
  /** Só a resposta do último filtro vale. */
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
      const compras = await this.api.fila(filtro);
      if (versao === this.versao) this.estado.set(pronto(compras));
    } catch (erro) {
      if (versao === this.versao) this.estado.set(comErro(mensagemDeErro(erro)));
    }
  }

  /** D28: a entrega libera os pontos dos vendedores; confirma antes que foi entregue no jogo. */
  protected async entregar(c: Compra): Promise<void> {
    const entregue = await this.confirmacao.perguntar({
      titulo: "Confirmar a entrega?",
      descricao: `${c.quantidade}× ${c.item.nome} foi entregue a ${c.comprador.apelido} no jogo. Os vendedores consignados recebem os pontos.`,
      confirmar: "Entregue",
    });
    if (!entregue) return;
    this.entregando.set(c.id);
    await this.acao.executar(() => this.api.entregar(c.id), "Entrega registrada.");
    this.entregando.set(null);
    await this.carregar();
  }

  protected async cancelar(c: Compra, motivo: string): Promise<void> {
    this.enviando.set(true);
    const ok = await this.acao.executar(
      () => this.api.cancelarComMotivo(c.id, motivo),
      "Compra cancelada; os pontos voltaram ao comprador.",
    );
    this.enviando.set(false);
    if (ok) this.cancelando.set(null);
    await this.carregar();
  }
}
