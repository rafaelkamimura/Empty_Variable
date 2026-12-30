import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type CustoDaMeta, type CustoTotal, valor } from "@betel/radar";
import { TabelaDirective } from "../../../../shared/ui/tabela/tabela.directive";
import { etapasDa, linhasDoResultado, temDoisCaminhos } from "../../data/conta";
import { type Contagem, contadorDeMateriais, itensDoCusto } from "../../data/fabricacao";
import { contar, numero, zenyCurto, zenyExato } from "../../data/numeros";
import { nomeDoItem, type Oficina } from "../../data/oficina";
import { CustoComponent } from "./custo.component";
import { IconeItemComponent } from "./icone-item.component";
import { type NumeroEmDestaque, NumerosDestaqueComponent } from "./numeros-destaque.component";

/** `null` enquanto calcula; "demais" quando a meta pede tentativas demais para simular. */
export type Variacao = readonly CustoTotal[] | "demais" | null;

/** Quanto custa a meta: a média exata e, quando depende de sorte, até onde o gasto costuma ir. */
@Component({
  selector: "app-resultado-meta",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CustoComponent, IconeItemComponent, NumerosDestaqueComponent, TabelaDirective],
  templateUrl: "./resultado-meta.component.html",
  styles: `
    :host {
      display: grid;
      gap: var(--esp-4);
      min-width: 0;
    }
    td a {
      display: inline-flex;
      align-items: center;
      gap: var(--esp-2);
      color: var(--texto);
      text-decoration-color: var(--borda-forte);
    }
    p {
      max-width: 80ch;
      margin: 0;
      font-size: var(--fs-s);
      color: var(--texto-suave);
    }
    summary {
      padding-block: var(--esp-3);
      font-size: var(--fs-s);
      font-weight: 600;
      color: var(--texto-suave);
      cursor: pointer;
    }
  `,
})
export class ResultadoMetaComponent {
  readonly oficina = input.required<Oficina>();
  readonly custo = input.required<CustoDaMeta>();
  readonly variacao = input.required<Variacao>();
  readonly contagem = input.required<Contagem>();
  /** Quanto a pessoa paga em cada material. */
  readonly precos = input.required<Readonly<Record<string, number>>>();
  /** Se o sistema tem reset. */
  readonly comReset = input.required<boolean>();
  readonly fabricando = output<boolean>();
  readonly receita = output<number>();

  private readonly contar = computed(() => contadorDeMateriais(this.oficina().receitaDe, this.contagem()));
  private readonly total = computed(() => this.contar()(this.custo().total));
  private readonly simuladas = computed(() => {
    const v = this.variacao();
    return v === null || v === "demais" ? null : v.map(this.contar());
  });

  protected readonly numeros = computed((): NumeroEmDestaque[] => {
    const { total, ciclos, resets } = this.custo();
    const emCrafts = this.total().z - total.z;
    const casas = (n: number) => (n < 100 ? 1 : 0);
    const destaque: NumeroEmDestaque[] = [];
    if (this.total().z > 0) {
      const crafts = emCrafts > 0.5 ? `, ${zenyCurto(emCrafts)} disso em crafts` : "";
      destaque.push({ valor: zenyCurto(this.total().z), rotulo: `cobrado pelos NPCs${crafts}` });
    }
    if (ciclos > 1.0001) {
      const comResets = this.comReset() ? `, com ${numero(resets, casas(resets))} resets` : "";
      destaque.push({
        valor: numero(ciclos, casas(ciclos)),
        rotulo: `voltas até sair tudo${comResets}`,
      });
    }
    const comPrecos = valor(this.total(), { ...this.precos() });
    const semPreco = itensDoCusto(this.total()).filter((i) => !this.precos()[i.item]).length;
    if (semPreco < itensDoCusto(this.total()).length) {
      const faltam = semPreco > 0 ? ` (${contar(semPreco, "material", "materiais")} sem preço)` : "";
      destaque.push({ valor: zenyCurto(comPrecos), rotulo: `com os seus preços${faltam}` });
    }
    return destaque;
  });

  protected readonly linhas = computed(() =>
    linhasDoResultado(this.total(), this.simuladas()).map((l) => {
      const escrever = (n: number | null) => {
        if (n === null) return this.variacao() === "demais" ? "—" : "calculando";
        return l.item === null ? zenyExato(n) : numero(n);
      };
      return {
        item: l.item,
        nome: l.item === null ? "Zeny" : nomeDoItem(this.oficina(), l.item),
        media: escrever(l.media),
        metade: escrever(l.metade),
        quase: escrever(l.quase),
      };
    }),
  );
  protected readonly etapas = computed(() =>
    etapasDa(this.custo()).map((e) => ({ nome: e.nome, vezes: numero(e.vezes), zeny: zenyExato(e.z) })),
  );
  protected readonly demais = computed(() => this.variacao() === "demais");
  protected readonly refaz = computed(() => this.custo().ciclos > 1.0001);
  protected readonly doisCaminhos = computed(() => temDoisCaminhos(this.custo()));
}
