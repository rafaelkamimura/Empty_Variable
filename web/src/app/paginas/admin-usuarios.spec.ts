import { bloqueioPapel, type UsuarioSistema } from "./admin-usuarios.component";

describe("usuários e papéis (D38)", () => {
  const u = (p: Partial<UsuarioSistema> = {}): UsuarioSistema => ({
    id: "u1",
    discordUsername: "ana",
    globalName: null,
    papel: "MEMBRO",
    ativo: true,
    ultimoLogin: null,
    jogador: null,
    papelFixo: false,
    ...p,
  });
  it("bloqueia o admin do .env e o próprio usuário", () => {
    expect(bloqueioPapel(u(), "eu")).toBeNull();
    expect(bloqueioPapel(u({ papelFixo: true, papel: "ADMIN" }), "eu")).toContain("ADMIN_DISCORD_IDS");
    expect(bloqueioPapel(u({ id: "eu" }), "eu")).toContain("próprio");
  });
});
