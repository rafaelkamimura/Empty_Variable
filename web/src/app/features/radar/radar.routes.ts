// Rotas do Radar RO LATAM (D65, diretrizes §3.1). Só para membros logados.
import type { Routes } from "@angular/router";
import { autenticadoGuard } from "../../core/guardas";

export const ROTAS_RADAR: Routes = [
  {
    path: "radar",
    pathMatch: "full",
    canActivate: [autenticadoGuard],
    title: "Radar RO LATAM · Empty Variable",
    loadComponent: () => import("./paginas/grafo.page").then((m) => m.GrafoPage),
  },
  {
    path: "radar/roadmap",
    canActivate: [autenticadoGuard],
    title: "Roadmap do LATAM · Empty Variable",
    loadComponent: () => import("./paginas/roadmap.page").then((m) => m.RoadmapPage),
  },
  {
    path: "radar/encantamentos",
    canActivate: [autenticadoGuard],
    title: "Radar: encantamentos e crafts · Empty Variable",
    loadComponent: () => import("./paginas/encantamentos.page").then((m) => m.EncantamentosPage),
  },
  {
    path: "radar/encantamentos/crafts",
    canActivate: [autenticadoGuard],
    title: "Radar: crafts e materiais · Empty Variable",
    loadComponent: () => import("./paginas/crafts.page").then((m) => m.CraftsPage),
  },
  {
    path: "radar/encantamentos/grau",
    canActivate: [autenticadoGuard],
    title: "Radar: aumento de grau · Empty Variable",
    loadComponent: () => import("./paginas/grau.page").then((m) => m.GrauPage),
  },
  {
    path: "radar/guias",
    canActivate: [autenticadoGuard],
    title: "Radar: guias · Empty Variable",
    loadComponent: () => import("./paginas/guias.page").then((m) => m.GuiasPage),
  },
  {
    path: "radar/guias/:id",
    canActivate: [autenticadoGuard],
    title: "Guia do Radar · Empty Variable",
    loadComponent: () => import("./paginas/guia.page").then((m) => m.GuiaPage),
  },
  {
    path: "radar/mudancas",
    canActivate: [autenticadoGuard],
    title: "Radar: mudanças · Empty Variable",
    loadComponent: () => import("./paginas/mudancas.page").then((m) => m.MudancasPage),
  },
  {
    path: "radar/pesquisas",
    canActivate: [autenticadoGuard],
    title: "Radar: pesquisas · Empty Variable",
    loadComponent: () => import("./paginas/pesquisas.page").then((m) => m.PesquisasPage),
  },
  {
    path: "radar/servidores",
    canActivate: [autenticadoGuard],
    title: "Radar: servidores · Empty Variable",
    loadComponent: () => import("./paginas/servidores.page").then((m) => m.ServidoresPage),
  },
  {
    path: "radar/divergencias",
    canActivate: [autenticadoGuard],
    title: "Radar: divergências · Empty Variable",
    loadComponent: () => import("./paginas/divergencias.page").then((m) => m.DivergenciasPage),
  },
  {
    path: "radar/conteudos/:id",
    canActivate: [autenticadoGuard],
    title: "Conteúdo do Radar · Empty Variable",
    loadComponent: () => import("./paginas/conteudo.page").then((m) => m.ConteudoPage),
  },
];
