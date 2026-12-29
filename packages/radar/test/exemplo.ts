import { fileURLToPath } from "node:url";
import { lerExportacao } from "../src/node.js";

export const PASTA_DO_EXEMPLO = fileURLToPath(new URL("../exemplo", import.meta.url));

/** Cópia nova a cada chamada: os testes podem estragar à vontade. */
export const exemplo = () => lerExportacao(PASTA_DO_EXEMPLO).dados;
