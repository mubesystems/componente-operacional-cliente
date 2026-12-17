import type { ImpactoMube, MensagemMube } from "../tipos.js";
/** O que sobe e o que se escreve: as mesmas ações do compositor e da barra dos tickets. */
interface Acoes {
    enviarFicheiro: (ficheiro: Blob, nome: string) => Promise<{
        id: string;
    }>;
    enviar: (corpo: string, opcoes: {
        ficheiros?: string[];
    }) => Promise<MensagemMube>;
    criarTicket: (mensagemId: string, impacto: ImpactoMube) => Promise<{
        codigo: string;
        numero: number;
        repetido: boolean;
    }>;
}
/** O que o ecrã diz no fim: o ticket criado, ou a mensagem que ficou sem ticket. */
export type ResultadoDoRelato = {
    ok: true;
    codigo: string;
    repetido: boolean;
} | {
    ok: false;
    mensagemEnviada: boolean;
    erro: unknown;
};
/**
 * v0.16.0: «Reportar um problema» dentro da conversa (o botão preto do compositor).
 * A descrição e os anexos ficam como uma mensagem da conversa e o ticket nasce
 * dela — o selo, o estado e os avisos aparecem no chat, como num ticket criado
 * a partir das mensagens.
 */
export declare function reportarNaConversa(acoes: Acoes, descricao: string, anexos: File[], impacto: ImpactoMube): Promise<ResultadoDoRelato>;
export declare function ReportarNaConversa({ acoes, aoFechar, aoTerminar }: {
    acoes: Acoes;
    aoFechar: () => void;
    aoTerminar: (r: ResultadoDoRelato) => void;
}): import("react/jsx-runtime").JSX.Element;
export {};
