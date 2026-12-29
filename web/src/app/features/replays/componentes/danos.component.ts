import { iconeDaClassePorId } from "../../../shared/dominio/icones-classes";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input, model, output, signal } from "@angular/core";
import { BotaoComponent } from "../../../shared/ui/botao/botao.component";
import { CartaoComponent } from "../../../shared/ui/cartao/cartao.component";
import { TabelaDirective } from "../../../shared/ui/tabela/tabela.directive";
import { CampoComponent, CampoControleDirective } from "../../../shared/ui/campo/campo.component";
import { PainelLateralComponent } from "../../../shared/ui/painel-lateral/painel-lateral.component";
import { estreitoAbaixoDe } from "../../../shared/ui/formulario/estreito";
import { type Replay, type Evento, tempo } from "../data/analise";
import { danosPorAlvo, porHabilidade, ordenarDanos, type Coluna } from "../data/danos";

@Component({
  selector: "app-danos",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    PainelLateralComponent,
    BotaoComponent,
    CartaoComponent,
    TabelaDirective,
    CampoComponent,
    CampoControleDirective,
  ],
  templateUrl: "./danos.component.html",
  styleUrl: "./danos.component.scss",
  host: { "(keydown.escape)": "fechar()" },
})
export class DanosComponent {
  readonly replay = input.required<Replay>();
  readonly eventos = input.required<Evento[]>();
  readonly alvo = input.required<number>();
  readonly resumo = input.required<boolean>();
  readonly de = input.required<number>();
  readonly ate = input.required<number>();
  readonly filtrar = output<number>();
  readonly detalhes = output<{ id: number; tipo: string }>();
  readonly dados = computed(() => danosPorAlvo(this.replay(), this.eventos(), this.alvo()));
  readonly numero = (n: number) => n.toLocaleString("pt-BR");
  readonly tempo = tempo;
  readonly estreito = estreitoAbaixoDe(1030);
  readonly colunas = ["causado", "recebido"] as const;
  readonly ordem = signal<{ campo: Coluna; desc: boolean }>({ campo: "causado", desc: true });
  readonly selecionado = model<number | null>(null);
  readonly painelMovel = signal(false);
  readonly aberto = computed(() => !this.estreito() || this.painelMovel());
  readonly linhas = computed(() =>
    ordenarDanos(this.dados().jogadores, this.ordem().campo, this.ordem().desc),
  );
  readonly jogador = computed(() => this.dados().jogadores.find((j) => j.id === this.selecionado()));
  iconeClasse(id: number) {
    return id > 0 ? iconeDaClassePorId(this.replay().identidade?.classes?.[id - 1]) : null;
  }
  readonly habilidades = computed(() => porHabilidade(this.eventos(), this.alvo(), this.selecionado()));
  private origem?: HTMLButtonElement;
  ordenar(campo: Coluna) {
    this.ordem.update((o) => ({ campo, desc: o.campo !== campo || !o.desc }));
  }
  selecionar(id: number, evento: Event) {
    if (evento.currentTarget instanceof HTMLTableRowElement) {
      this.origem = evento.currentTarget.querySelector("button") ?? undefined;
    }
    this.selecionado.set(this.selecionado() === id && this.aberto() ? null : id);
    this.painelMovel.set(this.estreito());
  }
  fechar() {
    if (this.selecionado() === null) return;
    if (this.estreito()) this.painelMovel.set(false);
    else this.selecionado.set(null);
    this.origem?.focus();
  }
  verGolpes(id: number, tipo = "Dano causado") {
    if (this.estreito()) this.fechar();
    this.detalhes.emit({ id, tipo });
  }
}
