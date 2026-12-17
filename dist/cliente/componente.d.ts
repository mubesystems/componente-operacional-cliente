import { type Api } from "./api.js";
import type { NotificacaoLida, Sessao } from "../tipos.js";
export type Separador = "tickets" | "sugestoes" | "drive" | "credenciais" | "notificacoes" | "acessos";
export interface Contexto {
    api: Api;
    sessao: Sessao;
    avisos: NotificacaoLida[];
    recarregarAvisos: () => void;
    /** Depois de mudar os acessos: o próprio gestor pode ter ganho ou perdido o acesso. */
    recarregarSessao: () => void;
    /** Muda quando há novidades: as listas abertas recarregam. */
    versao: number;
    abrirTicket: (numero: number) => void;
    /** v0.8.0: abre uma sugestão na secção dela. */
    abrirSugestao: (numero: number) => void;
    sugestaoAberta: number | null;
    fecharSugestao: () => void;
    /** Muda de secção (ex.: um aviso de credencial abre as Credenciais). */
    abrirSeparador: (s: Separador) => void;
    ticketAberto: number | null;
    fecharTicket: () => void;
    /** v0.7.0: o novo relato deixa escolher entre erro e sugestão (opção `sugestoes`). */
    sugestoes?: boolean;
}
/** v0.7.0: pode reportar (quem está liberado ou, com `relatosAbertos`, qualquer pessoa com sessão). */
export declare const podeRelatar: (s: Sessao | null | undefined) => boolean;
/** v0.12.0: vê os tickets (com `proprios` no servidor, toda a gente vê os seus). Sem o campo, vale `liberado`. */
export declare const veTickets: (s: Sessao | null | undefined) => boolean;
/** v0.19.0: para uma peça fora da página (as conversas) dar o contexto ao detalhe do ticket. */
export declare const ProvedorDoSuporte: import("react").Provider<Contexto | null>;
export declare const useSuporte: () => Contexto;
export type Tema = "claro" | "escuro" | "auto";
export declare function useMotor(base: string, { ativo, cadencia }?: {
    ativo?: boolean | undefined;
    cadencia?: number | undefined;
}): {
    api: {
        sessao: () => Promise<Sessao>;
        tickets: () => Promise<{
            tickets: import("./api.js").TicketNaLista[];
        }>;
        ticket: (numero: number) => Promise<{
            ticket: import(".").TicketDetalhe;
            defasado: boolean;
        }>;
        relatar: (corpo: {
            texto?: string;
            impacto: string;
            ficheiros: string[];
            chaveIdempotencia: string;
        }) => Promise<{
            ticket: import(".").TicketDetalhe;
            repetido: boolean;
        }>;
        sugestoes: () => Promise<{
            sugestoes: import(".").SugestaoResumo[];
        }>;
        sugestao: (numero: number) => Promise<{
            sugestao: import(".").SugestaoDetalhe;
        }>;
        sugerir: (corpo: {
            texto?: string;
            ficheiros: string[];
            chaveIdempotencia: string;
        }) => Promise<{
            sugestao: import(".").SugestaoDetalhe;
            repetida: boolean;
        }>;
        transcrever: (ficheiro: string) => Promise<{
            texto: string | null;
        }>;
        comentar: (numero: number, corpo: string, respostaA?: string | null, ficheiros?: string[]) => Promise<unknown>;
        aceitar: (numero: number) => Promise<unknown>;
        recusar: (numero: number, motivo: string, ficheiros: string[]) => Promise<unknown>;
        drive: () => Promise<import("../tipos.js").Drive>;
        criarPasta: (nome: string, pastaId: string | null) => Promise<unknown>;
        porNaDrive: (ficheiroId: string, pastaId: string | null) => Promise<unknown>;
        mudar: (tipo: "pasta" | "item", id: string, mudanca: {
            nome?: string;
            pastaId?: string | null;
        }) => Promise<unknown>;
        apagar: (tipo: "pasta" | "item", id: string) => Promise<unknown>;
        urlDoItem: (id: string, descarregar?: boolean) => Promise<{
            url: string;
        }>;
        notificacoes: () => Promise<{
            notificacoes: NotificacaoLida[];
        }>;
        marcarLidas: (ids: string[] | "todas") => Promise<unknown>;
        acessos: () => Promise<import("../tipos.js").Acessos>;
        definirAcessos: (acessos: {
            id: string;
            drive: boolean;
            credenciais: boolean;
        }[], sugestoes: string[]) => Promise<{
            liberados: number;
            comDrive: number;
            comCredenciais?: number;
        }>;
        credenciais: () => Promise<import("../tipos.js").Credenciais>;
        marcarTour: (estado: import("../tipos.js").EstadoDoTour) => Promise<unknown>;
        enviarCredencial: (corpo: {
            modelo: import("../credenciais.js").ModeloDeCredencial;
            nome?: string;
            url?: string;
            campos: import("../credenciais.js").CamposDaCredencial;
            pedidoId?: string;
        }) => Promise<unknown>;
        editarCredencial: (id: string, corpo: {
            nome?: string;
            url?: string;
            campos: import("../credenciais.js").CamposDaCredencial;
        }) => Promise<unknown>;
        revelarCredencial: (id: string) => Promise<{
            conteudo: import("../credenciais.js").CamposDaCredencial;
        }>;
        retirarCredencial: (id: string) => Promise<unknown>;
        enviar: (ficheiro: Blob, nome: string, aoProgresso?: (fracao: number) => void, sinal?: AbortSignal, caminho?: string) => Promise<import("../tipos.js").Ficheiro>;
        conversas: () => Promise<{
            conversas: import(".").ConversaMube[];
            defasado: boolean;
            podeCriarGrupos?: boolean;
        }>;
        porLerConversas: () => Promise<{
            naoLidos: number;
            conversas: number;
            fonte: "copia" | "plataforma";
        }>;
        equipaMube: () => Promise<{
            membros: import(".").MembroDaMube[];
            conversaIndividual: boolean;
        }>;
        mensagens: (conversaId: string, antes?: string | null) => Promise<{
            conversa: import(".").ConversaMube;
            mensagens: import(".").MensagemMube[];
            seguinte: string | null;
            defasado: boolean;
        }>;
        escrever: (conversaId: string, corpo: string, opcoes?: {
            respostaA?: string | null;
            ficheiros?: string[];
            mencoes?: {
                tipo: "mube" | "cliente";
                id: string;
            }[];
        }) => Promise<{
            mensagem: import(".").MensagemMube;
        }>;
        editarMensagem: (conversaId: string, mensagemId: string, corpo: string) => Promise<unknown>;
        apagarMensagem: (conversaId: string, mensagemId: string) => Promise<unknown>;
        marcarConversaLida: (conversaId: string, ate?: string) => Promise<unknown>;
        abrirIndividual: (pessoaId: string) => Promise<{
            conversa: import(".").ConversaMube;
            criada: boolean;
        }>;
        criarTicket: (conversaId: string, mensagemId: string, impacto: import(".").ImpactoMube, titulo?: string, outras?: string[]) => Promise<{
            repetido: boolean;
            juntadas?: number;
            ticket: {
                numero: number;
                codigo: string;
            };
        }>;
        acrescentarATicket: (conversaId: string, mensagemId: string, numero: number) => Promise<{
            ticket: {
                codigo: string;
            };
        }>;
        desligarTicket: (conversaId: string, mensagemId: string) => Promise<unknown>;
        ticketsDaConversa: (conversaId: string) => Promise<{
            tickets: import(".").TicketDaConversaMube[];
        }>;
        definirPermissao: (conversaId: string, alvo: string, criarTickets: boolean) => Promise<unknown>;
        enviarParaConversa: (ficheiro: Blob, nome: string, aoProgresso?: (fracao: number) => void, sinal?: AbortSignal) => Promise<import("../tipos.js").Ficheiro>;
        gestaoDosGrupos: () => Promise<import(".").GestaoDosGruposMube>;
        marcarDecisor: (pessoa: string, decisor: boolean) => Promise<unknown>;
        criarGrupo: (dados: {
            titulo: string;
            clientes: string[];
            mube?: string[];
        }) => Promise<{
            conversa: import(".").ConversaMube;
        }>;
        mudarGrupo: (conversaId: string, dados: {
            titulo?: string;
            clientes?: string[];
            mube?: string[];
        }) => Promise<{
            conversa: import(".").ConversaMube;
        }>;
        arquivarGrupo: (conversaId: string) => Promise<unknown>;
        aceitarNaConversa: (conversaId: string, numero: number) => Promise<unknown>;
        recusarNaConversa: (conversaId: string, numero: number, motivo: string, ficheiros?: string[]) => Promise<unknown>;
        sugestaoDoTicket: (conversaId: string, mensagens: string[]) => Promise<{
            sugestao: import(".").SugestaoDoTicketMube | null;
        }>;
        destacar: (conversaId: string, mensagemId: string, tipo: "fixada" | "decisao", ligado: boolean) => Promise<{
            mensagem: import(".").MensagemMube | null;
            mudaram: string[];
        }>;
        destaques: (conversaId: string) => Promise<{
            fixadas: import(".").MensagemMube[];
            decisoes: import(".").MensagemMube[];
        }>;
        decisoes: () => Promise<{
            decisoes: import(".").MensagemNaConversaMube[];
        }>;
        entregas: () => Promise<{
            entregas: import(".").EntregaMube[];
        }>;
        reunioes: () => Promise<{
            reunioes: import(".").ReuniaoMube[];
        }>;
        pesquisar: (q: string) => Promise<{
            resultados: import(".").MensagemNaConversaMube[];
        }>;
    };
    sessao: Sessao | null;
    avisos: NotificacaoLida[];
    versao: number;
    recarregarAvisos: () => void;
    recarregarSessao: () => void;
};
export declare function useNoNavegador(): boolean;
/**
 * O suporte da Mube como uma página do software do cliente (Figma: Embed 5.1
 * a 5.6): Tickets, Drive, Credenciais, Notificações e Acessos. Põe-se numa
 * rota própria (ex.: `app/(painel)/suporte/page.tsx`) e ocupa o espaço que o
 * layout lhe der. O atalho vive no menu do software (`useNovidadesMube`) e o
 * aviso flutuante só aparece com novidades (`AvisoMube`).
 *
 * Aceita `?secao=notificacoes` (ou tickets, drive, credenciais, acessos) e
 * `?ticket=12` no endereço, para os atalhos levarem ao sítio certo.
 *
 * Por omissão ocupa a área de conteúdo toda, sem moldura (o menu do software
 * fica ao lado), com o espaço da barra do iPhone reservado em baixo.
 */
export declare function PaginaMube({ base, rotulo, tema, moldura, className, sugestoes, }: {
    /** Onde está montada a parte servidor (o Route Handler `[...caminho]`). */
    base?: string;
    rotulo?: string;
    /** "auto" segue a página (a classe `dark` do <html>). */
    tema?: Tema;
    /** `true`: com a borda e os cantos arredondados (um cartão dentro da página). Por omissão, a área toda, sem moldura. */
    moldura?: boolean;
    /** Para dar a altura (por omissão, a altura do contentor). */
    className?: string;
    /** v0.7.0: o novo relato deixa escolher entre «Erro» e «Sugestão». Por omissão, só erros. */
    sugestoes?: boolean;
}): import("react/jsx-runtime").JSX.Element;
/**
 * Para o item do menu do software: se a pessoa tem acesso ao suporte (para
 * mostrar o item) e quantas novidades por ler (para o número ao lado).
 *
 *   const { acesso, porLer } = useNovidadesMube()
 *   {acesso && <ItemDoMenu href="/suporte" rotulo="Suporte" contagem={porLer} />}
 */
export declare function useNovidadesMube({ base }?: {
    base?: string;
}): {
    /** Ainda a saber quem é. */
    aCarregar: boolean;
    /** Liberado para o suporte ou gestor dos acessos: o item do menu aparece. */
    acesso: boolean;
    porLer: number;
    /** O aviso mais recente por ler (para uma pista no menu, se quiser). */
    ultimo: NotificacaoLida | null;
};
/**
 * O número de novidades por ler, para pôr ao lado do item do menu. Não
 * aparece sem novidades nem a quem não tem acesso ao suporte.
 *
 *   <Link href="/suporte">Suporte <ContadorMube /></Link>
 *
 * Por omissão é a pílula do componente; com `className`, só o número, com o
 * estilo do software (ex.: `<ContadorMube className="ml-auto rounded-full bg-primary px-1.5 text-xs" />`).
 */
export declare function ContadorMube({ base, className }: {
    base?: string;
    className?: string;
}): import("react/jsx-runtime").JSX.Element | null;
/**
 * O aviso flutuante: só aparece quando há novidades por ler (uma resposta da
 * equipa, uma mudança de estado, um pedido de aceite ou de credencial) e leva
 * à página do suporte, às Notificações. Não aparece na própria página, e o X
 * fecha-o até ao próximo acesso.
 */
export declare function AvisoMube({ base, href, rotulo, tema, posicao, }: {
    base?: string;
    /** O endereço da página do suporte (onde está o `PaginaMube`). */
    href?: string;
    rotulo?: string;
    tema?: Tema;
    posicao?: "direita" | "esquerda";
}): import("react").ReactPortal | null;
/**
 * Abre o "Reportar um problema" do `RelatarMube` montado na página. Para um
 * botão ou um item de menu do software:
 *
 *   <button onClick={() => abrirRelatoMube()}>Reportar um problema</button>
 *   <button onClick={() => abrirRelatoMube("sugestao")}>Sugerir uma ideia</button>
 *
 * Numa janela modal do software, fecha-a primeiro. v0.8.1: `"sugestao"` abre já em «Sugestão» (precisa de `sugestoes` no
 * `RelatarMube`). Qualquer outro valor, como o evento do clique, abre em «Erro».
 */
export declare function abrirRelatoMube(tipo?: unknown): void;
/**
 * O "Reportar um problema" em qualquer página do software, sem ir ao suporte:
 * monta-se uma vez no layout com sessão e abre por cima da página com o atalho
 * (por omissão ⌥⇧R / Alt+Shift+R) ou com `abrirRelatoMube()`. Ao enviar, a
 * pessoa fica onde estava: a confirmação mostra o código, e "Ver o ticket"
 * leva à página do suporte. Só abre a quem tem acesso ao suporte (ou, com
 * `relatosAbertos: true` no servidor, a qualquer pessoa com sessão); aos outros,
 * e se a sessão não responder, mostra um aviso. A página onde a pessoa estava
 * vai no fim do texto.
 * Com `sugestoes`, a pessoa escolhe entre «Erro» e «Sugestão».
 */
export declare function RelatarMube({ base, href, atalho, tema, navegar, sugestoes, }: {
    base?: string;
    /** O endereço da página do suporte (onde está o `PaginaMube`), para "Ver o ticket". */
    href?: string;
    /** Ex.: "alt+shift+r", "mod+shift+k" (mod = ⌘ no Mac, Ctrl no Windows). `false` desliga o atalho. */
    atalho?: string | false;
    tema?: Tema;
    /** Como abrir a página do suporte (ex.: `router.push` do Next). Por omissão, `location.assign`. */
    navegar?: (url: string) => void;
    /** v0.7.0: deixa escolher entre «Erro» e «Sugestão». Por omissão, só erros (o formulário de sempre). */
    sugestoes?: boolean;
}): import("react/jsx-runtime").JSX.Element | null;
/**
 * O suporte numa janela por cima do software, aberta pelo botão "Suporte" no
 * canto. Continua a funcionar, mas a forma recomendada é a página
 * (`PaginaMube`) com o atalho no menu e o `AvisoMube`.
 */
export declare function ComponenteMube({ base, rotulo, tema, posicao, sugestoes, }: {
    base?: string;
    rotulo?: string;
    tema?: Tema;
    posicao?: "direita" | "esquerda";
    /** v0.7.0: o novo relato deixa escolher entre «Erro» e «Sugestão». */
    sugestoes?: boolean;
}): import("react").ReactPortal | null;
/**
 * "auto": segue a página do software do cliente (a classe `dark`, o
 * `data-theme` ou o `color-scheme` do <html>), não o sistema: um componente
 * escuro numa página clara destoa.
 */
export declare function useEscuro(tema: Tema): boolean;
