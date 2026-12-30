import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvisoComponent } from "../../../../shared/ui/aviso/aviso.component";
import { BotaoComponent } from "../../../../shared/ui/botao/botao.component";
import { CampoComponent, CampoControleDirective } from "../../../../shared/ui/campo/campo.component";
import { TabelaDirective } from "../../../../shared/ui/tabela/tabela.directive";
import { contarGrau, grauValido, nomeDaSubida, type PedidoDeGrau, pedidoDoGrau } from "../../data/grau";
import { idDaSecao } from "../../data/guias";
import type { NovoPedido } from "../../data/lista";
import { numero, porcentagem, zenyCurto } from "../../data/numeros";
import type { Oficina } from "../../data/oficina";
import { MateriaisComponent } from "../encantamentos/materiais.component";
import { type NumeroEmDestaque, NumerosDestaqueComponent } from "../encantamentos/numeros-destaque.component";

const MODOS = [
  { valor: "segura", rotulo: "Segura: a falha não quebra" },
  { valor: "comum", rotulo: "Comum: a falha destrói a peça" },
];

/** Quanto custa subir o grau de uma peça, etapa por etapa. */
@Component({
  selector: "app-conta-grau",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    AvisoComponent,
    BotaoComponent,
    CampoComponent,
    CampoControleDirective,
    MateriaisComponent,
    NumerosDestaqueComponent,
    TabelaDirective,
  ],
  templateUrl: "./conta-grau.component.html",
  styleUrl: "./conta-grau.component.scss",
})
export class ContaGrauComponent {
  readonly oficina = input.required<Oficina>();
  /** O que a pessoa escolheu por último. */
  readonly pedido = input.required<PedidoDeGrau>();
  readonly mudar = output<PedidoDeGrau>();
  readonly mandar = output<NovoPedido>();

  protected readonly secao = idDaSecao;
  protected readonly modos = MODOS;
  protected readonly tabela = computed(() => this.oficina().grau);
  protected readonly atual = computed(() => grauValido(this.tabela(), this.pedido()));
  protected readonly segura = computed(() => this.atual().modo === "segura");

  protected readonly partidas = computed(() =>
    this.tabela()
      .nomes.slice(0, -1)
      .map((nome, i) => ({ valor: i, rotulo: i === 0 ? "Sem grau" : `Grau ${nome}` })),
  );
  protected readonly chegadas = computed(() =>
    this.tabela()
      .nomes.map((nome, i) => ({ valor: i, rotulo: `Grau ${nome}` }))
      .slice(this.atual().de + 1),
  );
  protected readonly bencaos = computed(() =>
    Array.from({ length: this.tabela().bencao.max + 1 }, (_, i) => ({
      valor: i,
      rotulo: i === 0 ? "Nenhuma" : `+${i}% de chance`,
    })),
  );

  protected readonly conta = computed(() => contarGrau(this.oficina(), this.atual()));
  protected readonly numeros = computed((): NumeroEmDestaque[] => {
    const c = this.conta();
    if (c.tipo !== "pronta") return [];
    const { tentativas, sobrevive, total } = c.custo;
    return this.segura()
      ? [
          { valor: numero(tentativas, 1), rotulo: "tentativas, em média" },
          { valor: zenyCurto(total.z), rotulo: "em taxas do NPC, em média" },
        ]
      : [
          { valor: porcentagem(sobrevive), rotulo: "de a peça chegar inteira ao fim" },
          { valor: zenyCurto(total.z), rotulo: "em taxas do NPC" },
        ];
  });
  protected readonly etapas = computed(() => {
    const c = this.conta();
    if (c.tipo !== "pronta") return [];
    return c.custo.etapas.map((e) => ({
      nome: nomeDaSubida(this.tabela(), e.de),
      chance: porcentagem(e.p),
      vezes: numero(e.vezes, 2),
      custo: e.custo,
    }));
  });

  protected escolher(campo: keyof PedidoDeGrau, evento: Event): void {
    const { value } = evento.target as HTMLSelectElement;
    const valor = campo === "refino" || campo === "modo" ? value : Number(value);
    this.mudar.emit(grauValido(this.tabela(), { ...this.atual(), [campo]: valor }));
  }

  protected enviar(): void {
    const c = this.conta();
    if (c.tipo === "pronta") this.mandar.emit(pedidoDoGrau(this.tabela(), this.atual(), c.custo));
  }
}
