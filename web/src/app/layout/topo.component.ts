import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { MatMenuModule } from "@angular/material/menu";
import { RouterLink } from "@angular/router";
import { IconeComponent, type NomeIcone } from "../shared/dominio/icone.component";
import type { EscolhaTema } from "../core/tema";
import type { UsuarioMe } from "../core/usuario";
import { formatarPontos } from "../shared/pipes/pontos.pipe";
import { MarcaComponent } from "../shared/ui/marca/marca.component";

/** Opções de tema (§2.6): o escuro, primeiro, é o padrão. */
const TEMAS = [
  { valor: "escuro", rotulo: "Escuro", icone: "lua" },
  { valor: "claro", rotulo: "Claro", icone: "sol" },
  { valor: "automatico", rotulo: "Automático (do sistema)", icone: "automatico" },
] as const satisfies readonly { valor: EscolhaTema; rotulo: string; icone: NomeIcone }[];

/**
 * Topo da casca (diretrizes §2.4): a marca {∅_} animada sobre o nome, na coluna do menu, o saldo com o brilho da aurora atrás, o botão
 * de tema e o menu do perfil. A faixa fina da aurora fica na borda de baixo. É sempre noturno (`data-noite`, §2.6).
 */
@Component({
  selector: "app-topo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-noite": "" },
  imports: [RouterLink, MatMenuModule, IconeComponent, MarcaComponent],
  template: `
    <header class="topo">
      <a routerLink="/" class="inicio" aria-label="Empty Variable, início">
        <ui-marca variante="animada" tamanho="p" />
        <span class="nome">Empty Variable</span>
      </a>
      <span class="espaco"></span>
      @let u = usuario();
      <div class="carteira" aria-label="Saldo da carteira" data-testid="saldo-topo">
        <small>Carteira</small>
        <strong>{{ textoSaldo() }}</strong>
      </div>
      <button
        type="button"
        class="botao-tema"
        [matMenuTriggerFor]="menuTema"
        [attr.aria-label]="'Tema: ' + temaAtual().rotulo"
        [title]="'Tema: ' + temaAtual().rotulo"
        data-testid="topo-tema"
      >
        <app-icone [nome]="temaAtual().icone" [tamanho]="20" />
      </button>
      <mat-menu #menuTema="matMenu" aria-label="Tema">
        @for (t of temas; track t.valor) {
          <button
            mat-menu-item
            type="button"
            role="menuitemradio"
            [attr.aria-checked]="tema() === t.valor"
            [attr.data-testid]="'topo-tema-' + t.valor"
            (click)="temaChange.emit(t.valor)"
          >
            <app-icone [nome]="t.icone" /> {{ t.rotulo }}
            @if (tema() === t.valor) {
              <app-icone class="marcado" nome="confere" [tamanho]="16" />
            }
          </button>
        }
      </mat-menu>
      <button
        type="button"
        class="avatar"
        [matMenuTriggerFor]="menuPerfil"
        aria-label="Menu do perfil"
        [title]="nome()"
      >
        @if (u.avatarUrl) {
          <img [src]="u.avatarUrl" alt="" />
        } @else {
          {{ inicial() }}
        }
      </button>
      <mat-menu #menuPerfil="matMenu">
        <a mat-menu-item routerLink="/vinculo"><app-icone nome="usuarios" /> Vínculo de jogador</a>
        @if (ehGestor()) {
          <a mat-menu-item routerLink="/gestao/grupos"><app-icone nome="usuarios" /> Grupos agendados</a>
          <a mat-menu-item routerLink="/gestao/instancias"><app-icone nome="cristal" /> Instâncias</a>
          @if (runsLiberadas()) {
            <a mat-menu-item routerLink="/gestao/runs"><app-icone nome="espadas" /> Runs</a>
          }
        }
        @if (ehAdmin()) {
          <a mat-menu-item routerLink="/vinculo/aprovacoes"><app-icone nome="usuarios" /> Aprovar vínculos</a>
        }
        <a mat-menu-item routerLink="/carteira"><app-icone nome="moedas" /> Carteira</a>
        @if (ehAdmin()) {
          <a mat-menu-item routerLink="/admin/estoque"><app-icone nome="armazem" /> Estoque</a>
          <a mat-menu-item routerLink="/admin/usuarios"><app-icone nome="escudo" /> Usuários e papéis</a>
          <a mat-menu-item routerLink="/admin/anuncios"><app-icone nome="carta" /> Anúncios no Discord</a>
        }
        <button mat-menu-item type="button" (click)="sair.emit()"><app-icone nome="sair" /> Sair</button>
      </mat-menu>
    </header>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: var(--z-topo);
      display: block;
    }
    .topo {
      position: relative;
      display: flex;
      align-items: center;
      gap: var(--esp-4);
      box-sizing: border-box;
      height: var(--altura-topo);
      padding: 0 max(var(--esp-5), (100% - var(--casca-largura, 100%)) / 2 + var(--esp-5));
      background: color-mix(in srgb, var(--superficie) 94%, transparent);
      backdrop-filter: blur(var(--esp-3));
    }
    .topo::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: var(--aurora);
      opacity: 0.8;
    }
    .inicio {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: var(--casca-menu, auto);
      min-height: 44px;
      color: var(--texto-forte);
      text-decoration: none;
      border-radius: var(--raio-m);
    }
    .nome {
      font-size: var(--fs-xs);
      font-weight: 700;
      line-height: 1.2;
      white-space: nowrap;
    }
    .espaco {
      flex: 1;
    }
    .carteira {
      position: relative;
      display: grid;
      padding: var(--esp-1) var(--esp-3);
      text-align: right;
      white-space: nowrap;
      isolation: isolate;
    }
    .carteira::before {
      content: "";
      position: absolute;
      inset: -6px -10px;
      z-index: -1;
      border-radius: var(--raio-total);
      background: radial-gradient(
        closest-side,
        color-mix(in srgb, var(--destaque) 22%, transparent),
        transparent
      );
    }
    .carteira small {
      color: var(--texto-suave);
      font-size: var(--fs-xs);
    }
    .carteira strong {
      color: var(--texto-forte);
      font-size: var(--fs-m);
      font-variant-numeric: tabular-nums;
    }
    .avatar {
      flex-shrink: 0;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      overflow: hidden;
      border: 1px solid var(--borda-forte);
      border-radius: var(--raio-total);
      background: var(--elevado);
      color: var(--texto);
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    /* Escolha de tema (§2.6): o ícone mostra o tema atual; o menu tem as três opções. */
    .botao-tema {
      flex-shrink: 0;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid var(--borda-forte);
      border-radius: var(--raio-total);
      background: transparent;
      color: var(--texto-suave);
      cursor: pointer;
      transition:
        color var(--duracao) var(--curva),
        background var(--duracao) var(--curva);
    }
    .botao-tema:hover {
      background: var(--elevado);
      color: var(--texto);
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* Itens dos menus do perfil e do tema (renderizados no overlay, mas do template deste componente). */

    [mat-menu-item] app-icone {
      margin-right: var(--esp-2);
      color: var(--texto-suave);
      vertical-align: middle;
    }
    [mat-menu-item] app-icone.marcado {
      margin: 0 0 0 var(--esp-2);
      color: var(--acento);
    }

    @media (max-width: 760px) {
      .topo {
        gap: var(--esp-2);
        padding: 0 var(--esp-3);
      }
      .inicio {
        width: auto;
      }
      /* Abre espaço para o botão de tema a 320 px. */
      .carteira {
        padding: var(--esp-1) var(--esp-2);
      }
    }
  `,
})
export class TopoComponent {
  /** Usuário logado (a casca só mostra o topo com usuário). */
  readonly usuario = input.required<UsuarioMe>();
  /** Saldo em pontos (null enquanto carrega). */
  readonly saldo = input<number | null>(null);
  readonly ehGestor = input(false);
  readonly ehAdmin = input(false);
  /** O item Runs só aparece com a tela liberada. */
  readonly runsLiberadas = input(false);
  readonly sair = output();
  /** Escolha de tema atual (§2.6). */
  readonly tema = input<EscolhaTema>("escuro");
  readonly temaChange = output<EscolhaTema>();

  protected readonly temas = TEMAS;

  protected readonly temaAtual = computed(() => TEMAS.find((t) => t.valor === this.tema()) ?? TEMAS[0]);

  protected readonly nome = computed(() => {
    const u = this.usuario();
    return u.globalName ?? u.discordUsername;
  });
  protected readonly inicial = computed(() => this.nome().slice(0, 1).toUpperCase());
  protected readonly textoSaldo = computed(() =>
    this.usuario().jogador ? formatarPontos(this.saldo()) : "Sem vínculo",
  );
}
