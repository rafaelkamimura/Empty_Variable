// Usuários e papéis (D38): tipos e regras puras da tela de usuários do admin.
import type { Papel } from "../../../core/usuario";

export type { Papel };

export interface UsuarioSistema {
  id: string;
  discordUsername: string;
  globalName: string | null;
  papel: Papel;
  ativo: boolean;
  ultimoLogin: string | null;
  jogador: { id: string; apelido: string } | null;
  /** Admin definido em ADMIN_DISCORD_IDS: o papel não muda pela tela. */
  papelFixo: boolean;
}

export const PAPEIS: readonly Papel[] = ["MEMBRO", "GESTOR", "ADMIN"];

export const ROTULO_PAPEL: Record<Papel, string> = {
  MEMBRO: "Cliente",
  GESTOR: "Gestor",
  ADMIN: "Administrador",
};

export const papelDe = (valor: string): Papel | null => PAPEIS.find((p) => p === valor) ?? null;

/** Por que o papel de um usuário não pode ser trocado aqui (null = pode). */
export function bloqueioPapel(u: UsuarioSistema, eu: string | undefined): string | null {
  if (u.papelFixo) return "Definido no .env (ADMIN_DISCORD_IDS)";
  if (u.id === eu) return "Você não muda o próprio papel";
  return null;
}

export function contagemPorPapel(usuarios: readonly UsuarioSistema[]): Record<Papel, number> {
  const c: Record<Papel, number> = { MEMBRO: 0, GESTOR: 0, ADMIN: 0 };
  for (const u of usuarios) c[u.papel]++;
  return c;
}
