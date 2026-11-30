// Chave única de linha em listas editáveis (participantes, reservas, encontros…): é ela, e nunca a
// posição, que identifica a linha no `track` e no `data-campo`.

let sequencia = 0;

export function novaChave(): string {
  // randomUUID só existe em contexto seguro (https ou localhost); fora dele, um contador basta.
  return globalThis.crypto?.randomUUID?.() ?? `linha-${Date.now()}-${++sequencia}`;
}
