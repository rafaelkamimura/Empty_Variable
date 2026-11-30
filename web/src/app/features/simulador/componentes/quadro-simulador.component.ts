import { ChangeDetectionStrategy, Component, effect, type ElementRef, input, viewChild } from "@angular/core";

/**
 * Quadro com a interface do simulador da latam-tools (D61) e o crédito da licença. Cada endereço
 * novo carrega a interface de novo, sem criar entrada no histórico do navegador.
 */
@Component({
  selector: "app-quadro-simulador",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <iframe
      #quadro
      class="quadro"
      title="Simulador de dano da latam-tools"
      data-testid="simulador-quadro"
    ></iframe>
    <p class="credito">
      Interface e cálculo:
      <a href="https://github.com/adsonpleal/latam-ro-calc" target="_blank" rel="noreferrer noopener"
        >adsonpleal/latam-ro-calc</a
      >
      (licença MIT, Copyright (c) 2026 Adson Leal), o código do
      <a href="https://simulador.latam-tools.com.br/" target="_blank" rel="noreferrer noopener"
        >simulador da latam-tools</a
      >. Aqui ele roda sem os serviços do site de origem:
      {{
        semImagens()
          ? "sem link curto, sem novidades e sem os ícones dos itens"
          : "sem link curto e sem novidades"
      }}.
    </p>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--esp-2);
    }
    .quadro {
      width: 100%;
      height: max(45rem, calc(100dvh - 9rem));
      border: 1px solid var(--borda);
      border-radius: var(--raio-g);
      background: var(--superficie);
    }
    .credito {
      margin: 0;
      color: var(--texto-suave);
      font-size: var(--fs-s);
      overflow-wrap: anywhere;
    }
  `,
})
export class QuadroSimuladorComponent {
  /** Endereço da interface; null enquanto a página não decidiu o que abrir. */
  readonly endereco = input.required<string | null>();
  /** true enquanto a interface servida aqui não usa um servidor de imagens (ver `origem.json`). */
  readonly semImagens = input(true);

  private readonly quadro = viewChild.required<ElementRef<HTMLIFrameElement>>("quadro");

  constructor() {
    effect(() => {
      const url = this.endereco();
      if (url === null) return;
      const quadro = this.quadro().nativeElement;
      if (quadro.contentWindow && quadro.getAttribute("src")) quadro.contentWindow.location.replace(url);
      else quadro.setAttribute("src", url);
    });
  }
}
