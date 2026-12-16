import { type ReactNode } from "react";
/**
 * Os recados do ecrã das conversas (v0.14.0): «Ticket criado: INF-26», «Não foi
 * possível enviar…». Um de cada vez, em baixo ao centro, 4 segundos. Fazem o
 * papel dos «toasts» do software, sem depender deles.
 */
export type TomDoRecado = "ok" | "erro" | "aviso" | "info";
export declare const useRecado: () => (texto: string, tom?: TomDoRecado) => void;
/** A mensagem de um erro do pacote (já em PT-PT) ou a de omissão. */
export declare const mensagemDoErro: (e: unknown, omissao: string) => string;
export declare function Recados({ children }: {
    children: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
