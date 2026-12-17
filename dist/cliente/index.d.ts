export declare const PaginaMube: import("react").ComponentType<{
    base?: string;
    rotulo?: string;
    tema?: import("./componente.js").Tema;
    moldura?: boolean;
    className?: string;
    sugestoes?: boolean;
}>;
export declare const ConversasMube: import("react").ComponentType<{
    base?: string;
    tema?: import("./componente.js").Tema;
    className?: string;
    aoAbrirTicket?: (numero: number) => void;
    ticketNaFolha?: boolean;
    novoGrupoDaEquipa?: () => void;
    aoAbrirConversa?: (id: string | null) => void;
    conversaInicial?: string | null;
    mensagemInicial?: string | null;
}>;
export declare const ComponenteMube: import("react").ComponentType<{
    base?: string;
    rotulo?: string;
    tema?: import("./componente.js").Tema;
    posicao?: "direita" | "esquerda";
    sugestoes?: boolean;
}>;
export declare const AvisoMube: import("react").ComponentType<{
    base?: string;
    href?: string;
    rotulo?: string;
    tema?: import("./componente.js").Tema;
    posicao?: "direita" | "esquerda";
}>;
export declare const ContadorMube: import("react").ComponentType<{
    base?: string;
    className?: string;
}>;
export declare const RelatarMube: import("react").ComponentType<{
    base?: string;
    href?: string;
    atalho?: string | false;
    tema?: import("./componente.js").Tema;
    navegar?: (url: string) => void;
    sugestoes?: boolean;
}>;
export { abrirRelatoMube, useNovidadesMube } from "./componente.js";
export { recarregarConversasMube, useConversasMube, useMensagensMube, useNaoLidosMube } from "./conversas.js";
export { useEntregasMube, useReunioesMube } from "./projeto.js";
export type { EntregaMube, EstadoDaEntregaMube, ReuniaoMube, TicketDaConversaMube } from "../tipos.js";
export type { Estado, EstadoDaSugestao, Impacto, SugestaoDetalhe, SugestaoResumo, TicketDetalhe, TicketResumo, Notificacao } from "../tipos.js";
export type { ConversaMube, GestaoDosGruposMube, ImpactoMube, MembroDaMube, MencaoMube, MensagemMube, MensagemNaConversaMube, PessoaNaConversa, SugestaoDoTicketMube, TicketDaMensagemMube, TipoDeConversa } from "../tipos.js";
