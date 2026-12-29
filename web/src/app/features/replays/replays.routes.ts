import type { Routes } from "@angular/router";
import { autenticadoGuard } from "../../core/guardas";
export const ROTAS_REPLAYS: Routes = [
  {
    path: "replays/:replayId",
    title: "Análise de replay · Empty Variable",
    canActivate: [autenticadoGuard],
    loadComponent: () => import("./paginas/replays.page").then((m) => m.ReplaysPage),
  },
  {
    path: "replays",
    title: "Replays · Empty Variable",
    canActivate: [autenticadoGuard],
    loadComponent: () => import("./paginas/replays.page").then((m) => m.ReplaysPage),
  },
];
