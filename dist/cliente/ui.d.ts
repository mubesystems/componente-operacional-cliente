import { type ReactNode } from "react";
import { ICONES } from "../gerado/icones.js";
import type { Estado } from "../tipos.js";
export type NomeDoIcone = keyof typeof ICONES;
export declare function Icone({ nome, tamanho, className, rotulo }: {
    nome: NomeDoIcone;
    tamanho?: number;
    className?: string;
    rotulo?: string;
}): import("react/jsx-runtime").JSX.Element;
declare const ESTILO: {
    readonly primario: "mube:bg-primary mube:text-primary-foreground mube:hover:bg-primary-hover mube:disabled:bg-muted mube:disabled:text-muted-foreground";
    readonly secundario: "mube:border mube:border-input mube:bg-card mube:text-foreground mube:hover:bg-muted mube:disabled:text-muted-foreground";
    readonly fantasma: "mube:text-foreground mube:hover:bg-muted mube:disabled:text-muted-foreground";
    readonly destrutivo: "mube:bg-destructive mube:text-destructive-foreground mube:hover:bg-destructive-hover";
};
declare const TAMANHO: {
    readonly sm: "mube:h-8 mube:px-3 mube:text-label-sm";
    readonly md: "mube:h-10 mube:px-4 mube:text-label";
    readonly lg: "mube:h-12 mube:px-5 mube:text-label";
};
export declare function Botao({ estilo, tamanho, icone, aCarregar, className, children, ...resto }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    estilo?: keyof typeof ESTILO;
    tamanho?: keyof typeof TAMANHO;
    icone?: NomeDoIcone;
    aCarregar?: boolean;
}): import("react/jsx-runtime").JSX.Element;
export declare function BotaoIcone({ icone, rotulo, onClick, className }: {
    icone: NomeDoIcone;
    rotulo: string;
    onClick?: () => void;
    className?: string;
}): import("react/jsx-runtime").JSX.Element;
export declare function Rodinha(): import("react/jsx-runtime").JSX.Element;
export declare const ESTADOS_EM_ORDEM: Estado[];
export declare const rotuloDoEstado: (e: Estado) => string;
export declare function SeloDeEstado({ estado }: {
    estado: Estado;
}): import("react/jsx-runtime").JSX.Element;
export declare function SeloDePrioridade({ valor, rotulo }: {
    valor: string;
    rotulo: string;
}): import("react/jsx-runtime").JSX.Element;
/**
 * O sombreado de uma folha ou janela, com as margens do ecrã do telemóvel (a
 * ilha, a barra de início, o teclado). No telemóvel o conteúdo encosta ao fundo;
 * no computador fica ao centro ou à direita. O último bloco lá dentro desconta
 * a barra de início com `var(--mube-fundo)`.
 */
export declare function Fundo({ lado, className, aoFechar, children }: {
    lado?: "centro" | "direita";
    className?: string;
    aoFechar: () => void;
    children: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
/** A folha de um detalhe (ticket, sugestão, credencial): de baixo no telemóvel, à direita no computador. */
export declare const FOLHA = "mube:flex mube:h-full mube:w-full mube:flex-col mube:overflow-hidden mube:rounded-t-[20px] mube:bg-card mube:shadow-soft-6 mube:animar-folha mube:md:w-[480px] mube:md:rounded-[20px]";
type PropsDaJanela = Parameters<typeof CaixaDaJanela>[0];
/** Por portal no fim da página: nenhum header ou contexto de empilhamento do software a tapa. */
export declare function Janela(props: PropsDaJanela): import("react/jsx-runtime").JSX.Element;
declare function CaixaDaJanela({ titulo, descricao, aoFechar, rodape, largura, children, }: {
    titulo: string;
    descricao?: ReactNode;
    aoFechar: () => void;
    rodape?: ReactNode;
    largura?: string;
    children?: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
export declare function Vazio({ icone, titulo, texto, acao }: {
    icone: NomeDoIcone;
    titulo: string;
    texto?: string;
    acao?: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
export declare function ErroAoCarregar({ texto, aoTentar }: {
    texto: string;
    aoTentar: () => void;
}): import("react/jsx-runtime").JSX.Element;
export declare function Esqueleto({ className }: {
    className?: string;
}): import("react/jsx-runtime").JSX.Element;
/** "26 set" (as partes, para não depender de como o navegador junta dia e mês). */
export declare function dia(iso: string): string;
export declare const diaEHora: (iso: string) => string;
export declare function haQuanto(iso: string): string;
export declare function tamanho(bytes: number): string;
/**
 * Para o que tem de ficar por cima de tudo e alinhado com o ecrã (o tour, o
 * convite): vai para o <body> por portal, fora de qualquer contentor com
 * transform do software do cliente, e leva as classes do `.mube-c` de onde
 * saiu (o tema claro ou escuro).
 */
export declare function Camada({ children }: {
    children: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
/**
 * Um painel preso a um botão (o menu de uma mensagem, «Quem cria tickets», a
 * pesquisa): por portal dentro do `.mube-c` de onde saiu, por baixo do botão ou,
 * sem espaço, por cima; sempre dentro do ecrã. Fecha com Esc e ao tocar fora.
 */
export declare function Flutuante({ gatilho, children, alinhar, className, papel, aoMudar, }: {
    gatilho: (p: {
        alternar: (e: React.MouseEvent<HTMLElement>) => void;
        aberto: boolean;
    }) => ReactNode;
    children: ReactNode | ((fechar: () => void) => ReactNode);
    alinhar?: "inicio" | "fim";
    className?: string;
    papel?: "dialog" | "menu";
    aoMudar?: (aberto: boolean) => void;
}): import("react/jsx-runtime").JSX.Element;
export type ItemDoMenu = {
    icone: NomeDoIcone;
    rotulo: string;
    aoEscolher: () => void;
    perigo?: boolean;
} | "separador" | null | false | undefined;
/** O botão «⋯» (ou outro) com a lista de ações. Os itens vazios não aparecem; os separadores só entre itens. */
export declare function Menu({ itens, rotulo, icone, alinhar, className, aoMudar, }: {
    itens: ItemDoMenu[];
    rotulo: string;
    icone?: NomeDoIcone;
    alinhar?: "inicio" | "fim";
    className?: string;
    aoMudar?: (aberto: boolean) => void;
}): import("react/jsx-runtime").JSX.Element | null;
export declare const iniciais: (nome: string | null | undefined) => string;
/** A fotografia de uma pessoa ou as iniciais. */
export declare function Avatar({ nome, foto, tamanho, className }: {
    nome: string | null | undefined;
    foto?: string | null;
    tamanho?: number;
    className?: string;
}): import("react/jsx-runtime").JSX.Element;
/** Uma caixa de escolha. */
export declare function Caixa({ marcada, aoMudar, desligada, rotulo }: {
    marcada: boolean;
    aoMudar: (v: boolean) => void;
    desligada?: boolean;
    rotulo?: string;
}): import("react/jsx-runtime").JSX.Element;
export {};
