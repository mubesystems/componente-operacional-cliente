/**
 * As regras do ecrã das conversas (v0.14.0; antes viviam no ERP da Infinity):
 * o que o chat mostra de cada conversa e mensagem. Puras, sem React, para se
 * testarem sem a rede.
 */
import type { ConversaMube, ImpactoMube, MencaoMube, MensagemMube, TicketDaConversaMube, TicketDaMensagemMube } from "../tipos.js";
/** O nome da Mube, como aparece no chat (é o parceiro tecnológico, não a marca do ERP). */
export declare const NOME_DA_MUBE = "Mube";
/**
 * O título no chat. O grupo geral e a individual não trazem título da Mube:
 * o geral é «Mube» e a individual o nome do membro da Mube.
 */
export declare function tituloDaConversaMube(c: Pick<ConversaMube, "tipo" | "titulo" | "pessoa_mube">): string;
/** A linha por baixo do título (na lista sem mensagens, e no cabeçalho). */
export declare function subtituloDaConversaMube(c: Pick<ConversaMube, "tipo" | "participantes">): string;
/** A pré-visualização da última mensagem na lista; null sem mensagens. */
export declare function previaDaConversaMube(c: Pick<ConversaMube, "tipo" | "ultima">): string | null;
/** Mensagens por ler (a plataforma manda `por_ler` a quem pede a lista). */
export declare const porLerDaConversaMube: (c: Pick<ConversaMube, "por_ler">) => number;
/** Ainda aceita mensagens. Uma TaskForce arquivada fica só para leitura. */
export declare const aceitaMensagens: (c: Pick<ConversaMube, "arquivada"> | null | undefined) => boolean;
/**
 * A mensagem é da pessoa com sessão (só essas se editam e apagam). Na conta de um
 * membro da Mube (v0.15.0, `pessoaDaMube`), são as escritas por ele, com a marca da Mube.
 */
export declare function eMinha(m: Pick<MensagemMube, "autor">, utilizadorId: string, pessoaDaMube?: string | null): boolean;
/**
 * O Markdown das mensagens com uma quebra simples a contar como quebra (como
 * no Operacional e no componente): fora dos blocos de código, cada `\n` sozinho
 * passa a quebra dura. As linhas em branco (parágrafos) ficam iguais.
 */
export declare function comQuebrasSimples(md: string): string;
/** O código de um erro do pacote (a classe dele traz `codigo`); vazio se não tiver. */
export declare function codigoDoErro(e: unknown): string;
/** O impacto que se escolhe ao criar o ticket (o mesmo do «Reportar um problema»). */
export declare const IMPACTOS_DO_TICKET: {
    valor: ImpactoMube;
    rotulo: string;
    ajuda: string;
}[];
export type TomDoTicket = "aberto" | "resolvido" | "encerrado";
/** Neutro enquanto corre; verde quando concluído; cinzento quando encerrado (descartado). */
export declare function tomDoTicket(t: Pick<TicketDaMensagemMube, "estado">): TomDoTicket;
/** O texto do selo por baixo da mensagem: «INF-26 · Correção». */
export declare const rotuloDoTicket: (t: Pick<TicketDaMensagemMube, "codigo" | "estado_rotulo">) => string;
/**
 * Pode criar tickets (ou acrescentar a um) a partir das mensagens desta conversa:
 * a Mube deu-lhe a permissão no grupo e a conversa aceita mensagens. Decide a
 * plataforma (`pode_criar_tickets`, só com o pacote ≥ 0.9.0); sem o campo, não.
 */
export declare function podeCriarTicketsNaConversa(c: Pick<ConversaMube, "pode_criar_tickets" | "arquivada"> | null | undefined): boolean;
/** «Desligar do ticket»: nunca a mensagem que o criou (a plataforma confere quem ligou). */
export declare const podeDesligarDoTicket: (t: Pick<TicketDaMensagemMube, "origem">) => boolean;
/**
 * «Quem cria tickets» no cabeçalho: só num grupo (geral ou TaskForce) aberto, e
 * só a quem a plataforma manda a lista (`permissoes`: quem a pode dar a alguém).
 */
export declare function podeGerirPermissoes(c: Pick<ConversaMube, "tipo" | "arquivada" | "permissoes"> | null | undefined): boolean;
/** Quem do grupo tem a permissão, para a lista do cabeçalho (os outros participantes, nunca o próprio). */
export declare function pessoasDaPermissao(c: Pick<ConversaMube, "participantes" | "permissoes">, utilizadorId: string): {
    id: string;
    nome: string;
    fotoUrl: string | null;
    pode: boolean;
    dadaPor: string | null;
}[];
/** Pode entrar num ticket: não está apagada e ainda não tem ticket (uma mensagem só vai para um). */
export declare const podeEntrarNoTicket: (m: Pick<MensagemMube, "apagada"> & {
    ticket?: TicketDaMensagemMube | null;
}) => boolean;
/**
 * As mensagens escolhidas para o ticket, pela ordem da conversa (a primeira cria
 * o ticket e dá-lhe o título; as outras acrescentam-se). Fica de fora o que entretanto
 * deixou de poder entrar (apagada, ou já num ticket).
 */
export declare function mensagensDaSelecao<M extends Pick<MensagemMube, "id" | "apagada"> & {
    ticket?: TicketDaMensagemMube | null;
}>(mensagens: M[], ids: readonly string[]): M[];
/** Um aviso automático da Mube sobre um ticket (desenha-se ao centro, sem autor). */
export declare const eAvisoDoSistema: (m: Pick<MensagemMube, "sistema">) => boolean;
/**
 * «Está resolvido» / «Ainda não está» no aviso: só no aviso «pronto para validar»,
 * com o ticket AINDA à espera do aceite (o estado de agora vem em `ticket`), numa
 * conversa aberta, e a quem relatou ou tem a permissão dos tickets no grupo. A
 * plataforma volta a conferir.
 */
export declare function podeResponderAoAviso(m: Pick<MensagemMube, "sistema"> & {
    ticket?: Pick<TicketDaMensagemMube, "estado"> | null;
}, c: Pick<ConversaMube, "pode_criar_tickets" | "arquivada"> | null | undefined, utilizadorId: string): boolean;
/** O motivo de «Ainda não está» tem de dizer alguma coisa (a plataforma pede-o). */
export declare const motivoValido: (motivo: string) => boolean;
/** No máximo 3 fixadas por conversa (a quarta tira a mais antiga). */
export declare const MAXIMO_DE_FIXADAS = 3;
export declare const estaFixada: (m: Pick<MensagemMube, "destaques">) => boolean;
export declare const eDecisao: (m: Pick<MensagemMube, "destaques">) => boolean;
/** Fixar ou marcar como decisão: quem escreve na conversa, nunca um aviso nem uma apagada. */
export declare const podeDestacar: (m: Pick<MensagemMube, "sistema" | "apagada">, podeEscrever: boolean) => boolean;
/** As fixadas pela ordem em que se fixaram (a mais recente primeiro), no máximo 3. */
export declare function fixadasPorOrdem<M extends Pick<MensagemMube, "destaques">>(lista: M[]): M[];
/** Uma linha de texto (sem Markdown) para a faixa das fixadas, a pesquisa e as decisões. */
export declare function textoCorrido(m: Pick<MensagemMube, "corpo" | "apagada" | "anexos">, max?: number): string;
/** A pesquisa só vai à plataforma com 2 letras ou mais. */
export declare const pesquisaValida: (q: string) => boolean;
/** Mudar o nome, as pessoas ou arquivar: uma TaskForce aberta que a plataforma deixa gerir (`pode_gerir`). */
export declare const podeGerirOGrupo: (c: Pick<ConversaMube, "tipo" | "arquivada" | "pode_gerir"> | null | undefined) => boolean;
/** O nome do grupo: 2 a 80 caracteres. */
export declare const tituloDoGrupoValido: (t: string) => boolean;
/** As pessoas escolhidas sem repetições e sempre com quem cria (a plataforma também a junta). */
export declare function pessoasDoGrupo(escolhidas: readonly string[], utilizadorId: string): string[];
type TicketNoQuadro = Pick<TicketDaConversaMube, "numero" | "estado" | "atualizado_em">;
export declare const COLUNAS_DO_QUADRO: readonly [{
    readonly chave: "por_tratar";
    readonly rotulo: "Por tratar";
    readonly estados: readonly ["relato", "triagem"];
}, {
    readonly chave: "em_curso";
    readonly rotulo: "Em curso";
    readonly estados: readonly ["contencao", "correcao", "em_validacao"];
}, {
    readonly chave: "para_validar";
    readonly rotulo: "Para validar";
    readonly estados: readonly ["aguardando_aceite"];
}, {
    readonly chave: "fechados";
    readonly rotulo: "Fechados";
    readonly estados: readonly ["concluida", "descartada"];
}];
/**
 * Os tickets pelas quatro fases que interessam a quem pediu. Um estado que o
 * ERP ainda não conheça fica em «Em curso»: nunca desaparece do quadro.
 */
export declare function quadroDosTickets<T extends TicketNoQuadro>(tickets: T[]): {
    chave: "em_curso" | "por_tratar" | "para_validar" | "fechados";
    rotulo: "Por tratar" | "Em curso" | "Para validar" | "Fechados";
    tickets: T[];
}[];
/** «3 em aberto · 5 fechados», para a linha dos tickets na informação do grupo. */
export declare function resumoDosTickets(tickets: TicketNoQuadro[]): string;
/** O dia em Lisboa, «AAAA-MM-DD». */
export declare function diaEmLisboa(iso: string | Date): string;
/** «14:05», à hora de Lisboa. */
export declare const horaDe: (iso: string) => string;
/** Na lista, como no WhatsApp: hoje → «14:05»; ontem → «Ontem»; antes → «12/12/26». */
export declare function horaNaLista(iso: string | null | undefined, agora?: Date): string;
/** O separador do dia: «Hoje», «Ontem», «12 de dezembro» (com o ano, se for outro). */
export declare function rotuloDoDia(iso: string, agora?: Date): string;
export interface LinhaDoFio<M> {
    m: M;
    primeira: boolean;
    ultima: boolean;
}
/**
 * Por dia (em Lisboa) e, dentro de cada dia, em grupos de mensagens seguidas da
 * mesma pessoa: só a primeira mostra o nome e só a última a fotografia. Os
 * avisos e as apagadas ficam sozinhos. Não muda a ordem nem filtra nada.
 */
export declare function agruparFio<M extends Pick<MensagemMube, "id" | "criada_em" | "apagada" | "autor"> & {
    sistema?: unknown;
}>(mensagens: M[]): {
    dia: string;
    iso: string;
    linhas: LinhaDoFio<M>[];
}[];
/** Colar só imagens (um print) anexa-as; com texto (Word, Excel, Outlook), cola-se o texto. */
export declare function imagensDoColar(dados: Pick<DataTransfer, "types" | "files"> | null, agora?: Date): File[];
/**
 * v0.15.0: o ícone de um grupo, pelo nome (o geral fica com o logótipo da Mube).
 * Só nomes de ícones que o pacote traz; um nome que não se reconhece fica com as pessoas.
 */
declare const ICONES_DOS_GRUPOS: [RegExp, "Megafone" | "User check" | "Juridico" | "Financeiro" | "Objetivo" | "Robo" | "Home" | "Suporte" | "Globo"][];
export declare function iconeDoGrupo(c: Pick<ConversaMube, "tipo" | "titulo">): (typeof ICONES_DOS_GRUPOS)[number][1] | "Users" | null;
/** Uma pessoa que se pode mencionar no compositor. */
export interface PessoaMencionavelMube extends MencaoMube {
    foto_url: string | null;
}
/**
 * Quem se pode mencionar numa conversa: as pessoas do cliente e os membros da
 * Mube dela, sem quem escreve (`eu`: o id do software, ou o membro da Mube
 * quando a conta é dele). Sem repetidos.
 */
export declare function pessoasDaConversaParaMencionar(c: Pick<ConversaMube, "participantes" | "membros_mube" | "pessoa_mube"> | null | undefined, eu: {
    utilizadorId: string;
    pessoaDaMube?: string | null;
}): PessoaMencionavelMube[];
/**
 * A menção a ser escrita: o `@` antes do cursor, no início ou depois de um
 * espaço, e o que já se escreveu a seguir (até 40 caracteres, sem mudar de
 * linha). Null quando não há nenhuma.
 */
export declare function mencaoEmCurso(texto: string, cursor: number): {
    inicio: number;
    termo: string;
} | null;
/** As pessoas que casam com o que se escreveu depois do `@` (sem acentos): primeiro quem tem uma palavra a começar assim. */
export declare function pessoasParaMencionar<T extends {
    nome: string;
}>(pessoas: T[], termo: string, limite?: number): T[];
/** Troca o `@termo` em curso por `@Nome ` e diz onde fica o cursor. */
export declare function inserirMencao(texto: string, inicio: number, cursor: number, nome: string): {
    texto: string;
    cursor: number;
};
/** As menções escolhidas cujo `@Nome` ficou no texto (as apagadas não vão). Só `tipo` e `id`. */
export declare function mencoesNoTexto(texto: string, escolhidas: MencaoMube[]): {
    tipo: MencaoMube["tipo"];
    id: string;
}[];
export {};
