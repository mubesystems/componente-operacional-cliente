"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ICONES } from "../gerado/icones.js";
export function Icone({ nome, tamanho = 16, className = "", rotulo }) {
    return (_jsx("svg", { width: tamanho, height: tamanho, viewBox: "0 0 16 16", fill: "none", xmlns: "http://www.w3.org/2000/svg", className: `mube:shrink-0 ${className}`, role: rotulo ? "img" : undefined, "aria-label": rotulo, "aria-hidden": rotulo ? undefined : true, dangerouslySetInnerHTML: { __html: ICONES[nome] } }));
}
// ─── Botão (Figma: Button; pílula, sm 32 / md 40 / lg 48) ────────────────────
const ESTILO = {
    primario: "mube:bg-primary mube:text-primary-foreground mube:hover:bg-primary-hover mube:disabled:bg-muted mube:disabled:text-muted-foreground",
    secundario: "mube:border mube:border-input mube:bg-card mube:text-foreground mube:hover:bg-muted mube:disabled:text-muted-foreground",
    fantasma: "mube:text-foreground mube:hover:bg-muted mube:disabled:text-muted-foreground",
    destrutivo: "mube:bg-destructive mube:text-destructive-foreground mube:hover:bg-destructive-hover",
};
const TAMANHO = { sm: "mube:h-8 mube:px-3 mube:text-label-sm", md: "mube:h-10 mube:px-4 mube:text-label", lg: "mube:h-12 mube:px-5 mube:text-label" };
export function Botao({ estilo = "primario", tamanho = "md", icone, aCarregar, className = "", children, ...resto }) {
    return (_jsxs("button", { type: "button", ...resto, disabled: resto.disabled || aCarregar, className: `mube:inline-flex mube:items-center mube:justify-center mube:gap-2 mube:rounded-full mube:whitespace-nowrap mube:transition-colors mube:duration-200 mube:focus-visible:shadow-focus ${ESTILO[estilo]} ${TAMANHO[tamanho]} ${className}`, children: [aCarregar ? _jsx(Rodinha, {}) : icone && _jsx(Icone, { nome: icone }), children] }));
}
export function BotaoIcone({ icone, rotulo, onClick, className = "" }) {
    return (_jsx("button", { type: "button", "aria-label": rotulo, title: rotulo, onClick: onClick, className: `mube:flex mube:size-8 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:transition-colors mube:duration-150 mube:hover:bg-muted mube:hover:text-foreground mube:focus-visible:shadow-focus ${className}`, children: _jsx(Icone, { nome: icone }) }));
}
export function Rodinha() {
    return _jsx("span", { "aria-hidden": true, className: "mube:size-4 mube:shrink-0 mube:animate-spin mube:rounded-full mube:border-2 mube:border-current mube:border-t-transparent" });
}
// ─── Selo de estado (Figma: Badge · State) ───────────────────────────────────
const ESTADO = {
    relato: { rotulo: "Relato", classe: "mube:bg-state-relato-bg mube:text-state-relato-fg" },
    triagem: { rotulo: "Triagem", classe: "mube:bg-state-triagem-bg mube:text-state-triagem-fg" },
    contencao: { rotulo: "Contenção", classe: "mube:bg-state-contencao-bg mube:text-state-contencao-fg" },
    correcao: { rotulo: "Correção", classe: "mube:bg-state-correcao-bg mube:text-state-correcao-fg" },
    em_validacao: { rotulo: "Em Validação", classe: "mube:bg-state-em-validacao-bg mube:text-state-em-validacao-fg" },
    aguardando_aceite: { rotulo: "Aguardando Aceite", classe: "mube:bg-state-aguardando-aceite-bg mube:text-state-aguardando-aceite-fg" },
    concluida: { rotulo: "Concluída", classe: "mube:bg-state-concluida-bg mube:text-state-concluida-fg" },
    // N19: o cliente vê "Encerrado", nunca a categoria interna.
    descartada: { rotulo: "Encerrado", classe: "mube:bg-state-descartada-bg mube:text-state-descartada-fg mube:border mube:border-border" },
};
export const ESTADOS_EM_ORDEM = ["relato", "triagem", "contencao", "correcao", "em_validacao", "aguardando_aceite", "concluida", "descartada"];
export const rotuloDoEstado = (e) => ESTADO[e]?.rotulo ?? e;
export function SeloDeEstado({ estado }) {
    const s = ESTADO[estado] ?? ESTADO.relato;
    return _jsx("span", { className: `mube:inline-flex mube:h-5 mube:shrink-0 mube:items-center mube:rounded-full mube:px-2 mube:text-label-sm mube:whitespace-nowrap ${s.classe}`, children: s.rotulo });
}
const PRIORIDADE = {
    urgente: "mube:text-priority-urgente-fg mube:bg-priority-urgente-bg",
    alta: "mube:text-priority-alta-fg mube:bg-priority-alta-bg",
    media: "mube:text-priority-media-fg mube:bg-priority-media-bg",
    baixa: "mube:text-priority-baixa-fg mube:bg-priority-baixa-bg",
};
export function SeloDePrioridade({ valor, rotulo }) {
    return _jsx("span", { className: `mube:inline-flex mube:h-5 mube:items-center mube:rounded-full mube:px-2 mube:text-label-sm ${PRIORIDADE[valor] ?? PRIORIDADE.baixa}`, children: rotulo });
}
// ─── Fundo das folhas e janelas ──────────────────────────────────────────────
/** O teclado do telemóvel tapa o que é `fixed` sem mudar a altura da janela: mede-se o que ficou à vista. */
function useTeclado() {
    const [medida, setMedida] = useState(null);
    useEffect(() => {
        const v = window.visualViewport;
        if (!v)
            return;
        const medir = () => {
            const teclado = Math.round(window.innerHeight - v.height - v.offsetTop);
            // Com a página ampliada à mão, a diferença não é do teclado; menos de 100px são as barras do navegador.
            const aberto = v.scale < 1.05 && window.innerHeight - v.height > 100;
            const novo = aberto ? { desvio: Math.max(0, Math.round(v.offsetTop)), teclado: Math.max(0, teclado) } : null;
            setMedida((m) => (m?.desvio === novo?.desvio && m?.teclado === novo?.teclado ? m : novo));
        };
        medir();
        v.addEventListener("resize", medir);
        v.addEventListener("scroll", medir);
        return () => {
            v.removeEventListener("resize", medir);
            v.removeEventListener("scroll", medir);
        };
    }, []);
    return medida ? { "--mube-desvio": `${medida.desvio}px`, "--mube-teclado": `${medida.teclado}px`, "--mube-fundo": "0px" } : undefined;
}
/**
 * O sombreado de uma folha ou janela, com as margens do ecrã do telemóvel (a
 * ilha, a barra de início, o teclado). No telemóvel o conteúdo encosta ao fundo;
 * no computador fica ao centro ou à direita. O último bloco lá dentro desconta
 * a barra de início com `var(--mube-fundo)`.
 */
export function Fundo({ lado = "centro", className = "", aoFechar, children }) {
    const teclado = useTeclado();
    return (_jsx("div", { style: teclado, className: `mube:fixed mube:inset-0 mube:flex mube:items-end mube:fundo-seguro ${lado === "direita" ? "mube:justify-end mube:bg-black/30" : "mube:justify-center mube:bg-black/40 mube:md:items-center"} ${className}`, onMouseDown: (e) => e.target === e.currentTarget && aoFechar(), children: children }));
}
/** A folha de um detalhe (ticket, sugestão, credencial): de baixo no telemóvel, à direita no computador. */
export const FOLHA = "mube:flex mube:h-full mube:w-full mube:flex-col mube:overflow-hidden mube:rounded-t-[20px] mube:bg-card mube:shadow-soft-6 mube:animar-folha mube:md:w-[480px] mube:md:rounded-[20px]";
/** Por portal no fim da página: nenhum header ou contexto de empilhamento do software a tapa. */
export function Janela(props) {
    return (_jsx(Camada, { children: _jsx(CaixaDaJanela, { ...props }) }));
}
function CaixaDaJanela({ titulo, descricao, aoFechar, rodape, largura = "mube:md:w-[512px]", children, }) {
    const id = useId();
    const caixa = useRef(null);
    useEffect(() => {
        const antes = document.activeElement;
        const alvo = caixa.current?.querySelector("[data-foco]") ?? caixa.current?.querySelector("textarea, input, button[data-principal]");
        alvo?.focus();
        const tecla = (e) => {
            if (e.key !== "Escape")
                return;
            e.stopPropagation();
            aoFechar();
        };
        document.addEventListener("keydown", tecla, true);
        return () => {
            document.removeEventListener("keydown", tecla, true);
            antes?.focus?.();
        };
    }, [aoFechar]);
    return (_jsx(Fundo, { aoFechar: aoFechar, className: "mube:z-[2147483002]", children: _jsxs("div", { ref: caixa, role: "dialog", "aria-modal": "true", "aria-labelledby": `${id}-t`, className: `mube:flex mube:max-h-full mube:w-full mube:flex-col mube:overflow-hidden mube:rounded-t-[20px] mube:bg-card mube:shadow-soft-6 mube:animar-entrar mube:md:rounded-[20px] ${largura}`, children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1 mube:px-5 mube:pt-5", children: [_jsx("h2", { id: `${id}-t`, className: "mube:text-h4 mube:text-foreground", children: titulo }), descricao && _jsx("p", { className: "mube:text-body-sm mube:text-muted-foreground", children: descricao })] }), _jsx("div", { className: `mube:flex mube:min-h-0 mube:flex-1 mube:flex-col mube:gap-3 mube:overflow-y-auto mube:overscroll-contain mube:px-5 mube:pt-4 ${rodape ? "mube:pb-2" : "mube:pb-[calc(var(--mube-fundo)+1rem)]"}`, children: children }), rodape && _jsx("div", { className: "mube:flex mube:flex-col-reverse mube:gap-2 mube:shrink-0 mube:px-5 mube:pt-3 mube:pb-[calc(var(--mube-fundo)+1.25rem)] mube:md:flex-row mube:md:justify-end", children: rodape })] }) }));
}
// ─── Vazio, erro e a carregar (Figma: Feedback) ──────────────────────────────
export function Vazio({ icone, titulo, texto, acao }) {
    return (_jsxs("div", { className: "mube:flex mube:flex-1 mube:flex-col mube:items-center mube:justify-center mube:gap-2 mube:px-6 mube:py-12 mube:text-center mube:animar-entrar", children: [_jsx("span", { className: "mube:mb-1 mube:flex mube:size-10 mube:items-center mube:justify-center mube:rounded-xl mube:bg-muted mube:text-muted-foreground", children: _jsx(Icone, { nome: icone, tamanho: 20 }) }), _jsx("p", { className: "mube:text-label-strong mube:text-foreground", children: titulo }), texto && _jsx("p", { className: "mube:max-w-sm mube:text-body-sm mube:text-muted-foreground", children: texto }), acao && _jsx("div", { className: "mube:mt-2", children: acao })] }));
}
export function ErroAoCarregar({ texto, aoTentar }) {
    return (_jsx(Vazio, { icone: "Alert", titulo: "N\u00E3o foi poss\u00EDvel carregar", texto: texto, acao: _jsx(Botao, { estilo: "secundario", icone: "Refresh", onClick: aoTentar, children: "Tentar de novo" }) }));
}
export function Esqueleto({ className = "" }) {
    return _jsx("span", { "aria-hidden": true, className: `mube:block mube:rounded-md mube:bg-muted mube:animar-pulso ${className}` });
}
// ─── Datas e tamanhos (pt-PT, à hora de Lisboa) ──────────────────────────────
// "long" e cortar a 3 letras, como o Operacional: o "short" do pt-PT dá "4/10" nalguns navegadores.
const DIA = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", timeZone: "Europe/Lisbon" });
const HORA = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Lisbon" });
/** "26 set" (as partes, para não depender de como o navegador junta dia e mês). */
export function dia(iso) {
    const partes = DIA.formatToParts(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
    const d = partes.find((p) => p.type === "day")?.value ?? "";
    const m = (partes.find((p) => p.type === "month")?.value ?? "").replace(".", "").slice(0, 3);
    return `${d} ${m}`;
}
export const diaEHora = (iso) => `${dia(iso)}, ${HORA.format(new Date(iso))}`;
export function haQuanto(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60)
        return "agora";
    if (s < 3600)
        return `há ${Math.floor(s / 60)} min`;
    if (s < 86400)
        return `há ${Math.floor(s / 3600)} h`;
    if (s < 172800)
        return "ontem";
    return dia(iso);
}
export function tamanho(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${Math.round(bytes / 1024)} KB`;
    if (bytes < 1024 ** 3)
        return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
    return `${(bytes / 1024 ** 3).toFixed(1).replace(".", ",")} GB`;
}
// ─── Camada (desenhada no <body>, com o tema do componente) ──────────────────
/**
 * Para o que tem de ficar por cima de tudo e alinhado com o ecrã (o tour, o
 * convite): vai para o <body> por portal, fora de qualquer contentor com
 * transform do software do cliente, e leva as classes do `.mube-c` de onde
 * saiu (o tema claro ou escuro).
 */
export function Camada({ children }) {
    const [classe, setClasse] = useState(null);
    return (_jsxs(_Fragment, { children: [_jsx("span", { hidden: true, ref: (el) => {
                    const origem = el?.closest(".mube-c");
                    if (origem && origem.className !== classe)
                        setClasse(origem.className);
                } }), classe !== null &&
                createPortal(_jsx("div", { className: classe, style: { colorScheme: classe.includes("mube-escuro") ? "dark" : "light" }, children: children }), document.body)] }));
}
// ─── Flutuante, menu, avatar e caixa (v0.14.0, para o ecrã das conversas) ────
/**
 * Um painel preso a um botão (o menu de uma mensagem, «Quem cria tickets», a
 * pesquisa): por portal dentro do `.mube-c` de onde saiu, por baixo do botão ou,
 * sem espaço, por cima; sempre dentro do ecrã. Fecha com Esc e ao tocar fora.
 */
export function Flutuante({ gatilho, children, alinhar = "fim", className = "", papel = "dialog", aoMudar, }) {
    const [ancora, setAncora] = useState(null);
    const painel = useRef(null);
    const fechar = () => {
        setAncora(null);
        aoMudar?.(false);
    };
    useLayoutEffect(() => {
        const el = painel.current;
        if (!ancora || !el)
            return;
        const r = ancora.el.getBoundingClientRect();
        const p = el.getBoundingClientRect();
        let left = alinhar === "fim" ? r.right - p.width : r.left;
        left = Math.max(8, Math.min(left, window.innerWidth - p.width - 8));
        let top = r.bottom + 4;
        if (top + p.height > window.innerHeight - 8 && r.top - p.height - 4 > 8)
            top = r.top - p.height - 4;
        top = Math.max(8, Math.min(top, window.innerHeight - p.height - 8));
        el.style.left = `${left}px`;
        // Nunca por baixo da ilha nem da barra de início.
        el.style.top = `max(calc(env(safe-area-inset-top, 0px) + 8px), min(${top}px, calc(100% - env(safe-area-inset-bottom, 0px) - ${p.height + 8}px)))`;
        el.style.visibility = "visible";
    });
    // O `autoFocus` corre com o painel ainda escondido (por posicionar), e aí não pega.
    useEffect(() => {
        if (ancora)
            painel.current?.querySelector("[data-foco]")?.focus();
    }, [ancora]);
    useEffect(() => {
        if (!ancora)
            return;
        const fora = (e) => {
            const alvo = e.target;
            if (painel.current?.contains(alvo) || ancora.el.contains(alvo))
                return;
            setAncora(null);
            aoMudar?.(false);
        };
        const tecla = (e) => {
            if (e.key !== "Escape")
                return;
            e.stopPropagation();
            setAncora(null);
            aoMudar?.(false);
        };
        const redimensionar = () => {
            // O teclado do telemóvel também redimensiona: quem está a escrever no painel fica com ele.
            if (painel.current?.contains(document.activeElement))
                return;
            setAncora(null);
            aoMudar?.(false);
        };
        document.addEventListener("mousedown", fora);
        document.addEventListener("touchstart", fora);
        document.addEventListener("keydown", tecla, true);
        window.addEventListener("resize", redimensionar);
        return () => {
            document.removeEventListener("mousedown", fora);
            document.removeEventListener("touchstart", fora);
            document.removeEventListener("keydown", tecla, true);
            window.removeEventListener("resize", redimensionar);
        };
    }, [ancora, aoMudar]);
    const alternar = (e) => {
        e.stopPropagation();
        if (ancora)
            return fechar();
        const raiz = e.currentTarget.closest(".mube-c");
        if (!raiz)
            return;
        setAncora({ el: e.currentTarget, raiz });
        aoMudar?.(true);
    };
    return (_jsxs(_Fragment, { children: [gatilho({ alternar, aberto: Boolean(ancora) }), ancora &&
                createPortal(_jsx("div", { ref: painel, role: papel, style: { visibility: "hidden", left: 0, top: 0 }, onClick: (e) => e.stopPropagation(), className: `mube:fixed mube:z-[2147483003] mube:flex mube:max-h-[min(480px,80dvh)] mube:flex-col mube:overflow-y-auto mube:rounded-xl mube:border mube:border-border mube:bg-popover mube:text-popover-foreground mube:shadow-soft-5 mube:animar-entrar ${className}`, children: typeof children === "function" ? children(fechar) : children }), ancora.raiz)] }));
}
/** O botão «⋯» (ou outro) com a lista de ações. Os itens vazios não aparecem; os separadores só entre itens. */
export function Menu({ itens, rotulo, icone = "More", alinhar = "fim", className = "", aoMudar, }) {
    const limpos = itens.filter(Boolean);
    const finais = limpos.filter((it, i) => it !== "separador" || (i > 0 && i < limpos.length - 1 && limpos[i - 1] !== "separador"));
    if (!finais.some((i) => i !== "separador"))
        return null;
    return (_jsx(Flutuante, { papel: "menu", alinhar: alinhar, className: "mube:min-w-52 mube:p-1", aoMudar: aoMudar, gatilho: ({ alternar, aberto }) => (_jsx("button", { type: "button", "aria-label": rotulo, title: rotulo, "aria-expanded": aberto, "aria-haspopup": "menu", onClick: alternar, className: `mube:flex mube:size-7 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:transition-colors mube:hover:bg-muted mube:hover:text-foreground ${aberto ? "mube:bg-muted mube:text-foreground" : ""} ${className}`, children: _jsx(Icone, { nome: icone }) })), children: (fechar) => finais.map((it, i) => it === "separador" ? (_jsx("hr", { className: "mube:my-1 mube:border-border" }, `s${i}`)) : (_jsxs("button", { type: "button", role: "menuitem", onClick: () => {
                fechar();
                it.aoEscolher();
            }, className: `mube:flex mube:w-full mube:items-center mube:gap-2.5 mube:rounded-lg mube:px-2.5 mube:py-1.5 mube:text-left mube:text-body-sm ${it.perigo ? "mube:text-destructive mube:hover:bg-destructive/10" : "mube:text-foreground mube:hover:bg-muted"}`, children: [_jsx(Icone, { nome: it.icone }), it.rotulo] }, it.rotulo))) }));
}
export const iniciais = (nome) => (nome ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";
/** A fotografia de uma pessoa ou as iniciais. */
export function Avatar({ nome, foto, tamanho = 32, className = "" }) {
    return (_jsx("span", { "aria-hidden": true, style: { width: tamanho, height: tamanho, fontSize: Math.max(9, Math.round(tamanho * 0.36)) }, className: `mube:flex mube:shrink-0 mube:items-center mube:justify-center mube:overflow-hidden mube:rounded-full mube:bg-muted mube:font-semibold mube:text-muted-foreground ${className}`, children: foto ? _jsx("img", { src: foto, alt: "", className: "mube:size-full mube:object-cover" }) : iniciais(nome) }));
}
/** Uma caixa de escolha. */
export function Caixa({ marcada, aoMudar, desligada, rotulo }) {
    return (_jsx("input", { type: "checkbox", checked: marcada, disabled: desligada, "aria-label": rotulo, onChange: (e) => aoMudar(e.target.checked), onClick: (e) => e.stopPropagation(), className: "mube:size-4 mube:shrink-0 mube:cursor-pointer mube:accent-primary mube:disabled:cursor-not-allowed mube:disabled:opacity-50" }));
}
