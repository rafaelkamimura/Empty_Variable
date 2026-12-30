import { ChangeDetectionStrategy, Component } from "@angular/core";
import { type FiltroLista, normalizarBusca } from "../../utils/filtro-lista";
import { BadgeComponent } from "../badge/badge.component";
import { LinhaDaListaDirective, ListaFiltradaComponent } from "./lista-filtrada.component";

interface Exemplo {
  readonly nome: string;
  readonly situacao: string;
}

const SITUACOES: readonly (readonly [valor: string, rotulo: string])[] = [
  ["Aberto", "Abertos"],
  ["Concluído", "Concluídos"],
  ["Parado", "Parados"],
];

const MUITOS: readonly Exemplo[] = Array.from({ length: 50 }, (_, i) =>
  SITUACOES.map(([situacao], j) => ({ nome: `Registro ${i * SITUACOES.length + j + 1}`, situacao })),
).flat();

const LONGOS: readonly Exemplo[] = [
  {
    nome: "Um texto bem longo, para conferir que a linha quebra sem empurrar a página para o lado, mesmo em 320 px de largura",
    situacao: "Aberto",
  },
  {
    nome: "data/textura/interface/um_caminho_sem_nenhum_espaco_para_quebrar_a_linha_no_meio.bmp",
    situacao: "Aberto",
  },
];

/** Exemplos do catálogo: ui-lista-filtrada longa, sem chips e com texto comprido, e vazia. */
@Component({
  selector: "ui-lista-filtrada-catalogo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, LinhaDaListaDirective, ListaFiltradaComponent],
  template: `
    <h3>Busca, chips com contagem e "Mostrar mais"</h3>
    <ui-lista-filtrada [itens]="muitos" [textoDe]="textoDe" [filtros]="filtros" rotuloBusca="Buscar por nome">
      <ng-template uiLinhaDaLista [tipo]="muitos" let-item>
        <p class="item">
          <span>{{ item.nome }}</span>
          <ui-badge>{{ item.situacao }}</ui-badge>
        </p>
      </ng-template>
    </ui-lista-filtrada>
    <h3>Um valor só no filtro: os chips somem. Texto longo quebra na linha</h3>
    <ui-lista-filtrada
      [itens]="longos"
      [textoDe]="textoDe"
      [filtros]="filtros"
      rotuloBusca="Buscar por nome ou caminho"
    >
      <ng-template uiLinhaDaLista [tipo]="longos" let-item>
        <p class="item">{{ item.nome }}</p>
      </ng-template>
    </ui-lista-filtrada>
    <h3>Vazia</h3>
    <ui-lista-filtrada
      [itens]="nenhum"
      [textoDe]="textoDe"
      rotuloBusca="Buscar por nome"
      mensagemVazio="Nenhum registro por enquanto."
    />
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-3);
      min-width: 0;
    }
    h3 {
      margin: var(--esp-3) 0 0;
      font-size: var(--fs-m);
      color: var(--texto-suave);
    }
    .item {
      display: flex;
      flex-wrap: wrap;
      gap: var(--esp-2);
      margin: 0;
      padding: var(--esp-3) var(--esp-4);
      overflow-wrap: anywhere;
    }
  `,
})
export class ListaFiltradaCatalogoComponent {
  protected readonly muitos = MUITOS;
  protected readonly longos = LONGOS;
  protected readonly nenhum: readonly Exemplo[] = [];
  protected readonly filtros: readonly FiltroLista<Exemplo>[] = [
    {
      chave: "situacao",
      rotulo: "Filtrar por situação",
      rotuloTodos: "Todos",
      valorDe: (e) => e.situacao,
      opcoes: SITUACOES,
    },
  ];
  protected readonly textoDe = (e: Exemplo): string => normalizarBusca(e.nome);
}
