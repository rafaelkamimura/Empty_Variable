// Rotas da Administração (diretrizes §3.1): início, usuários e anúncios. Estoque e loja têm as suas nas próprias features.
import type { Routes } from "@angular/router";
import { adminGuard } from "../../core/guardas";

export const ROTAS_ADMIN: Routes = [
  {
    path: "admin",
    pathMatch: "full",
    canActivate: [adminGuard],
    title: "Administração · Empty Variable",
    loadComponent: () => import("./paginas/inicio.page").then((m) => m.InicioPage),
  },
  {
    path: "admin/usuarios",
    canActivate: [adminGuard],
    title: "Usuários · Empty Variable",
    loadComponent: () => import("./paginas/usuarios.page").then((m) => m.UsuariosPage),
  },
  {
    path: "admin/anuncios",
    canActivate: [adminGuard],
    title: "Anúncios · Empty Variable",
    loadComponent: () => import("./paginas/anuncios.page").then((m) => m.AnunciosPage),
  },
];
