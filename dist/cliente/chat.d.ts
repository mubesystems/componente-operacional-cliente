import { type Tema } from "./componente.js";
/**
 * O ecrã das conversas com a Mube (v0.14.0; antes era desenhado por cada
 * software): a lista (o grupo geral, as TaskForces e os membros da Mube) e a
 * conversa ao lado; no telemóvel a conversa entra por cima. Tudo passa pelos
 * hooks do pacote → a parte servidor → a plataforma, que volta a conferir cada
 * permissão. O tempo real fica com o software (`recarregarConversasMube`).
 *
 *   <ConversasMube className="h-full" aoAbrirTicket={(n) => router.push(`/suporte?ticket=${n}`)} />
 */
export declare function ConversasMube({ base, tema, className, aoAbrirTicket, novoGrupoDaEquipa, aoAbrirConversa, conversaInicial, mensagemInicial, }: {
    base?: string;
    tema?: Tema;
    /** Para dar a altura (por omissão, a do contentor). */
    className?: string;
    /** Abrir um ticket (o selo, o menu da mensagem, o quadro). Só aparece a quem vê os tickets da equipa. */
    aoAbrirTicket?: (numero: number) => void;
    /** «Novo grupo» › «Grupo só da equipa»: um grupo do chat do próprio software, sem a Mube. */
    novoGrupoDaEquipa?: () => void;
    /** Uma conversa abriu (id) ou fechou (null): no telemóvel, o software pode esconder a sua navegação. */
    aoAbrirConversa?: (id: string | null) => void;
    /** v0.18.0: abrir já esta conversa (ex.: a partir de um aviso). Muda o valor para abrir outra. */
    conversaInicial?: string | null;
    /** v0.18.0: com `conversaInicial`, levar a esta mensagem. */
    mensagemInicial?: string | null;
}): import("react/jsx-runtime").JSX.Element;
