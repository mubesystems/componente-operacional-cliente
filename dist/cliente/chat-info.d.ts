import type { ConversaMube, GestaoDosGruposMube, TicketDaConversaMube } from "../tipos.js";
/**
 * A informação de uma conversa, como no WhatsApp: abre-se pelo cabeçalho. Quem
 * está, e os tickets que nasceram dali; tocar neles abre o quadro com a fase de cada um.
 */
/** O que quem está a ver pode mudar; o que faltar não aparece. `equipa` e `mube` recebem a lista completa como deve ficar. */
export interface GestaoDasPessoas {
    carregar: () => Promise<GestaoDosGruposMube>;
    equipa?: (ids: string[]) => Promise<void>;
    mube?: (ids: string[]) => Promise<void>;
    permissao?: (id: string, dar: boolean) => Promise<void>;
}
export declare function InfoDaConversa({ conversa, carregarTickets, aoAbrirTicket, utilizadorId, gestao, onGerir, aoFechar, }: {
    conversa: ConversaMube;
    carregarTickets: () => Promise<TicketDaConversaMube[]>;
    /** Só quem pode abrir os tickets; os outros vêem em que fase está cada um. */
    aoAbrirTicket?: (numero: number) => void;
    utilizadorId: string;
    gestao?: GestaoDasPessoas;
    /** Mudar o nome ou arquivar (só a quem gere o grupo). */
    onGerir?: () => void;
    aoFechar: () => void;
}): import("react/jsx-runtime").JSX.Element;
