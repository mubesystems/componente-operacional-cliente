import type { CamposDaCredencial, ModeloDeCredencial } from "../credenciais.js";
import type { Acessos, ConversaMube, Credenciais, Drive, EstadoDoTour, Ficheiro, GestaoDosGruposMube, ImpactoMube, MembroDaMube, MensagemMube, MensagemNaConversaMube, NotificacaoLida, Sessao, SugestaoDetalhe, SugestaoDoTicketMube, SugestaoResumo, TicketDetalhe, TicketNaCopia, EntregaMube, ReuniaoMube, TicketDaConversaMube } from "../tipos.js";
export declare class ErroDoSuporte extends Error {
    readonly codigo: string;
    readonly estado: number;
    constructor(mensagem: string, codigo: string, estado: number);
}
export type TicketNaLista = TicketNaCopia & {
    nao_lido?: boolean;
};
/** O navegador só fala com a parte servidor do software do cliente (nunca com a plataforma). */
export declare function criarApi(base: string): {
    sessao: () => Promise<Sessao>;
    tickets: () => Promise<{
        tickets: TicketNaLista[];
    }>;
    ticket: (numero: number) => Promise<{
        ticket: TicketDetalhe;
        defasado: boolean;
    }>;
    relatar: (corpo: {
        texto?: string;
        impacto: string;
        ficheiros: string[];
        chaveIdempotencia: string;
    }) => Promise<{
        ticket: TicketDetalhe;
        repetido: boolean;
    }>;
    sugestoes: () => Promise<{
        sugestoes: SugestaoResumo[];
    }>;
    sugestao: (numero: number) => Promise<{
        sugestao: SugestaoDetalhe;
    }>;
    sugerir: (corpo: {
        texto?: string;
        ficheiros: string[];
        chaveIdempotencia: string;
    }) => Promise<{
        sugestao: SugestaoDetalhe;
        repetida: boolean;
    }>;
    /** O texto de um áudio já enviado (v0.8.0). */
    transcrever: (ficheiro: string) => Promise<{
        texto: string | null;
    }>;
    comentar: (numero: number, corpo: string, respostaA?: string | null, ficheiros?: string[]) => Promise<unknown>;
    aceitar: (numero: number) => Promise<unknown>;
    recusar: (numero: number, motivo: string, ficheiros: string[]) => Promise<unknown>;
    drive: () => Promise<Drive>;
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
    acessos: () => Promise<Acessos>;
    definirAcessos: (acessos: {
        id: string;
        drive: boolean;
        credenciais: boolean;
    }[], sugestoes: string[]) => Promise<{
        liberados: number;
        comDrive: number;
        comCredenciais?: number;
    }>;
    credenciais: () => Promise<Credenciais>;
    marcarTour: (estado: EstadoDoTour) => Promise<unknown>;
    enviarCredencial: (corpo: {
        modelo: ModeloDeCredencial;
        nome?: string;
        url?: string;
        campos: CamposDaCredencial;
        pedidoId?: string;
    }) => Promise<unknown>;
    editarCredencial: (id: string, corpo: {
        nome?: string;
        url?: string;
        campos: CamposDaCredencial;
    }) => Promise<unknown>;
    revelarCredencial: (id: string) => Promise<{
        conteudo: CamposDaCredencial;
    }>;
    retirarCredencial: (id: string) => Promise<unknown>;
    enviar: (ficheiro: Blob, nome: string, aoProgresso?: (fracao: number) => void, sinal?: AbortSignal, caminho?: string) => Promise<Ficheiro>;
    conversas: () => Promise<{
        conversas: ConversaMube[];
        defasado: boolean;
        podeCriarGrupos?: boolean;
    }>;
    /** v0.7.0: o número por ler, contado na cópia do servidor do software (sem ir à plataforma). */
    porLerConversas: () => Promise<{
        naoLidos: number;
        conversas: number;
        fonte: "copia" | "plataforma";
    }>;
    equipaMube: () => Promise<{
        membros: MembroDaMube[];
        conversaIndividual: boolean;
    }>;
    mensagens: (conversaId: string, antes?: string | null) => Promise<{
        conversa: ConversaMube;
        mensagens: MensagemMube[];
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
        mensagem: MensagemMube;
    }>;
    editarMensagem: (conversaId: string, mensagemId: string, corpo: string) => Promise<unknown>;
    apagarMensagem: (conversaId: string, mensagemId: string) => Promise<unknown>;
    marcarConversaLida: (conversaId: string, ate?: string) => Promise<unknown>;
    abrirIndividual: (pessoaId: string) => Promise<{
        conversa: ConversaMube;
        criada: boolean;
    }>;
    criarTicket: (conversaId: string, mensagemId: string, impacto: ImpactoMube, titulo?: string, outras?: string[]) => Promise<{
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
        tickets: TicketDaConversaMube[];
    }>;
    definirPermissao: (conversaId: string, alvo: string, criarTickets: boolean) => Promise<unknown>;
    enviarParaConversa: (ficheiro: Blob, nome: string, aoProgresso?: (fracao: number) => void, sinal?: AbortSignal) => Promise<Ficheiro>;
    gestaoDosGrupos: () => Promise<GestaoDosGruposMube>;
    marcarDecisor: (pessoa: string, decisor: boolean) => Promise<unknown>;
    criarGrupo: (dados: {
        titulo: string;
        clientes: string[];
        mube?: string[];
    }) => Promise<{
        conversa: ConversaMube;
    }>;
    mudarGrupo: (conversaId: string, dados: {
        titulo?: string;
        clientes?: string[];
        mube?: string[];
    }) => Promise<{
        conversa: ConversaMube;
    }>;
    arquivarGrupo: (conversaId: string) => Promise<unknown>;
    aceitarNaConversa: (conversaId: string, numero: number) => Promise<unknown>;
    recusarNaConversa: (conversaId: string, numero: number, motivo: string, ficheiros?: string[]) => Promise<unknown>;
    sugestaoDoTicket: (conversaId: string, mensagens: string[]) => Promise<{
        sugestao: SugestaoDoTicketMube | null;
    }>;
    destacar: (conversaId: string, mensagemId: string, tipo: "fixada" | "decisao", ligado: boolean) => Promise<{
        mensagem: MensagemMube | null;
        mudaram: string[];
    }>;
    destaques: (conversaId: string) => Promise<{
        fixadas: MensagemMube[];
        decisoes: MensagemMube[];
    }>;
    decisoes: () => Promise<{
        decisoes: MensagemNaConversaMube[];
    }>;
    entregas: () => Promise<{
        entregas: EntregaMube[];
    }>;
    reunioes: () => Promise<{
        reunioes: ReuniaoMube[];
    }>;
    pesquisar: (q: string) => Promise<{
        resultados: MensagemNaConversaMube[];
    }>;
};
export type Api = ReturnType<typeof criarApi>;
