/**
 * A parte servidor do componente, a instalar no software do cliente (K16,
 * requisito 13 do mapa do v1). Num só Route Handler do Next:
 *
 *   // app/api/mube/[...caminho]/route.ts
 *   import { criarRotasMube, armazemSupabase } from "@mubesystems/componente-operacional/servidor"
 *   export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
 *     utilizador: async () => { … quem tem sessão no software do cliente … },
 *     armazem: armazemSupabase(supabaseComServiceRole),
 *     // conversas: true,   // as conversas com a Mube (v0.6.0), desligadas por omissão
 *     // aoFalhar: (erro, { onde, nivel }) => …,   // as falhas do pacote no registo de erros do software (v0.13.0)
 *   })
 *
 * Desde a 0.13.0, por omissão qualquer pessoa com sessão reporta e vê os seus
 * pedidos; o gestor escolhe em "Acessos" quem vê os de todos, a Drive e as
 * credenciais. O modo anterior pede `relatosAbertos: false` e `proprios: false`.
 *
 * O navegador só fala com estas rotas; a chave do projeto fica aqui (requisito
 * 1). Quem pede é sempre o utilizador da sessão do software do cliente, nunca
 * um id vindo do navegador.
 */
import type { Armazem } from "./armazem.js";
import type { ConversaMube, Estado, EstadoDaSugestao, MensagemMube, PessoaDaEquipa, TicketNaCopia, Utilizador } from "../tipos.js";
export { armazemEmMemoria, armazemSupabase, type Armazem, type ArmazemDeConversas } from "./armazem.js";
export type { ConversaMube, Estado, ImpactoMube, MembroDaMube, MencaoMube, MensagemMube, PessoaDaEquipa, TicketDaMensagemMube, TicketNaCopia, Utilizador } from "../tipos.js";
/**
 * Uma mudança de estado de um ticket (o evento `estado` do webhook), para o
 * gancho `aoMudarTicket` (v0.7.0). `relatadoPor` vem do próprio
 * evento: valem mesmo quando a cópia não conseguiu ler o ticket.
 */
/**
 * v0.18.0: uma mensagem nova numa conversa com a Mube, para o software avisar
 * as pessoas (`aoMensagemNova`). Os ids são os do software.
 */
export interface MensagemNovaMube {
    conversa: ConversaMube;
    mensagem: MensagemMube;
    /** Quem deve ser avisado: os participantes sem quem escreveu, e as contas da Mube mencionadas. */
    destinatarios: string[];
    /** Destes, quem foi mencionado (o aviso deve dizê-lo). */
    mencionados: string[];
}
/**
 * v0.18.0: quem avisar de uma mensagem nova. Todas as pessoas do cliente da
 * conversa, menos quem escreveu (como num grupo do WhatsApp). As contas da
 * Mube no software (`contas`: conta → membro) só quando o membro é mencionado:
 * o resto acompanham-no no Operacional. Ninguém é avisado de si próprio.
 */
export declare function avisoDaMensagem(conversa: Pick<ConversaMube, "participantes">, mensagem: Pick<MensagemMube, "autor" | "mencoes" | "apagada" | "sistema">, contas?: Map<string, string>): {
    destinatarios: string[];
    mencionados: string[];
};
export interface MudancaDeTicket {
    /** O ticket como ficou na cópia (sem os URLs assinados). */
    ticket: TicketNaCopia;
    estado: Estado;
    estadoAnterior: Estado | null;
    /** Quem relatou, com o id do seu software; null se o ticket nasceu na Mube. */
    relatadoPor: {
        id: string;
        nome: string | null;
    } | null;
}
export interface ConfiguracaoMube {
    /** Endereço do Operacional. Por omissão, `MUBE_URL`. */
    url?: string;
    /** Chave de API do projeto. Por omissão, `MUBE_CHAVE`. */
    chave?: string;
    /** Por omissão, `MUBE_CLIENTE_ID`. */
    clienteId?: string;
    /** Por omissão, `MUBE_PROJETO_ID`. */
    projetoId?: string;
    /**
     * Quem está com sessão no software do cliente. Sem sessão: null. `gestor`
     * vê o separador "Acessos"; `liberado`, `drive` e `credenciais`, se vierem,
     * sobrepõem-se à escolha feita lá (S14, S18, S59, S63).
     */
    utilizador: (request: Request) => Promise<Utilizador | null>;
    /** A equipa do software do cliente, de onde o gestor escolhe quem tem acesso ao suporte. */
    equipa?: () => Promise<PessoaDaEquipa[]>;
    /** Onde fica a cópia do estado. */
    armazem: Armazem;
    /**
     * As conversas com a Mube (v0.6.0): o grupo geral, as TaskForces e as
     * individuais, para mostrar no chat do software. **Desligadas por omissão**
     * (D9): sem a opção, o pacote faz o mesmo que a v0.5. Ligadas, declara-as à
     * plataforma ao arrancar (`PUT /api/v1/capacidades`), envia a `equipa` ao
     * arrancar e de hora a hora, e abre as rotas `conversas/*` e `equipa-mube`.
     * `false` (explícito) diz à plataforma que as desligou.
     */
    conversas?: boolean;
    /**
     * D8: chamado depois de cada mudança guardada numa conversa, com os ids (do
     * software) de quem a vê. Para o software mandar o seu sinal de tempo real
     * ao navegador dessas pessoas; os hooks voltam a ler pela rota do servidor.
     */
    aoMudarConversas?: (conversaId: string, utilizadoresIds: string[]) => void | Promise<void>;
    /**
     * v0.7.0: qualquer pessoa com sessão no software pode reportar um erro ou
     * uma sugestão (`POST relatos` e o envio dos ficheiros do relato), liberada
     * ou não. **Ligado por omissão desde a 0.13.0**; `false` volta ao modo da
     * 0.6, em que quem não está liberado recebe `403 nao_liberado`.
     */
    relatosAbertos?: boolean;
    /**
     * v0.12.0: cada pessoa vê e acompanha os seus pedidos — os tickets que
     * reportou e as sugestões que fez. Ver os de toda a equipa (tickets e
     * sugestões, um só acesso) é escolha do gestor em "Acessos" («Ver todos»,
     * guardada onde ficava a permissão de Sugestões); o gestor vê sempre tudo.
     * `liberado` passa a dizer só que a pessoa escreve na plataforma (comentar,
     * aceitar, recusar) e é a base da Drive e das credenciais, escolhidas uma a
     * uma. Pede `relatosAbertos`. **Ligado por omissão desde a 0.13.0**: quem
     * comenta, aceita ou recusa um ticket seu pela primeira vez é liberado
     * sozinho (sem Drive nem credenciais). `false` volta ao modo da 0.11.
     */
    proprios?: boolean;
    /**
     * v0.13.0: as falhas do pacote (a cópia que não grava, um gancho que
     * rebentou, o SQL por reaplicar), para o registo de erros do software (ex.:
     * Sentry). \`nivel\`: "erro" é um defeito a corrigir; "aviso", uma situação
     * esperada mas a acompanhar. Sem a opção, vão para o \`console.error\`.
     * Nunca deve lançar: um erro aqui é ignorado.
     */
    aoFalhar?: (erro: unknown, contexto: {
        onde: string;
        nivel: "erro" | "aviso";
    }) => void;
    /**
     * v0.7.0: chamado em cada mudança de estado de um ticket (evento `estado`
     * do webhook), depois de a cópia se atualizar. Para o software avisar quem
     * reportou (ex.: quem não está liberado e não vê os tickets). Um erro aqui
     * fica no log e não falha o webhook; o evento não volta a ser tratado.
     * O webhook tem de responder em 10 s: o gancho espera-se até 5 s, e o que
     * demorar mais deve ir para uma fila (ou o `after()` do Next).
     */
    aoMudarTicket?: (mudanca: MudancaDeTicket) => void | Promise<void>;
    /**
     * v0.8.0: chamado quando a Mube decide uma sugestão ou ela fica feita (evento
     * `sugestao` do webhook), para o software avisar quem sugeriu. Um erro aqui
     * fica no log e não falha o webhook; o evento não volta a ser tratado.
     */
    aoMudarSugestao?: (mudanca: MudancaDeSugestao) => void | Promise<void>;
    /**
     * v0.18.0: chamado uma vez por mensagem nova numa conversa (evento `mensagem`
     * com `acao: "nova"`), depois de a cópia gravar, com quem avisar e quem foi
     * mencionado (`avisoDaMensagem`). Para o software criar os seus avisos (o
     * sininho, o push), como num chat de equipa. Um webhook repetido não volta a
     * chamá-lo. Um erro fica no log e não falha o webhook; espera-se até 5 s.
     */
    aoMensagemNova?: (aviso: MensagemNovaMube) => void | Promise<void>;
    /**
     * v0.10.0: quantos dias de mensagens a cópia das conversas guarda
     * (`mube_conversa_mensagens`). As mais antigas apagam-se de hora a hora; a
     * plataforma continua a tê-las (e a servi-las quando está em linha). Sem a
     * opção, guarda tudo (como até à 0.9).
     */
    retencaoDias?: number;
}
/** Uma sugestão que mudou de estado, para o gancho `aoMudarSugestao` (v0.8.0). */
export interface MudancaDeSugestao {
    sugestao: {
        numero: number;
        codigo: string;
        titulo: string;
    };
    estado: EstadoDaSugestao;
    estadoAnterior: EstadoDaSugestao | null;
    /** A resposta da Mube, quando há. */
    resposta: string | null;
    /** O id no software do cliente de quem sugeriu. */
    sugeridoPor: {
        id: string;
    } | null;
}
/**
 * A versão do pacote em que o SQL (\`sql/componente-mube.sql\`) mudou por último.
 * O SQL grava-a em \`mube_estado\`; abaixo dela, o pacote avisa pelo \`aoFalhar\`.
 */
export declare const VERSAO_DO_SQL = "0.13.0";
/** "0.12.1" < "0.13.0", número a número. */
export declare function versaoAntes(a: string, b: string): boolean;
export declare function criarRotasMube(config: ConfiguracaoMube): {
    GET: (request: Request, contexto: {
        params: Promise<{
            caminho?: string[];
        }>;
    }) => Promise<Response>;
    POST: (request: Request, contexto: {
        params: Promise<{
            caminho?: string[];
        }>;
    }) => Promise<Response>;
    PUT: (request: Request, contexto: {
        params: Promise<{
            caminho?: string[];
        }>;
    }) => Promise<Response>;
    PATCH: (request: Request, contexto: {
        params: Promise<{
            caminho?: string[];
        }>;
    }) => Promise<Response>;
    DELETE: (request: Request, contexto: {
        params: Promise<{
            caminho?: string[];
        }>;
    }) => Promise<Response>;
};
/**
 * A lista de quem o software do cliente liberou neste projeto (S14, S18).
 * Chamar quando a lista muda (e uma vez na instalação): quem não vier deixa de
 * estar liberado na plataforma.
 */
export declare function sincronizarLiberados(utilizadores: Omit<Utilizador, "liberado" | "gestor">[], config?: Pick<ConfiguracaoMube, "url" | "chave" | "clienteId" | "projetoId">): Promise<{
    liberados: number;
    entraram: number;
    sairam: number;
}>;
/**
 * A equipa do software do cliente, para as conversas (D3): quem não vier sai
 * da equipa e deixa de ver as conversas. Com `conversas: true` o servidor já a
 * envia ao arrancar e de hora a hora; chamar isto quando a equipa muda.
 */
export declare function sincronizarEquipaMube(pessoas: PessoaDaEquipa[], config?: Pick<ConfiguracaoMube, "url" | "chave" | "clienteId" | "projetoId">): Promise<{
    equipa: number;
    entraram: number;
    sairam: number;
}>;
