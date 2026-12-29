import { TestBed, fakeAsync, tick } from "@angular/core/testing";
import { AnaliseComponent } from "./analise.component";
describe("Velocidade do replay", () => {
  it("salta pausas, segue o personagem selecionado e respeita o trecho", fakeAsync(() => {
    const fixture = TestBed.createComponent(AnaliseComponent);
    fixture.componentRef.setInput("replay", {
      duracao: 30000,
      chefe: 20994,
      eventos: [
        [1000, 0, 1, -20994, 0, 50],
        [12000, 1, 2, 1, 74, 0],
        [15000, 0, -20994, 2, 783, 10],
        [17000, 0, 1, -20994, 0, 22],
      ],
    });
    const player = fixture.componentInstance;
    player.jogador.set(2);
    player.ignorar.set(true);
    player.tocar();
    tick(80);
    expect(player.cursor()).toBe(12000);
    player.pausar();
    expect(player.seguinte()?.[0]).toBe(15000);
    player.selecionarTrecho({ inicio: 13500, fim: 16000 });
    expect(player.anterior()).toBeUndefined();
    player.saltar(player.seguinte());
    expect(player.cursor()).toBe(15000);
    expect(player.seguinte()).toBeUndefined();
    player.selecionarTrecho(null);
    expect(player.anterior()?.[0]).toBe(12000);
    fixture.destroy();
  }));
  it("mantém a posição ao trocar de velocidade, pausar e retomar até o fim", fakeAsync(() => {
    const fixture = TestBed.createComponent(AnaliseComponent);
    fixture.componentRef.setInput("replay", { duracao: 8000, eventos: [], chefe: 0 });
    const player = fixture.componentInstance;
    let agora = 0;
    spyOn(performance, "now").and.callFake(() => agora);
    expect(player.velocidade()).toBe(1);
    player.tocar();
    let esperado = 0;
    for (const v of [0.25, 0.5, 1, 2, 4]) {
      player.alterarVelocidade(v);
      expect(player.cursor()).toBe(esperado);
      agora += 1000;
      tick(1000);
      esperado += 1000 * v;
      expect(player.cursor()).toBe(esperado);
    }
    player.tocar();
    agora += 1000;
    tick(1000);
    expect(player.cursor()).toBe(7750);
    player.tocar();
    agora += 80;
    tick(80);
    expect(player.cursor()).toBe(8000);
    expect(player.tocando()).toBeFalse();
    fixture.destroy();
  }));
});
