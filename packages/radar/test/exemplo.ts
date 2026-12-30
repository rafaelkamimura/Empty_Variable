import { lerExportacao, PASTA_DO_EXEMPLO } from "../src/node.js";

export { PASTA_DO_EXEMPLO };

/** Cópia nova a cada chamada: os testes podem estragar à vontade. */
export const exemplo = () => lerExportacao(PASTA_DO_EXEMPLO).dados;
