import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import type { AcaoDosCrafts } from "../../data/crafts";
import { idDaSecao } from "../../data/guias";
import type { Pedido } from "../../data/lista";
import { contar, numero } from "../../data/numeros";
import type { Oficina } from "../../data/oficina";
import { buscarReceitas } from "../../data/receitas";
import { MateriaisComponent } from "../encantamentos/materiais.component";

/** Todas as receitas, por grupo, com busca por produto ou ingrediente. */
@Component({
  selector: "app-receitas",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BotaoComponent, CampoComponent, CampoControleDirective, MateriaisComponent],
  templateUrl: "./receitas.component.html",
  styleUrl: "./receitas.component.scss",
})
export class ReceitasComponent {
  readonly oficina = input.required<Oficina>();
  readonly lista = input.required<readonly Pedido[]>();
  readonly acao = output<AcaoDosCrafts>();

  protected readonly secao = idDaSecao;
  protected readonly busca = signal("");
  /** Grupos que a pessoa abriu. O conteúdo dos outros nem entra na tela: são mais de 150 receitas. */
  private readonly abertos = signal<ReadonlySet<string>>(new Set());

  protected readonly grupos = computed(() => {
    const buscando = this.busca().trim() !== "";
    return buscarReceitas(this.oficina(), this.busca()).map((g) => ({
      ...g,
      aberto: buscando || this.abertos().has(g.grupo),
      total: contar(g.itens.length, "receita", "receitas"),
    }));
  });
  private readonly naLista = computed(
    () => new Map(this.lista().flatMap((p) => (p.tipo === "item" ? [[p.item, p.quantidade] as const] : []))),
  );

  protected quantos(item: number): string | null {
    const n = this.naLista().get(item);
    return n === undefined ? null : `${numero(n, 0)} na lista`;
  }

  protected digitar(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  protected alternar(grupo: string, evento: Event): void {
    // Na busca todos abrem sozinhos: isso não muda o que a pessoa abriu.
    if (this.busca().trim() !== "") return;
    const { open } = evento.target as HTMLDetailsElement;
    if (open === this.abertos().has(grupo)) return;
    this.abertos.update((a) => {
      const novo = new Set(a);
      if (open) novo.add(grupo);
      else novo.delete(grupo);
      return novo;
    });
  }
}
