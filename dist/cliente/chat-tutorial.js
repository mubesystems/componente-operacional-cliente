"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SeloDoTicket } from "./chat-extras.js";
import { TEXTOS as L } from "./chat-textos.js";
import { COLUNAS_DO_QUADRO } from "./conversas-regras.js";
import { Botao, BotaoIcone, Camada, Icone } from "./ui.js";
/**
 * «Como funciona» das conversas (v0.17.0): cinco ecrãs curtos, no formato do
 * «Como funciona» do assistente da Quintino — um traço de progresso por ecrã,
 * uma frase grande e uma amostra do que a pessoa vai ver. Ensina a reportar um
 * problema, a fazer de uma mensagem um ticket, a acompanhar e a fechar.
 *
 * As amostras são de faz de conta e não leem nem gravam nada. O que dizem tem de
 * bater com o ecrã (`chat.tsx`, `chat-reportar.tsx`, `chat-extras.tsx`,
 * `chat-info.tsx`): ao mudar um deles, rever aqui.
 */
// ─── «Já viu», por navegador ─────────────────────────────────────────────────
const CHAVE = "mube:como-funciona";
const EVENTO = "mube:como-funciona";
function lerVisto() {
    try {
        return window.localStorage.getItem(CHAVE) ?? "";
    }
    catch {
        return "";
    }
}
function subscrever(avisar) {
    window.addEventListener("storage", avisar);
    window.addEventListener(EVENTO, avisar);
    return () => {
        window.removeEventListener("storage", avisar);
        window.removeEventListener(EVENTO, avisar);
    };
}
/** O botão do cabeçalho das conversas: com «Novo» até ser aberto uma vez. */
export function BotaoComoFunciona() {
    const [aberto, setAberto] = useState(false);
    const visto = useSyncExternalStore(subscrever, lerVisto, () => "servidor") !== "";
    const fechar = useCallback(() => setAberto(false), []);
    return (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", onClick: () => {
                    setAberto(true);
                    try {
                        window.localStorage.setItem(CHAVE, "1");
                    }
                    catch {
                        // Sem armazenamento: o «Novo» volta na próxima visita.
                    }
                    window.dispatchEvent(new Event(EVENTO));
                }, className: "mube:flex mube:w-full mube:items-center mube:gap-2.5 mube:rounded-xl mube:bg-muted/60 mube:px-3 mube:py-2 mube:text-left mube:transition-colors mube:duration-150 mube:hover:bg-muted mube:focus-visible:shadow-focus", children: [_jsx(Icone, { nome: "Ticket", className: "mube:text-foreground" }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:truncate mube:text-label-sm mube:text-foreground", children: L.how_button }), !visto && _jsx("span", { className: "mube:rounded-full mube:bg-primary mube:px-2 mube:text-label-sm mube:text-primary-foreground", children: L.how_new }), _jsx(Icone, { nome: "Chevron right", tamanho: 14, className: "mube:text-muted-foreground" })] }), aberto && _jsx(ComoFunciona, { aoFechar: fechar })] }));
}
// ─── A janela ────────────────────────────────────────────────────────────────
export function ComoFunciona({ aoFechar }) {
    return (_jsx(Camada, { children: _jsx(Caixa, { aoFechar: aoFechar }) }));
}
function Caixa({ aoFechar }) {
    const [i, setI] = useState(0);
    const caixa = useRef(null);
    const ecras = ECRAS;
    const ultimo = ecras.length - 1;
    const ir = useCallback((n) => setI(Math.max(0, Math.min(ultimo, n))), [ultimo]);
    useEffect(() => {
        const antes = document.activeElement;
        caixa.current?.focus();
        return () => antes?.focus?.();
    }, []);
    useEffect(() => {
        const tecla = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                aoFechar();
            }
            else if (e.key === "ArrowRight")
                setI((n) => Math.min(ultimo, n + 1));
            else if (e.key === "ArrowLeft")
                setI((n) => Math.max(0, n - 1));
            else if (e.key === "Tab" && caixa.current) {
                // O foco não sai da janela.
                const focaveis = caixa.current.querySelectorAll("button:not([disabled])");
                const [p, u] = [focaveis[0], focaveis[focaveis.length - 1]];
                const ativo = document.activeElement;
                if (e.shiftKey && (ativo === p || ativo === caixa.current)) {
                    e.preventDefault();
                    u?.focus();
                }
                else if (!e.shiftKey && ativo === u) {
                    e.preventDefault();
                    p?.focus();
                }
            }
        };
        document.addEventListener("keydown", tecla, true);
        return () => document.removeEventListener("keydown", tecla, true);
    }, [aoFechar, ultimo]);
    const ecra = ecras[i];
    return (_jsx("div", { className: "mube:fixed mube:inset-0 mube:z-[2147483002] mube:flex mube:items-end mube:justify-center mube:bg-black/40 mube:animar-aparecer mube:md:items-center", onMouseDown: (e) => e.target === e.currentTarget && aoFechar(), children: _jsxs("div", { ref: caixa, role: "dialog", "aria-modal": "true", "aria-label": L.how_title, tabIndex: -1, className: "mube:relative mube:flex mube:h-[min(43rem,94dvh)] mube:w-full mube:flex-col mube:overflow-hidden mube:rounded-t-[28px] mube:bg-card mube:shadow-soft-6 mube:outline-none mube:animar-entrar mube:md:w-[26rem] mube:md:rounded-[28px]", children: [_jsx("div", { "aria-hidden": true, className: "mube:absolute mube:inset-0 mube:bg-wash-navy mube:opacity-60" }), _jsxs("div", { className: "mube:relative mube:flex mube:shrink-0 mube:items-center mube:gap-1 mube:pt-3 mube:pr-3 mube:pl-6", children: [ecras.map((e, n) => (_jsx("button", { type: "button", onClick: () => ir(n), "aria-label": e.nome, "aria-current": n === i ? "step" : undefined, className: "mube:flex mube:h-6 mube:flex-1 mube:items-center mube:focus-visible:shadow-focus", children: _jsx("span", { className: `mube:block mube:h-1 mube:w-full mube:rounded-full mube:transition-colors mube:duration-200 ${n <= i ? "mube:bg-foreground" : "mube:bg-foreground/15"}` }) }, e.nome))), _jsx(BotaoIcone, { icone: "X", rotulo: L.how_close, onClick: aoFechar, className: "mube:ml-2" })] }), _jsx("div", { "aria-live": "polite", className: "mube:relative mube:flex mube:min-h-0 mube:flex-1 mube:flex-col mube:overflow-x-hidden mube:overflow-y-auto mube:px-6 mube:pt-5 mube:pb-5 mube:animar-entrar", children: i === 0 ? _jsx(Inicio, { ir: ir }) : _jsx(Ecra, { ...ecra }) }, i), _jsxs("div", { className: "mube:relative mube:flex mube:shrink-0 mube:items-center mube:justify-between mube:gap-3 mube:border-t mube:border-border mube:px-5 mube:pt-3.5 mube:pb-[calc(env(safe-area-inset-bottom)+0.875rem)]", children: [_jsx(Botao, { estilo: "fantasma", disabled: i === 0, onClick: () => ir(i - 1), className: i === 0 ? "mube:invisible" : "", children: L.how_back }), _jsx(Botao, { onClick: () => (i === ultimo ? aoFechar() : ir(i + 1)), children: i === ultimo ? L.how_done : i === 0 ? L.how_start : L.how_next })] })] }) }));
}
function Inicio({ ir }) {
    return (_jsxs("div", { className: "mube:flex mube:flex-1 mube:flex-col mube:justify-center mube:gap-6", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:items-center mube:gap-4 mube:text-center", children: [_jsxs("span", { className: "mube:relative mube:flex mube:size-16 mube:items-center mube:justify-center mube:overflow-hidden mube:rounded-[20px] mube:border mube:border-white/28 mube:bg-tile-primary mube:text-white mube:shadow-tile-rim-sm", children: [_jsx("span", { "aria-hidden": true, className: "mube:absolute mube:inset-0 mube:bg-tile-gloss" }), _jsx(Icone, { nome: "Ticket", tamanho: 30, className: "mube:relative" })] }), _jsxs("div", { className: "mube:flex mube:flex-col mube:gap-2", children: [_jsx("h2", { className: TITULO, children: L.how_intro_title }), _jsx("p", { className: "mube:text-body mube:text-muted-foreground", children: L.how_intro_text })] })] }), _jsx("ul", { className: "mube:flex mube:flex-col mube:gap-2", children: ECRAS.slice(1).map((e, n) => (_jsx("li", { children: _jsxs("button", { type: "button", onClick: () => ir(n + 1), className: "mube:flex mube:w-full mube:items-center mube:gap-3 mube:rounded-2xl mube:border mube:border-border mube:bg-card mube:px-3.5 mube:py-3 mube:text-left mube:transition-colors mube:duration-150 mube:hover:bg-muted mube:focus-visible:shadow-focus", children: [_jsx("span", { className: "mube:flex mube:size-8 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-xl mube:bg-muted mube:text-foreground", children: _jsx(Icone, { nome: e.icone }) }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:text-label mube:text-foreground", children: e.nome }), _jsx(Icone, { nome: "Chevron right", tamanho: 14, className: "mube:text-muted-foreground" })] }) }, e.nome))) })] }));
}
const TITULO = "mube:text-[1.6rem] mube:leading-tight mube:font-semibold mube:tracking-tight mube:text-balance mube:text-foreground";
function Ecra({ nome, icone, titulo, texto, amostra, notas }) {
    return (_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-5", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-2", children: [_jsxs("p", { className: "mube:flex mube:items-center mube:gap-1.5 mube:text-label-sm mube:text-muted-foreground", children: [_jsx(Icone, { nome: icone, tamanho: 14 }), nome] }), _jsx("h2", { className: TITULO, children: titulo }), _jsx("p", { className: "mube:text-body mube:text-muted-foreground", children: texto })] }), _jsx("div", { "aria-hidden": true, className: "mube:pointer-events-none mube:rounded-3xl mube:border mube:border-border mube:bg-background mube:p-3.5 mube:select-none", children: amostra }), _jsx("ul", { className: "mube:flex mube:flex-col mube:gap-2.5", children: notas.map((n) => (_jsxs("li", { className: "mube:flex mube:gap-2.5 mube:text-body-sm mube:text-foreground", children: [_jsx(Icone, { nome: n.icone, className: "mube:mt-0.5 mube:text-muted-foreground" }), _jsx("span", { className: "mube:min-w-0", children: n.texto })] }, n.texto))) })] }));
}
// ─── As amostras ─────────────────────────────────────────────────────────────
/** O anel à volta do sítio onde se toca. */
const AQUI = "mube:ring-4 mube:ring-primary/25";
const selo = (estado, estado_rotulo) => (_jsx(SeloDoTicket, { ticket: { numero: 12, codigo: "LOJA-12", titulo: L.how_example, estado, estado_rotulo, origem: true } }));
function Balao({ children, verde = false }) {
    return _jsx("p", { className: `mube:rounded-2xl mube:rounded-br-sm mube:px-3.5 mube:py-2 mube:text-body-sm ${verde ? "mube:bg-state-concluida-fg mube:text-card" : "mube:bg-primary mube:text-primary-foreground"}`, children: children });
}
const AmostraReportar = (_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-3", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-2.5 mube:rounded-2xl mube:bg-card mube:p-3.5 mube:shadow-soft-2", children: [_jsx("p", { className: "mube:text-label-strong mube:text-foreground", children: L.report_problem }), _jsx("p", { className: "mube:rounded-xl mube:border mube:border-input mube:px-3 mube:py-2 mube:text-body-sm mube:text-foreground", children: L.how_example }), _jsxs("div", { className: "mube:flex mube:flex-wrap mube:gap-1.5", children: [_jsx("span", { className: "mube:rounded-full mube:border mube:border-primary mube:bg-primary/10 mube:px-2.5 mube:py-1 mube:text-label-sm mube:text-foreground", children: L.how_impact }), _jsxs("span", { className: "mube:flex mube:items-center mube:gap-1 mube:rounded-full mube:border mube:border-border mube:px-2.5 mube:py-1 mube:text-label-sm mube:text-muted-foreground", children: [_jsx(Icone, { nome: "Attachment", tamanho: 12 }), "ecra.png"] })] })] }), _jsxs("div", { className: "mube:flex mube:items-center mube:gap-2.5", children: [_jsx("span", { className: `mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground mube:text-background ${AQUI}`, children: _jsx(Icone, { nome: "Ticket" }) }), _jsx("span", { className: "mube:flex mube:h-10 mube:min-w-0 mube:flex-1 mube:items-center mube:truncate mube:rounded-full mube:border mube:border-input mube:bg-card mube:px-4 mube:text-body-sm mube:text-muted-foreground", children: L.placeholder })] })] }));
const AmostraMensagem = (_jsxs("div", { className: "mube:flex mube:flex-col mube:items-end mube:gap-1.5", children: [_jsxs("div", { className: "mube:flex mube:max-w-full mube:items-center mube:gap-2.5", children: [_jsx("span", { className: `mube:flex mube:size-8 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-card mube:text-foreground mube:shadow-soft-2 ${AQUI}`, children: _jsx(Icone, { nome: "Ticket", tamanho: 14 }) }), _jsx(Balao, { children: L.how_example })] }), selo("relato", "Relato")] }));
const CARTOES = { por_tratar: "LOJA-14", em_curso: "LOJA-12", para_validar: "LOJA-11", fechados: "LOJA-9" };
const AmostraQuadro = (_jsx("div", { className: "mube:grid mube:grid-cols-2 mube:gap-2", children: COLUNAS_DO_QUADRO.map((c) => (_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1.5 mube:rounded-2xl mube:bg-muted/60 mube:p-2", children: [_jsx("span", { className: "mube:px-1 mube:text-label-sm mube:text-foreground", children: c.rotulo }), _jsxs("span", { className: "mube:flex mube:flex-col mube:gap-1.5 mube:rounded-xl mube:bg-card mube:p-2.5 mube:shadow-soft-2", children: [_jsx("span", { className: `mube:font-mono mube:text-mono-sm ${c.chave === "fechados" ? "mube:text-state-concluida-fg" : "mube:text-muted-foreground"}`, children: CARTOES[c.chave] }), _jsx("span", { className: "mube:h-1.5 mube:w-full mube:rounded-full mube:bg-muted" }), _jsx("span", { className: "mube:h-1.5 mube:w-2/3 mube:rounded-full mube:bg-muted" })] })] }, c.chave))) }));
const AmostraFim = (_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-3", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:items-center mube:gap-2 mube:rounded-2xl mube:border mube:border-border mube:bg-card mube:px-4 mube:py-3 mube:text-center", children: [_jsxs("p", { className: "mube:text-body-sm mube:text-foreground", children: [_jsx("strong", { className: "mube:font-semibold", children: "LOJA-12 \u00B7 Pronto para validar" }), _jsx("br", {}), "Confirme se ficou resolvido."] }), _jsxs("span", { className: "mube:flex mube:flex-wrap mube:justify-center mube:gap-2", children: [_jsxs("span", { className: "mube:inline-flex mube:h-8 mube:items-center mube:gap-1.5 mube:rounded-full mube:bg-primary mube:px-3 mube:text-label-sm mube:text-primary-foreground", children: [_jsx(Icone, { nome: "Check circle", tamanho: 14 }), L.notice_accept] }), _jsxs("span", { className: "mube:inline-flex mube:h-8 mube:items-center mube:gap-1.5 mube:rounded-full mube:border mube:border-input mube:px-3 mube:text-label-sm mube:text-foreground", children: [_jsx(Icone, { nome: "Desfazer", tamanho: 14 }), L.notice_refuse] })] })] }), _jsxs("div", { className: "mube:flex mube:flex-col mube:items-end mube:gap-1.5", children: [_jsx(Balao, { verde: true, children: L.how_example }), selo("concluida", "Concluída")] })] }));
const ECRAS = [
    { nome: L.how_title, icone: "Ticket", titulo: "", texto: "", amostra: null, notas: [] },
    {
        nome: "Reportar um problema",
        icone: "Ticket",
        titulo: "Toque no botão do ticket.",
        texto: "Está à esquerda da caixa onde escreve. Conte o que aconteceu, escolha o impacto e crie o ticket.",
        amostra: AmostraReportar,
        notas: [
            { icone: "Attachment", texto: "Uma imagem do ecrã ajuda muito. Pode juntar vídeos e PDF, ou colar a imagem." },
            { icone: "Users", texto: "A descrição fica na conversa, à vista de todos os que lá estão." },
        ],
    },
    {
        nome: "Fazer de uma mensagem um ticket",
        icone: "Comment",
        titulo: "Já escreveu? Não repita.",
        texto: "Toque no ícone de ticket ao lado da mensagem, escolha o impacto e está feito.",
        amostra: AmostraMensagem,
        notas: [
            { icone: "Plus", texto: "O problema está em várias mensagens? Marque-as todas: entram no mesmo ticket." },
            { icone: "Kanban", texto: "A mensagem fica com o número do ticket e a fase em que está." },
        ],
    },
    {
        nome: "Acompanhar os tickets",
        icone: "Kanban",
        titulo: "Veja em que fase está cada um.",
        texto: "Toque no nome da conversa, em cima, e abra «Tickets desta conversa».",
        amostra: AmostraQuadro,
        notas: [{ icone: "Refresh", texto: "O número por baixo da mensagem muda sozinho quando o ticket avança." }],
    },
    {
        nome: "Saber quando está pronto",
        icone: "Check circle",
        titulo: "Avisamos na conversa.",
        texto: "Quando a correção estiver feita, quem reportou experimenta e diz se ficou bem.",
        amostra: AmostraFim,
        notas: [
            { icone: "Check circle", texto: "«Está resolvido» fecha o ticket e a mensagem fica verde." },
            { icone: "Desfazer", texto: "«Ainda não está» devolve-o à Mube, com o que falta." },
            { icone: "Clock", texto: "Sem resposta, é dado como aceite depois de 3 avisos." },
        ],
    },
];
