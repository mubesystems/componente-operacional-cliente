import { type NomeDoIcone } from "./ui.js";
/**
 * O que distingue a Mube no chat do software: é uma empresa de fora (o parceiro
 * tecnológico), por isso leva sempre o logótipo dela e a etiqueta «Mube» — nunca
 * a marca do software.
 */
/** A etiqueta «Mube» ao lado de um nome. */
export declare function EtiquetaMube(): import("react/jsx-runtime").JSX.Element;
/**
 * O avatar de um grupo com a Mube. O geral leva o logótipo; uma TaskForce, o ícone do
 * assunto (v0.15.0: Marketing, Recrutamento, …) com o logótipo da Mube no canto.
 */
export declare function AvatarDoGrupo({ tamanho, icone }: {
    tamanho?: number;
    icone?: NomeDoIcone | null;
}): import("react/jsx-runtime").JSX.Element;
/** Uma pessoa da Mube: a fotografia (ou as iniciais) com o logótipo no canto, para nunca se confundir com um colega. */
export declare function AvatarDaMube({ nome, foto, tamanho }: {
    nome: string;
    foto?: string | null;
    tamanho?: number;
}): import("react/jsx-runtime").JSX.Element;
