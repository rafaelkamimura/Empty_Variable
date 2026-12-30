import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { indiceDeExemplo, manifestoDeExemplo } from "./radar.exemplo";
import { RadarStore } from "./radar.store";

const esperar = () => new Promise((r) => setTimeout(r));

describe("RadarStore", () => {
  let store: RadarStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(RadarStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  const responder = async () => {
    http.expectOne("/api/radar/indice").flush(indiceDeExemplo());
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    await esperar();
  };

  it("pede uma vez só, mesmo com várias telas abrindo", async () => {
    void store.carregar();
    void store.carregar();
    await responder();
    await store.carregar();
    expect(store.radar().estado).toBe("pronto");
    expect(store.resumo()?.contagens.conteudos).toBe(6);
  });

  it("mostra a mensagem da API e deixa tentar de novo", async () => {
    void store.carregar();
    http
      .expectOne("/api/radar/indice")
      .flush(
        { message: "O Radar não está disponível neste servidor." },
        { status: 503, statusText: "Service Unavailable" },
      );
    http.expectOne("/api/radar/manifesto").flush(manifestoDeExemplo());
    await esperar();
    expect(store.radar()).toEqual({
      estado: "erro",
      mensagem: "O Radar não está disponível neste servidor.",
    });
    expect(store.resumo()).toBeNull();

    void store.carregar(true);
    await responder();
    expect(store.radar().estado).toBe("pronto");
  });
});
