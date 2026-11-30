// Rotas da loja (diretrizes §3.1): as do membro e as filas e a taxa do admin, carregadas sob demanda.
import type { Routes } from "@angular/router";
import { adminGuard, autenticadoGuard, vinculadoGuard } from "../../core/guardas";

export const ROTAS_LOJA: Routes = [
  {
    path: "loja",
    canActivate: [autenticadoGuard],
    title: "Loja · Empty Variable",
    loadComponent: () => import("./paginas/catalogo.page").then((m) => m.CatalogoPage),
  },
  {
    path: "loja/compras",
    canActivate: [vinculadoGuard],
    title: "Minhas compras · Empty Variable",
    loadComponent: () => import("./paginas/compras.page").then((m) => m.ComprasPage),
  },
  {
    path: "loja/ofertas",
    canActivate: [vinculadoGuard],
    title: "Minhas ofertas · Empty Variable",
    loadComponent: () => import("./paginas/ofertas.page").then((m) => m.OfertasPage),
  },
  {
    path: "admin/compras",
    canActivate: [adminGuard],
    title: "Compras · Empty Variable",
    loadComponent: () => import("./paginas/fila-compras.page").then((m) => m.FilaComprasPage),
  },
  {
    path: "admin/ofertas",
    canActivate: [adminGuard],
    title: "Ofertas · Empty Variable",
    loadComponent: () => import("./paginas/fila-ofertas.page").then((m) => m.FilaOfertasPage),
  },
  {
    path: "admin/taxa",
    canActivate: [adminGuard],
    title: "Taxa da loja · Empty Variable",
    loadComponent: () => import("./paginas/taxa.page").then((m) => m.TaxaPage),
  },
];
