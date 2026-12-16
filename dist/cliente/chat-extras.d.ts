import type { ConversaMube, GestaoDosGruposMube, MensagemMube, MensagemNaConversaMube, SugestaoDoTicketMube, TicketDaMensagemMube } from "../tipos.js";
import { Icone } from "./ui.js";
/** «INF-26 · Correção»; verde quando concluído. Abre o ticket a quem o pode ver. */
export declare function SeloDoTicket({ ticket, aoAbrir, titulo }: {
    ticket: TicketDaMensagemMube;
    aoAbrir?: (numero: number) => void;
    titulo?: string;
}): import("react/jsx-runtime").JSX.Element;
/**
 * Ao centro, sem autor: o texto da Mube e o selo do ticket com o estado de agora.
 * Com o ticket à espera do aceite, quem relatou (ou tem a permissão dos tickets)
 * responde «Está resolvido» ou «Ainda não está» (com o motivo).
 */
export declare function AvisoDoTicket({ mensagem: m, podeResponder, aoAbrirTicket, onAceitar, onRecusar, }: {
    mensagem: MensagemMube;
    podeResponder: boolean;
    aoAbrirTicket?: (numero: number) => void;
    onAceitar: (numero: number) => Promise<void>;
    onRecusar: (numero: number, motivo: string) => Promise<void>;
}): import("react/jsx-runtime").JSX.Element;
export declare function MarcasDoDestaque({ mensagem: m, minha }: {
    mensagem: MensagemMube;
    minha: boolean;
}): import("react/jsx-runtime").JSX.Element | null;
/** Como no WhatsApp: uma fixada de cada vez; tocar leva a ela e passa à seguinte. */
export declare function FaixaDasFixadas({ fixadas, onIr }: {
    fixadas: MensagemMube[];
    onIr: (mensagemId: string) => void;
}): import("react/jsx-runtime").JSX.Element | null;
/**
 * Pede a sugestão (título, impacto, tickets parecidos) 700 ms depois de a
 * escolha parar. Sem IA (ou com erro) dá null e o formulário segue como antes.
 */
export declare function useSugestaoDoTicket(ids: readonly string[], ativo: boolean, sugerir: (ids: string[]) => Promise<SugestaoDoTicketMube | null>): {
    sugestao: SugestaoDoTicketMube | null;
    aPreparar: boolean;
};
/** «Parece o INF-22» com «Acrescentar ao INF-22», por cima do impacto. */
export declare function SemelhantesDaSugestao({ semelhantes, aTratar, onAcrescentar, }: {
    semelhantes: SugestaoDoTicketMube["semelhantes"];
    aTratar: boolean;
    onAcrescentar: (t: {
        numero: number;
        codigo: string;
    }) => void;
}): import("react/jsx-runtime").JSX.Element | null;
export declare function LinhaComCaixa({ nome, foto, marcada, desligada, aoMudar, extra, aMudar, }: {
    nome: string;
    foto?: string | null;
    marcada: boolean;
    desligada?: boolean;
    aoMudar: (v: boolean) => void;
    extra?: string | null;
    aMudar?: boolean;
}): import("react/jsx-runtime").JSX.Element;
/** O botão redondo do cabeçalho que abre um painel (permissões, decisores). */
export declare function BotaoDoCabecalho({ icone, rotulo, alternar, aberto }: {
    icone: Parameters<typeof Icone>[0]["nome"];
    rotulo: string;
    alternar: (e: React.MouseEvent<HTMLElement>) => void;
    aberto: boolean;
}): import("react/jsx-runtime").JSX.Element;
export declare function DecisoresDoGeral({ carregar, onMarcar, utilizadorId }: {
    carregar: () => Promise<GestaoDosGruposMube>;
    onMarcar: (pessoa: string, decisor: boolean) => Promise<void>;
    utilizadorId: string;
}): import("react/jsx-runtime").JSX.Element;
/** O nome, as pessoas da equipa e os da Mube. Ao criar, quem cria entra sempre; ao gerir, também se arquiva. */
export declare function GrupoDaMube({ conversa, utilizadorId, carregar, onCriar, onMudar, onArquivar, onCriado, aoFechar, }: {
    /** Sem conversa, cria; com ela, gere. */
    conversa: ConversaMube | null;
    utilizadorId: string;
    carregar: () => Promise<GestaoDosGruposMube>;
    onCriar: (dados: {
        titulo: string;
        clientes: string[];
        mube?: string[];
    }) => Promise<ConversaMube>;
    onMudar: (conversaId: string, dados: {
        titulo?: string;
        clientes?: string[];
        mube?: string[];
    }) => Promise<ConversaMube>;
    onArquivar: (conversaId: string) => Promise<void>;
    onCriado?: (conversa: ConversaMube) => void;
    aoFechar: () => void;
}): import("react/jsx-runtime").JSX.Element;
/** A lupa ao lado da pesquisa: procurar nas mensagens das conversas com a Mube, e as Decisões de todas. */
export declare function ProcurarNasConversas({ pesquisar, decisoes, onAbrir, }: {
    pesquisar: (q: string) => Promise<MensagemNaConversaMube[]>;
    decisoes: () => Promise<MensagemNaConversaMube[]>;
    onAbrir: (conversaId: string, mensagemId: string) => void;
}): import("react/jsx-runtime").JSX.Element;
