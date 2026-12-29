import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import type { Detalhes, Marcador, Acesso, Replay, Resumo } from "./analise";
@Injectable({ providedIn: "root" })
export class ReplaysApi {
  private http = inject(HttpClient);
  listar(
    pagina: number,
    meus: boolean,
    filtros: { q: string; instancia: string; data: string; favoritos: boolean; ordem: string },
  ) {
    return firstValueFrom(this.http.get<Resumo[]>("/api/replays", { params: { pagina, meus, ...filtros } }));
  }
  salvar(r: Replay, publico: boolean, downloadPublico: boolean) {
    return firstValueFrom(
      this.http.post<Pick<Acesso, "id" | "publico"> & Partial<Resumo>>("/api/replays", {
        ...r,
        publico,
        downloadPublico,
      }),
    );
  }
  abrir(id: string) {
    return firstValueFrom(this.http.get<Replay & Acesso>("/api/replays/" + encodeURIComponent(id)));
  }
  visibilidade(id: string, publico: boolean) {
    return firstValueFrom(this.http.patch<{ publico: boolean }>("/api/replays/" + id, { publico }));
  }
  detalhes(id: string, dados: Detalhes) {
    return firstValueFrom(this.http.patch<Detalhes>("/api/replays/" + id + "/detalhes", dados));
  }
  preferencias(id: string, dados: { favorito?: boolean; marcadores?: Marcador[] }) {
    return firstValueFrom(
      this.http.patch<{ favorito: boolean; marcadores: Marcador[] }>(
        "/api/replays/" + id + "/preferencias",
        dados,
      ),
    );
  }
  anexar(id: string, arquivo: File) {
    return firstValueFrom(
      this.http.post<{ tamanho: number }>("/api/replays/" + id + "/arquivo", arquivo, {
        headers: { "Content-Type": "application/octet-stream" },
      }),
    );
  }
  baixar(id: string) {
    return firstValueFrom(this.http.get("/api/replays/" + id + "/arquivo", { responseType: "blob" }));
  }
  acessoArquivo(id: string, downloadPublico: boolean) {
    return firstValueFrom(
      this.http.patch<{ downloadPublico: boolean }>("/api/replays/" + id + "/arquivo", { downloadPublico }),
    );
  }
  removerArquivo(id: string) {
    return firstValueFrom(this.http.delete("/api/replays/" + id + "/arquivo"));
  }
  excluir(id: string) {
    return firstValueFrom(this.http.delete("/api/replays/" + id));
  }
}
