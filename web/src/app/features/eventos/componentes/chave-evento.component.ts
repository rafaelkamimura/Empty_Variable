import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { ItemSecao } from "../data/eventos.modelos";

type Time = Pick<ItemSecao, "titulo" | "texto">;

/**
 * Chave do mata-mata de um evento: quatro times, duas semifinais e a final. Os dois primeiros
 * times se enfrentam na semifinal 1; os dois últimos, na 2. Em tela estreita, o desenho rola
 * dentro do próprio quadro (diretrizes §6.6).
 */
@Component({
  selector: "app-chave-evento",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = quatro();
    <div class="quadro" tabindex="0" role="group" [attr.aria-label]="descricao()">
      <svg viewBox="0 0 720 330" aria-hidden="true" focusable="false">
        <g class="time">
          <rect x="10" y="20" width="200" height="56" rx="8" />
          <rect x="10" y="90" width="200" height="56" rx="8" />
          <rect x="10" y="190" width="200" height="56" rx="8" />
          <rect x="10" y="260" width="200" height="56" rx="8" />
        </g>
        <g class="nome">
          <text x="24" y="43">{{ t[0].titulo }}</text>
          <text x="24" y="113">{{ t[1].titulo }}</text>
          <text x="24" y="213">{{ t[2].titulo }}</text>
          <text x="24" y="283">{{ t[3].titulo }}</text>
        </g>
        <g class="detalhe">
          <text x="24" y="62">{{ t[0].texto }}</text>
          <text x="24" y="132">{{ t[1].texto }}</text>
          <text x="24" y="232">{{ t[2].texto }}</text>
          <text x="24" y="302">{{ t[3].texto }}</text>
        </g>
        <path
          class="linha"
          d="M210 48H260V118H210M260 83H300M210 218H260V288H210M260 253H300M450 83H490V253H450M490 168H520"
        />
        <g class="semi">
          <rect x="300" y="60" width="150" height="46" rx="8" />
          <rect x="300" y="230" width="150" height="46" rx="8" />
        </g>
        <g class="nome">
          <text x="314" y="80">Semifinal 1</text>
          <text x="314" y="250">Semifinal 2</text>
        </g>
        <g class="detalhe">
          <text x="314" y="97">{{ t[0].titulo }} x {{ t[1].titulo }}</text>
          <text x="314" y="267">{{ t[2].titulo }} x {{ t[3].titulo }}</text>
        </g>
        <rect class="final" x="520" y="138" width="180" height="60" rx="30" />
        <text class="final-texto" x="610" y="174" text-anchor="middle">Final</text>
      </svg>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .quadro {
      overflow-x: auto;
      padding: var(--esp-2);
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--cartao);
    }
    svg {
      display: block;
      width: 100%;
      min-width: 640px;
      height: auto;
    }
    .time {
      fill: var(--acento-fundo);
      stroke: var(--acento);
      stroke-width: 1.5;
    }
    .semi {
      fill: var(--superficie);
      stroke: var(--borda-campo);
      stroke-width: 1.5;
    }
    .final {
      fill: var(--acento);
    }
    .linha {
      fill: none;
      stroke: var(--texto-suave);
      stroke-width: 2;
    }
    .nome {
      fill: var(--texto-forte);
      font-size: var(--fs-m);
      font-weight: 700;
    }
    .detalhe {
      fill: var(--texto-suave);
      font-size: var(--fs-xs);
    }
    .final-texto {
      fill: var(--sobre-acento);
      font-size: var(--fs-l);
      font-weight: 700;
    }
  `,
})
export class ChaveEventoComponent {
  /** Os quatro times, na ordem da chave. */
  readonly times = input.required<readonly Time[]>();

  /** Sempre quatro posições, mesmo se a seção vier incompleta. */
  protected readonly quatro = computed(() => {
    const vazio: Time = { titulo: "", texto: "" };
    const t = this.times();
    return [t[0] ?? vazio, t[1] ?? vazio, t[2] ?? vazio, t[3] ?? vazio] as const;
  });

  protected readonly descricao = computed(() => {
    const [a, b, c, d] = this.quatro().map((time) => time.titulo);
    return `Chave do mata-mata: ${a} contra ${b} na semifinal 1, ${c} contra ${d} na semifinal 2, depois a final`;
  });
}
