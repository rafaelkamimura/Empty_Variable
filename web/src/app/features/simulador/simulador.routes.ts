// Rotas do simulador (diretrizes §3.1): o hub (D61) e a estimativa à mão (D57).
import type { Routes } from "@angular/router";
import { autenticadoGuard } from "../../core/guardas";

export const ROTAS_SIMULADOR: Routes = [
  {
    path: "simulador",
    canActivate: [autenticadoGuard],
    title: "Simulador de dano · Empty Variable",
    loadComponent: () => import("./paginas/simulador.page").then((m) => m.SimuladorPage),
  },
  {
    path: "simulador/estimativa",
    canActivate: [autenticadoGuard],
    title: "Estimativa de dano · Empty Variable",
    loadComponent: () => import("./paginas/estimativa.page").then((m) => m.EstimativaPage),
  },
];
