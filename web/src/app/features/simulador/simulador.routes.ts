// Rotas do simulador (diretrizes §3.1). O hub está aqui; a estimativa à mão migra no próximo PR.
import type { Routes } from "@angular/router";
import { autenticadoGuard } from "../../core/guardas";

export const ROTAS_SIMULADOR: Routes = [
  {
    path: "simulador",
    canActivate: [autenticadoGuard],
    title: "Simulador de dano · Empty Variable",
    loadComponent: () => import("./paginas/simulador.page").then((m) => m.SimuladorPage),
  },
];
