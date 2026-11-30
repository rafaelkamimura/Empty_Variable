// Tratamento de erro da API (diretrizes §3.3, core/http): a mensagem que vai para o usuário.

/** Extrai a mensagem de erro da API (NestJS: { message }) para mostrar ao usuário. */
export function mensagemDeErro(erro: unknown): string {
  const corpo = (erro as { error?: { message?: unknown } } | null)?.error;
  const msg = corpo?.message;
  if (typeof msg === "string") return msg;
  if (Array.isArray(msg)) return msg.join(" ");
  return "Não foi possível concluir a operação. Tente novamente.";
}
