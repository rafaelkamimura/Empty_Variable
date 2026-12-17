/** Repositório público do RO Loot Filter no GitHub. */
export const REPOSITORIO_LOOTFILTER = "https://github.com/rafaelkamimura/rolootfilter";

/** Página da última release: o GitHub redireciona para a versão mais nova, sem mudar este endereço. */
export const ULTIMA_RELEASE = `${REPOSITORIO_LOOTFILTER}/releases/latest`;

/**
 * Download direto do programa na última release. O endereço depende do nome do arquivo anexado:
 * toda release nova precisa trazer um `RO.Loot.Filter.exe` (o GitHub troca os espaços por pontos).
 */
export const DOWNLOAD_LOOTFILTER = `${ULTIMA_RELEASE}/download/RO.Loot.Filter.exe`;
