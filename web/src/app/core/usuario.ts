// Usuário da sessão (GET /api/auth/me), como o AuthService o guarda.

export type Papel = "ADMIN" | "GESTOR" | "MEMBRO";

export interface UsuarioMe {
  id: string;
  discordUsername: string;
  globalName: string | null;
  avatarUrl: string | null;
  papel: Papel;
  jogador: { id: string; apelido: string } | null;
  vinculoPendente: boolean;
}
