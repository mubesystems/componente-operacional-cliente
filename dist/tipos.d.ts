/**
 * O que a plataforma devolve (docs/v1/api-do-componente.md), tal como o
 * componente o usa. Partilhado entre a parte servidor e a interface.
 */
import type { ModeloDeCredencial } from "./credenciais.js";
export type Estado = "relato" | "triagem" | "contencao" | "correcao" | "em_validacao" | "aguardando_aceite" | "concluida" | "descartada";
export type Impacto = "impede" | "contorno" | "incomoda" | "cosmetico";
/** O que a pessoa envia no formulário: um erro vira ticket; uma sugestão tem secção própria (v0.8.0). */
export type TipoDoPedido = "erro" | "sugestao";
/** O estado de uma sugestão no software do cliente (v0.8.0). */
export type EstadoDaSugestao = "recebida" | "vamos_fazer" | "feita" | "nao_avancou";
export interface SugestaoResumo {
    numero: number;
    /** `S-EXC-5`. */
    codigo: string;
    titulo: string;
    estado: EstadoDaSugestao;
    estado_rotulo: string;
    /** A resposta da Mube, quando há. */
    resposta: string | null;
    sugerido_por: {
        id: string;
        nome: string | null;
        foto_url: string | null;
    } | null;
    recebida_em: string;
}
export interface SugestaoDetalhe extends SugestaoResumo {
    texto: string | null;
    anexos: {
        id: string;
        nome: string;
        tipo_mime: string;
        tamanho_bytes: number;
        url: string;
    }[];
    historico: {
        rotulo: string;
        em: string;
    }[];
}
export interface Ficheiro {
    id: string;
    nome: string;
    tipo_mime: string;
    tamanho_bytes: number;
    /** URL de leitura assinada, por uma hora. */
    url?: string;
}
export interface TicketResumo {
    id: string;
    numero: number;
    codigo: string;
    titulo: string;
    estado: Estado;
    estado_rotulo: string;
    prioridade: {
        valor: string;
        rotulo: string;
    } | null;
    prazo: string | null;
    reaberturas: number;
    criado_em: string;
    atualizado_em: string;
    descarte?: {
        rotulo: string;
        motivo: string | null;
    };
    aceite?: {
        tipo: "explicito" | "tacito";
        em: string;
    };
    /** Quem relatou (o primeiro relato), com o id do seu software. */
    relatado_por?: {
        id: string;
        nome: string | null;
        foto_url: string | null;
    } | null;
    /** O que o cliente vê: comentários externos e anexos (do relato e desses comentários). */
    contagens?: {
        comentarios: number;
        anexos: number;
    };
}
export interface Comentario {
    id: string;
    resposta_a: string | null;
    autor: {
        tipo: "cliente";
        id: string;
        nome: string | null;
        foto_url: string | null;
    } | {
        tipo: "mube";
        nome: string;
        foto_url: string | null;
    };
    corpo: string | null;
    apagado: boolean;
    editado: boolean;
    criado_em: string;
    anexos: Ficheiro[];
    /** Pessoas da sua equipa mencionadas pela equipa da Mube (os ids do seu software). */
    mencoes?: {
        id: string;
        nome: string | null;
    }[];
}
export interface TicketDetalhe extends TicketResumo {
    relatos: {
        id: string;
        texto: string | null;
        /** Nulo numa sugestão enviada sem impacto (v0.7.0). */
        impacto: Impacto | null;
        recebido_em: string;
        utilizador: {
            id: string;
            nome: string | null;
        } | null;
        anexos: Ficheiro[];
    }[];
    comentarios: Comentario[];
    linha_do_tempo: {
        estado: Estado;
        em: string;
    }[];
    aceite_tacito?: {
        envios_com_sucesso: number;
        retido: boolean;
    };
    /** S74.12: o Open Graph dos links dos comentários, por URL (desde a plataforma de 12/10/2026). */
    links?: Record<string, PreviaDoLink>;
}
/** A pré-visualização de um link de fora, já lida pela plataforma (S74). */
export interface PreviaDoLink {
    dominio: string;
    titulo: string | null;
    descricao: string | null;
    imagem: string | null;
    icone: string | null;
    site: string | null;
    video: boolean;
}
/** O ticket como fica na cópia do cliente: o detalhe quando já foi lido, senão o resumo. */
export type TicketNaCopia = TicketResumo & Partial<Pick<TicketDetalhe, "relatos" | "comentarios" | "linha_do_tempo" | "aceite_tacito" | "links">>;
export interface PastaDaDrive {
    id: string;
    pasta_id: string | null;
    nome: string;
    do_cliente: boolean;
    criada_por?: {
        id: string;
        nome: string | null;
    } | null;
    criada_em: string;
}
export interface ItemDaDrive {
    id: string;
    pasta_id: string | null;
    nome: string;
    tipo_mime: string;
    tamanho_bytes: number;
    do_cliente: boolean;
    enviado_por?: {
        id: string;
        nome: string | null;
    } | null;
    criado_em: string;
}
export interface Drive {
    pastas: PastaDaDrive[];
    itens: ItemDaDrive[];
}
export type TipoDeNotificacao = "estado" | "comentario" | "mencao" | "aceite_pendente" | "concluido" | "recebido" | "aviso" | "credencial";
export interface Notificacao {
    id: string;
    tipo: TipoDeNotificacao;
    ticket_numero: number | null;
    titulo: string;
    corpo: string | null;
    criado_em: string;
    /** Quem foi mencionado (ids do software do cliente): para essas pessoas, o aviso é uma menção. */
    mencionados?: string[] | null;
}
export interface NotificacaoLida extends Notificacao {
    lida: boolean;
}
/** Quem está a usar o software do cliente, como a parte servidor o identifica. */
export interface Utilizador {
    id: string;
    nome?: string | null;
    email?: string | null;
    fotoUrl?: string | null;
    /**
     * S14, S18: liberado para o suporte. Sem este campo, vale a escolha feita no
     * separador "Acessos" (guardada na cópia).
     */
    liberado?: boolean;
    /** Vê a Drive. Sem este campo, vale a escolha feita em "Acessos" (por omissão, sim). */
    drive?: boolean;
    /** Vê e envia as credenciais (S63). Sem este campo, vale a escolha feita em "Acessos" (por omissão, não). */
    credenciais?: boolean;
    /** Vê as sugestões (v0.8.0). Sem este campo, vale a escolha feita em "Acessos" (por omissão, não). */
    sugestoes?: boolean;
    /**
     * v0.20.0: vê o separador "Notificações" (e o número dos avisos por ler). Sem
     * este campo, sim (como até à 0.19). `false`: o separador não aparece e
     * `GET notificacoes` devolve a lista vazia — para o software que já avisa a
     * pessoa dos seus tickets por outro lado (ex.: o `aoMudarTicket`).
     */
    notificacoes?: boolean;
    /**
     * v0.12.0, com `proprios`: vê os tickets e as sugestões de toda a equipa, e não
     * só os seus. Sem este campo, vale a escolha feita em "Acessos" («Ver todos»); o gestor vê sempre.
     */
    todos?: boolean;
    /** Gere os acessos ao suporte (vê o separador "Acessos"). */
    gestor?: boolean;
    /**
     * v0.11.0: cria e gere os grupos com a Mube. Sem este campo, vale o `gestor`.
     * Marcar quem está no grupo geral continua só do `gestor`.
     */
    grupos?: boolean;
    /** v0.11.0: vê as entregas do projeto (`GET entregas`). Sem este campo, vale o `gestor`. */
    entregas?: boolean;
    /** v0.11.0: vê todas as reuniões da equipa com a Mube (`GET reunioes`). Sem este campo, vale o `gestor`. */
    reunioes?: boolean;
}
/** Alguém da equipa do software do cliente, para o gestor escolher quem tem acesso. */
export type PessoaDaEquipa = Omit<Utilizador, "liberado" | "drive" | "credenciais" | "notificacoes" | "sugestoes" | "gestor" | "grupos" | "entregas" | "reunioes">;
/** Quem tem acesso ao suporte e se vê a Drive e as credenciais (só valem com o suporte). */
export interface Liberado {
    id: string;
    drive: boolean;
    credenciais: boolean;
}
export interface Sessao {
    utilizador: {
        id: string;
        nome: string | null;
    } | null;
    liberado: boolean;
    /** Vê a Drive: sem isto, o separador não aparece. */
    drive: boolean;
    /** Vê e envia as credenciais (S63): sem isto, o separador não aparece. */
    credenciais: boolean;
    /** v0.20.0: vê o separador "Notificações". Sem o campo (servidor antigo), sim. */
    notificacoes?: boolean;
    gestor: boolean;
    /** O tour guiado (S65): feito, dispensado ou ainda não (o banner aparece). Fica no banco do próprio software. */
    tour?: EstadoDoTour | null;
    /** As conversas com a Mube estão ligadas neste software (`conversas: true` em `criarRotasMube`). */
    conversas?: boolean;
    /**
     * Pode reportar um erro ou uma sugestão (v0.7.0): quem está liberado e, com
     * `relatosAbertos: true` em `criarRotasMube`, qualquer pessoa com sessão.
     * Sem o campo (servidor antigo), vale `liberado`.
     */
    relatar?: boolean;
    /** Vê a secção das sugestões (v0.8.0): uma permissão à parte do suporte, escolhida em Acessos. */
    sugestoes?: boolean;
    /** v0.12.0: vê o separador dos tickets (com `proprios`, toda a gente com sessão vê os seus). Sem o campo, vale `liberado`. */
    tickets?: boolean;
    /** v0.12.0: vê os tickets e as sugestões de toda a equipa; sem isto, só os seus. */
    todos?: boolean;
    /**
     * v0.15.0: a conta é de um membro da Mube (o id dele). Nas conversas fala como ele:
     * as mensagens com esse autor da Mube são as «minhas». Null numa pessoa do cliente.
     */
    pessoaDaMube?: string | null;
}
export type EstadoDoTour = "concluido" | "dispensado";
export interface Acessos {
    /** v0.12.0: cada pessoa vê os seus pedidos; as colunas são «Ver todos», Drive e Credenciais. */
    proprios?: boolean;
    equipa: (PessoaDaEquipa & {
        liberado: boolean;
        drive: boolean;
        credenciais: boolean;
        sugestoes?: boolean;
        todos?: boolean;
    })[];
}
/** Um pedido da equipa da Mube por responder (S63). */
export interface PedidoDeCredencial {
    id: string;
    modelo: ModeloDeCredencial;
    titulo: string;
    descricao: string | null;
    pedido_por: {
        nome: string;
    };
    criado_em: string;
}
/** Uma credencial enviada daqui: só o nome, nunca o valor. */
export interface CredencialEnviada {
    id: string;
    modelo: ModeloDeCredencial;
    nome: string;
    url: string | null;
    enviada_por: {
        id: string;
        nome: string | null;
    };
    enviada_em: string;
    atualizada_em: string;
    pedido_id: string | null;
}
export interface Credenciais {
    pedidos: PedidoDeCredencial[];
    enviadas: CredencialEnviada[];
}
export interface ErroDaApi {
    erro: {
        codigo: string;
        mensagem: string;
    };
}
export type TipoDeConversa = "geral" | "taskforce" | "individual";
/** Uma pessoa numa conversa: do software do cliente (`id` = o id dele) ou da Mube. */
export interface PessoaNaConversa {
    id: string;
    nome: string;
    foto_url: string | null;
}
/** Uma conversa como a plataforma a envia (os ids das pessoas do cliente são os do seu software). */
export interface ConversaMube {
    id: string;
    tipo: TipoDeConversa;
    /** Só na TaskForce. O geral e a individual não têm título: cada software dá-lhes o seu. */
    titulo: string | null;
    arquivada: boolean;
    criada_em: string;
    ultima_mensagem_em: string | null;
    /** As pessoas do cliente que participam (D7: cada pessoa só vê as conversas em que está aqui). */
    participantes: PessoaNaConversa[];
    /** Os membros da Mube da conversa (no geral, os do projeto). */
    membros_mube: PessoaNaConversa[];
    /** Só na individual: o membro da Mube com quem se fala. */
    pessoa_mube: PessoaNaConversa | null;
    /** Para quem pede: mensagens por ler. */
    por_ler?: number;
    ultima?: {
        autor: string;
        excerto: string;
        apagada: boolean;
    } | null;
    /**
     * v0.9.0 (tickets das conversas): quem pede pode criar tickets a partir das
     * mensagens desta conversa (a Mube deu-lhe a permissão no grupo). Só vem da
     * plataforma, nunca da cópia (é de quem pede).
     */
    pode_criar_tickets?: boolean;
    /** v0.9.0: quem do grupo tem a permissão (ids do software). Só a quem a pode dar aos outros. */
    permissoes?: {
        id: string;
        dada_por: string | null;
        dada_em: string;
    }[];
    /** v0.10.0: uma TaskForce criada pela gestão do software do cliente. */
    criada_pelo_cliente?: boolean;
    /** v0.10.0: quem pede (da gestão) pode mudar o nome, as pessoas ou arquivar. Só vem da plataforma. */
    pode_gerir?: boolean;
}
/** v0.10.0: a equipa do projeto e os membros da Mube, para a gestão criar e gerir grupos. */
export interface GestaoDosGruposMube {
    equipa: (PessoaNaConversa & {
        email: string | null;
        decisor: boolean;
    })[];
    membros_mube: PessoaNaConversa[];
}
/** v0.10.0: a sugestão da IA para o ticket a partir das mensagens escolhidas. */
export interface SugestaoDoTicketMube {
    titulo: string;
    impacto: ImpactoMube;
    resumo: string;
    /** Tickets em aberto que parecem o mesmo problema (até 3): «Acrescentar ao INF-22». */
    semelhantes: {
        numero: number;
        codigo: string;
        titulo: string;
        estado_rotulo: string;
    }[];
}
/** v0.10.0: uma mensagem encontrada (pesquisa) ou marcada como decisão, com a conversa dela. */
export interface MensagemNaConversaMube {
    conversa: ConversaMube;
    mensagem: MensagemMube;
    /** Só nas decisões: quando foi marcada. */
    marcada_em?: string;
}
/** v0.9.0: o ticket a que uma mensagem está ligada, com o estado atual. */
export interface TicketDaMensagemMube {
    numero: number;
    /** Ex.: «INF-26». */
    codigo: string;
    titulo: string;
    /** relato · triagem · contencao · correcao · em_validacao · aguardando_aceite · concluida · descartada */
    estado: Estado | string;
    /** O rótulo a mostrar: «Correção», «Concluída»… e «Encerrado» no descarte. */
    estado_rotulo: string;
    /** Esta mensagem criou o ticket (não se desliga). */
    origem: boolean;
}
/** v0.9.0: um ticket ligado a mensagens de uma conversa. Os campos opcionais chegam desde a v0.11.0. */
export interface TicketDaConversaMube {
    numero: number;
    codigo: string;
    titulo: string;
    estado: Estado | string;
    estado_rotulo: string;
    prioridade?: {
        valor: string;
        rotulo: string;
    } | null;
    prazo?: string | null;
    criado_em?: string;
    atualizado_em?: string;
}
/** O impacto de um problema, ao criar o ticket. */
export type ImpactoMube = "impede" | "contorno" | "incomoda" | "cosmetico";
/**
 * v0.16.0: uma pessoa mencionada (@) numa mensagem. `id`: o id do membro, na
 * Mube; o id do seu software, numa pessoa do cliente.
 */
export interface MencaoMube {
    tipo: "mube" | "cliente";
    id: string;
    nome: string;
}
export interface MensagemMube {
    id: string;
    conversa_id: string;
    autor: {
        tipo: "mube" | "cliente";
        id: string;
        nome: string;
        foto_url: string | null;
    };
    /** Markdown; null quando apagada. */
    corpo: string | null;
    apagada: boolean;
    editada: boolean;
    resposta_a: string | null;
    criada_em: string;
    anexos: Ficheiro[];
    reacoes: {
        emoji: string;
        total: number;
    }[];
    /** v0.16.0: quem foi mencionado. Sem o campo (plataforma anterior), ninguém. */
    mencoes?: MencaoMube[];
    /** v0.9.0: o ticket criado a partir desta mensagem (ou a que foi acrescentada); null sem ticket. */
    ticket?: TicketDaMensagemMube | null;
    /**
     * v0.10.0: um aviso automático (ticket pronto para validar, concluído, encerrado).
     * Desenha-se sem autor; `ticket` traz o estado de agora. `relatado_por` é o id
     * (do software) de quem relatou — quem pode responder «Está resolvido» / «Ainda não está»,
     * junto com quem tem `pode_criar_tickets`.
     */
    sistema?: {
        tipo: "ticket";
        estado: string;
        relatado_por: string | null;
    } | null;
    /** v0.10.0: fixada (até 3 por conversa) e decisão, com quem marcou. */
    destaques?: {
        fixada: {
            por: string;
            em: string;
        } | null;
        decisao: {
            por: string;
            em: string;
        } | null;
    };
}
/** Um membro da Mube do projeto, para o fim da lista da equipa no chat do software. */
export type MembroDaMube = PessoaNaConversa;
/** O evento de webhook `mensagem` (D6). */
export interface EventoDeMensagem {
    /** `ticket` (v0.9.0): a mensagem foi ligada/desligada ou o estado do ticket mudou. */
    acao: "nova" | "editada" | "apagada" | "ticket" | "destaque";
    conversa: ConversaMube;
    mensagem: MensagemMube;
}
/** O evento de webhook `conversa` (D6). */
export interface EventoDeConversa {
    acao: "criada" | "participantes" | "titulo" | "arquivada";
    conversa: ConversaMube;
}
export type EstadoDaEntregaMube = "por_comecar" | "em_curso" | "entregue";
/** Uma entrega acordada com a Mube. A Mube escolhe o que mostra em cada uma: o que não mostra vem a null. A data vem sempre. */
export interface EntregaMube {
    id: string;
    titulo: string | null;
    descricao: string | null;
    /** AAAA-MM-DD. */
    data_inicio: string | null;
    /** AAAA-MM-DD: a data acordada (uma entrega sem data não é publicada). */
    data_prevista: string;
    entregue_em: string | null;
    estado: EstadoDaEntregaMube;
    estado_rotulo: string;
    progresso: {
        feitos: number;
        total: number;
    } | null;
    /** Os tickets (abrem-se no suporte) e as tarefas da Mube (só se leem), sem os encerrados. */
    itens: {
        tipo: "ticket" | "tarefa";
        numero: number;
        codigo: string;
        titulo: string;
        estado: string;
        estado_rotulo: string;
    }[] | null;
}
/** Uma reunião com a Mube em que esteve alguém da equipa. */
export interface ReuniaoMube {
    id: string;
    titulo: string;
    inicio: string;
    fim: string | null;
    local: string | null;
    meet_link: string | null;
    /** Quem pede foi convidado (falso: vê-a por ser da gestão). */
    convidado: boolean;
    /** A resposta ao convite: accepted · declined · tentative · pending. */
    resposta: string | null;
    /** `id`: o id do seu software, só no lado `cliente`. */
    pessoas: {
        id: string | null;
        nome: string;
        lado: "mube" | "cliente" | "outro";
    }[];
    /** O resumo, depois de a Mube o enviar. */
    resumo: {
        texto: string;
        etapas: {
            texto: string;
            quem: string | null;
            ate: string | null;
        }[];
    } | null;
}
