"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSuporte } from "./componente.js";
import { Botao, ErroAoCarregar, Esqueleto, Icone, Vazio } from "./ui.js";
const iniciais = (nome) => nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((p, i, l) => (i === 0 || i === l.length - 1 ? p[0] : ""))
    .join("")
    .toUpperCase() || "?";
/** O interruptor (Figma: Switch). */
function Interruptor({ ligado, aoMudar, rotulo, desligado }) {
    return (_jsx("button", { type: "button", role: "switch", "aria-checked": ligado, "aria-label": rotulo, disabled: desligado, onClick: aoMudar, className: `mube:relative mube:h-6 mube:w-10 mube:shrink-0 mube:rounded-full mube:transition-[background-color,opacity] mube:duration-200 mube:focus-visible:shadow-focus mube:focus-visible:outline-none mube:disabled:cursor-not-allowed mube:disabled:opacity-40 ${ligado ? "mube:bg-primary" : "mube:bg-input"}`, children: _jsx("span", { className: `mube:absolute mube:top-0.5 mube:left-0.5 mube:size-5 mube:rounded-full mube:bg-card mube:shadow-soft-2 mube:transition-transform mube:duration-200 ${ligado ? "mube:translate-x-4" : ""}` }) }));
}
/** «Todos» / «Nenhum» por baixo do nome da coluna: liga ou desliga a coluna a quem está à vista. */
function TodosDaColuna({ coluna, todos, aoMudar, desligado }) {
    return (_jsx("button", { type: "button", onClick: aoMudar, disabled: desligado, "aria-label": todos ? `${coluna}: tirar a todos` : `${coluna}: dar a todos`, className: "mube:rounded-full mube:px-2 mube:py-0.5 mube:text-body-xs mube:font-medium mube:text-foreground mube:underline-offset-2 mube:transition-colors mube:hover:bg-background mube:hover:underline mube:focus-visible:shadow-focus mube:focus-visible:outline-none mube:disabled:cursor-not-allowed mube:disabled:opacity-40 mube:disabled:hover:bg-transparent mube:disabled:hover:no-underline", children: todos ? "Nenhum" : "Todos" }));
}
/**
 * Acessos ao suporte (S14, S18): o gestor do software escolhe, da equipa dele,
 * quem pode reportar, acompanhar os pedidos e receber os avisos, e quem vê a
 * Drive (S59) e as credenciais (S63), só com o suporte. A escolha fica no
 * software do cliente e segue para a plataforma.
 */
export function Acessos() {
    const { api, sessao, recarregarSessao } = useSuporte();
    const [dados, setDados] = useState(null);
    const [erro, setErro] = useState(null);
    // Quem tem acesso ao suporte → se vê a Drive e as credenciais.
    const [escolhidos, setEscolhidos] = useState(new Map());
    // Quem vê as sugestões (v0.8.0): à parte do suporte.
    const [comSugestoes, setComSugestoes] = useState(new Set());
    const [busca, setBusca] = useState("");
    const [aGuardar, setAGuardar] = useState(false);
    const [aviso, setAviso] = useState(null);
    const carregar = useCallback(() => {
        api
            .acessos()
            .then((d) => {
            setErro(null);
            setDados(d);
            setEscolhidos(new Map(d.equipa.filter((p) => p.liberado).map((p) => [p.id, { drive: p.drive, credenciais: p.credenciais }])));
            setComSugestoes(new Set(d.equipa.filter((p) => p.sugestoes).map((p) => p.id)));
        })
            .catch((e) => setErro(e.message));
    }, [api]);
    useEffect(() => {
        carregar();
    }, [carregar]);
    const antes = useMemo(() => new Map(dados?.equipa.filter((p) => p.liberado).map((p) => [p.id, { drive: p.drive, credenciais: p.credenciais }]) ?? []), [dados]);
    const sugestoesAntes = useMemo(() => new Set(dados?.equipa.filter((p) => p.sugestoes).map((p) => p.id) ?? []), [dados]);
    const mudou = comSugestoes.size !== sugestoesAntes.size ||
        [...comSugestoes].some((id) => !sugestoesAntes.has(id)) ||
        escolhidos.size !== antes.size || [...escolhidos].some(([id, e]) => antes.get(id)?.drive !== e.drive || antes.get(id)?.credenciais !== e.credenciais);
    const comDrive = [...escolhidos.values()].filter((e) => e.drive).length;
    // v0.12.0: cada pessoa vê os seus pedidos; o gestor escolhe quem vê todos, a Drive e as credenciais, uma a uma.
    const proprios = dados?.proprios === true;
    const q = busca.trim().toLocaleLowerCase("pt");
    const visiveis = (dados?.equipa ?? []).filter((p) => !q || `${p.nome ?? ""} ${p.email ?? ""}`.toLocaleLowerCase("pt").includes(q));
    // «Todos» / «Nenhum» de cada coluna: só a quem está à vista (com a procura, só os encontrados).
    const idsVisiveis = visiveis.map((p) => p.id);
    const comSuporteVisiveis = idsVisiveis.filter((id) => escolhidos.has(id));
    const suporteATodos = idsVisiveis.length > 0 && comSuporteVisiveis.length === idsVisiveis.length;
    // Com `proprios`, a Drive e as credenciais valem para todos à vista; sem ele, só para quem tem o suporte.
    const baseDosExtras = proprios ? idsVisiveis : comSuporteVisiveis;
    const extraATodos = (extra) => baseDosExtras.length > 0 && baseDosExtras.every((id) => escolhidos.get(id)?.[extra]);
    const sugestoesATodos = idsVisiveis.length > 0 && idsVisiveis.every((id) => comSugestoes.has(id));
    /** Suporte a todos (com a Drive, como um a um) ou a nenhum (tira tudo, como um a um). */
    function suporteDaColuna() {
        setAviso(null);
        setEscolhidos((s) => {
            const n = new Map(s);
            for (const id of idsVisiveis) {
                if (suporteATodos)
                    n.delete(id);
                else if (!n.has(id))
                    n.set(id, { drive: true, credenciais: false });
            }
            return n;
        });
    }
    /** A Drive ou as credenciais a todos os que têm o suporte (sem ele não há), ou a nenhum. */
    function extraDaColuna(extra) {
        setAviso(null);
        const valor = !extraATodos(extra);
        setEscolhidos((s) => {
            const n = new Map(s);
            for (const id of baseDosExtras) {
                const atual = n.get(id) ?? (proprios ? { drive: false, credenciais: false } : undefined);
                if (atual)
                    n.set(id, { ...atual, [extra]: valor });
            }
            return n;
        });
    }
    function sugestoesDaColuna() {
        setAviso(null);
        setComSugestoes((s) => {
            const n = new Set(s);
            for (const id of idsVisiveis) {
                if (sugestoesATodos)
                    n.delete(id);
                else
                    n.add(id);
            }
            return n;
        });
    }
    /** Dar o suporte dá também a Drive (que se pode tirar a seguir), mas não as credenciais; tirar o suporte tira tudo. */
    function alternar(id) {
        setAviso(null);
        setEscolhidos((s) => {
            const n = new Map(s);
            if (n.has(id))
                n.delete(id);
            else
                n.set(id, { drive: true, credenciais: false });
            return n;
        });
    }
    function alternarSugestoes(id) {
        setAviso(null);
        setComSugestoes((s) => {
            const n = new Set(s);
            if (!n.delete(id))
                n.add(id);
            return n;
        });
    }
    function alternarExtra(id, extra) {
        setAviso(null);
        setEscolhidos((s) => {
            // Com `proprios`, a Drive e as credenciais escolhem-se sozinhas (a pessoa fica liberada na plataforma).
            const atual = s.get(id) ?? (proprios ? { drive: false, credenciais: false } : undefined);
            return atual ? new Map(s).set(id, { ...atual, [extra]: !atual[extra] }) : s;
        });
    }
    async function guardar() {
        setAGuardar(true);
        setAviso(null);
        try {
            const r = await api.definirAcessos([...escolhidos].map(([id, e]) => ({ id, ...e })), [...comSugestoes]);
            const pessoas = (n) => (n === 1 ? "1 pessoa" : `${n} pessoas`);
            setAviso({
                tom: "ok",
                texto: proprios
                    ? `Guardado: ${pessoas(comSugestoes.size)} veem todos os pedidos, ${r.comDrive ?? 0} com a Drive, ${r.comCredenciais ?? 0} com as credenciais.`
                    : `Guardado: ${pessoas(r.liberados)} com acesso ao suporte, ${r.comDrive ?? r.liberados} com a Drive, ${r.comCredenciais ?? 0} com as credenciais.`,
            });
            carregar();
            recarregarSessao();
        }
        catch (e) {
            setAviso({ tom: "erro", texto: e.message });
        }
        finally {
            setAGuardar(false);
        }
    }
    if (erro)
        return _jsx(ErroAoCarregar, { texto: erro, aoTentar: carregar });
    return (_jsxs("div", { className: "mube:flex mube:min-h-0 mube:flex-1 mube:flex-col", children: [_jsx("div", { className: "mube:min-h-0 mube:flex-1 mube:overflow-y-auto", children: _jsxs("div", { className: "mube:mx-auto mube:flex mube:w-full mube:max-w-[640px] mube:flex-col mube:gap-4 mube:px-4 mube:py-5", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1", children: [_jsx("h2", { className: "mube:text-h4 mube:text-foreground", children: "Acessos ao suporte" }), _jsx("p", { className: "mube:text-body-sm mube:text-muted-foreground", children: proprios
                                        ? "Cada pessoa vê sempre os seus pedidos: os problemas que reportou e as ideias que deu. Aqui escolhe o que mais pode ver."
                                        : "Escolha o que cada pessoa da sua equipa pode fazer no suporte." }), proprios ? (_jsxs("ul", { className: "mube:flex mube:flex-col mube:gap-0.5 mube:text-body-sm mube:text-muted-foreground", children: [_jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Ver todos" }), " \u2014 v\u00EA os pedidos e as ideias de toda a equipa, e n\u00E3o s\u00F3 os seus."] }), _jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Drive" }), " \u2014 v\u00EA os ficheiros do projeto."] }), _jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Credenciais" }), " \u2014 envia os acessos que a Mube pedir (dom\u00EDnios, palavras-passe, chaves)."] })] })) : (_jsxs("ul", { className: "mube:flex mube:flex-col mube:gap-0.5 mube:text-body-sm mube:text-muted-foreground", children: [_jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Suporte" }), " \u2014 v\u00EA os pedidos e em que estado est\u00E3o, aceita as corre\u00E7\u00F5es e recebe os avisos."] }), _jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Drive" }), " \u2014 v\u00EA os ficheiros do projeto. S\u00F3 com o suporte."] }), _jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Credenciais" }), " \u2014 envia os acessos que a Mube pedir (dom\u00EDnios, palavras-passe, chaves). S\u00F3 com o suporte."] }), _jsxs("li", { children: [_jsx("span", { className: "mube:font-medium mube:text-foreground", children: "Sugest\u00F5es" }), " \u2014 v\u00EA as ideias de toda a equipa e em que estado est\u00E3o."] })] }))] }), !dados ? (_jsx("div", { className: "mube:flex mube:flex-col mube:gap-2", "aria-busy": "true", children: [0, 1, 2, 3].map((i) => (_jsx(Esqueleto, { className: "mube:h-14 mube:w-full" }, i))) })) : dados.equipa.length === 0 ? (_jsx(Vazio, { icone: "Inbox", titulo: "Sem pessoas na equipa", texto: "Quando houver utilizadores no seu software, aparecem aqui para lhes dar acesso." })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-2 mube:sm:flex-row mube:sm:items-center", children: [_jsxs("label", { className: "mube:relative mube:flex-1", children: [_jsx("span", { className: "mube:sr-only", children: "Procurar pessoa" }), _jsx("input", { type: "search", value: busca, onChange: (e) => setBusca(e.target.value), placeholder: "Procurar por nome ou email", className: "mube:h-10 mube:w-full mube:rounded-full mube:border mube:border-input mube:bg-card mube:px-4 mube:text-body-sm mube:text-foreground mube:placeholder:text-muted-foreground mube:focus:border-foreground mube:focus:shadow-input-focus mube:focus:outline-none" })] }), _jsx("span", { className: "mube:flex mube:items-center mube:gap-2", children: _jsx("span", { className: "mube:text-body-sm mube:whitespace-nowrap mube:text-muted-foreground", children: proprios
                                                    ? `${comSugestoes.size} de ${dados.equipa.length} veem todos · ${comDrive} com Drive`
                                                    : `${escolhidos.size} de ${dados.equipa.length} com acesso · ${comDrive} com Drive` }) })] }), _jsxs("ul", { className: "mube:flex mube:flex-col mube:overflow-hidden mube:rounded-2xl mube:border mube:border-border", children: [_jsxs("li", { className: "mube:flex mube:flex-wrap mube:items-center mube:gap-x-1 mube:gap-y-2 mube:sm:flex-nowrap mube:sm:gap-3 mube:border-b mube:border-border mube:bg-muted mube:px-3 mube:py-1.5 mube:text-label-sm mube:text-muted-foreground", children: [_jsx("span", { className: "mube:flex-1 mube:max-sm:hidden", children: "Pessoa" }), proprios ? (_jsxs("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:flex-col mube:items-center", children: ["Ver todos", _jsx(TodosDaColuna, { coluna: "Ver todos", todos: sugestoesATodos, aoMudar: sugestoesDaColuna, desligado: idsVisiveis.length === 0 })] })) : (_jsxs("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-14 mube:flex-col mube:items-center", children: ["Suporte", _jsx(TodosDaColuna, { coluna: "Suporte", todos: suporteATodos, aoMudar: suporteDaColuna, desligado: idsVisiveis.length === 0 })] })), _jsxs("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-14 mube:flex-col mube:items-center", children: ["Drive", _jsx(TodosDaColuna, { coluna: "Drive", todos: extraATodos("drive"), aoMudar: () => extraDaColuna("drive"), desligado: baseDosExtras.length === 0 })] }), _jsxs("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:flex-col mube:items-center", children: ["Credenciais", _jsx(TodosDaColuna, { coluna: "Credenciais", todos: extraATodos("credenciais"), aoMudar: () => extraDaColuna("credenciais"), desligado: baseDosExtras.length === 0 })] }), !proprios && (_jsxs("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:flex-col mube:items-center", children: ["Sugest\u00F5es", _jsx(TodosDaColuna, { coluna: "Sugest\u00F5es", todos: sugestoesATodos, aoMudar: sugestoesDaColuna, desligado: idsVisiveis.length === 0 })] }))] }), visiveis.map((p) => {
                                            const ligado = escolhidos.has(p.id);
                                            const comADrive = ligado && escolhidos.get(p.id)?.drive === true;
                                            const comCredenciais = ligado && escolhidos.get(p.id)?.credenciais === true;
                                            const veTodos = comSugestoes.has(p.id);
                                            const nome = p.nome ?? p.email ?? p.id;
                                            const resumo = proprios
                                                ? [veTodos ? "Vê todos" : "Os seus pedidos", ...(comADrive ? ["Drive"] : []), ...(comCredenciais ? ["credenciais"] : [])]
                                                    .join(", ")
                                                    .replace(/, ([^,]*)$/, " e $1")
                                                : !ligado && !veTodos
                                                    ? "Sem acesso"
                                                    : [...(ligado ? ["Suporte"] : []), ...(comADrive ? ["Drive"] : []), ...(comCredenciais ? ["credenciais"] : []), ...(veTodos ? ["sugestões"] : [])]
                                                        .join(", ")
                                                        .replace(/, ([^,]*)$/, " e $1");
                                            return (_jsxs("li", { className: "mube:flex mube:flex-wrap mube:items-center mube:gap-x-1 mube:gap-y-2 mube:sm:flex-nowrap mube:sm:gap-3 mube:border-b mube:border-border mube:px-3 mube:py-2.5 mube:transition-colors mube:duration-150 mube:last:border-b-0 mube:hover:bg-muted/60", children: [_jsx("span", { className: "mube:flex mube:size-8 mube:shrink-0 mube:items-center mube:justify-center mube:overflow-hidden mube:rounded-full mube:border mube:border-border mube:bg-muted mube:text-label-sm mube:text-muted-foreground", children: p.fotoUrl ? _jsx("img", { src: p.fotoUrl, alt: "", className: "mube:size-full mube:object-cover" }) : iniciais(nome) }), _jsxs("span", { className: "mube:flex mube:min-w-0 mube:basis-[calc(100%-3rem)] mube:flex-col mube:max-sm:pl-2 mube:sm:flex-1", children: [_jsxs("span", { className: "mube:flex mube:min-w-0 mube:text-label mube:text-foreground", children: [_jsx("span", { className: "mube:truncate", children: nome }), p.id === sessao.utilizador?.id && _jsx("span", { className: "mube:shrink-0 mube:whitespace-pre mube:text-muted-foreground", children: " \u00B7 voc\u00EA" })] }), _jsxs("span", { className: "mube:truncate mube:text-body-xs mube:text-muted-foreground", children: [resumo, p.email && p.nome ? ` · ${p.email}` : ""] })] }), proprios ? (_jsx("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:justify-center", children: _jsx(Interruptor, { ligado: veTodos, aoMudar: () => alternarSugestoes(p.id), rotulo: `Ver os pedidos de todos: ${nome}` }) })) : (_jsx("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-14 mube:justify-center", children: _jsx(Interruptor, { ligado: ligado, aoMudar: () => alternar(p.id), rotulo: `Acesso ao suporte: ${nome}` }) })), _jsx("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-14 mube:justify-center", children: _jsx(Interruptor, { ligado: comADrive, aoMudar: () => alternarExtra(p.id, "drive"), rotulo: `Acesso à Drive: ${nome}`, desligado: !proprios && !ligado }) }), _jsx("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:justify-center", children: _jsx(Interruptor, { ligado: comCredenciais, aoMudar: () => alternarExtra(p.id, "credenciais"), rotulo: `Acesso às credenciais: ${nome}`, desligado: !proprios && !ligado }) }), !proprios && (_jsx("span", { className: "mube:flex mube:min-w-0 mube:grow mube:basis-[28%] mube:sm:flex-none mube:sm:w-[4.5rem] mube:justify-center", children: _jsx(Interruptor, { ligado: veTodos, aoMudar: () => alternarSugestoes(p.id), rotulo: `Acesso às sugestões: ${nome}` }) }))] }, p.id));
                                        }), visiveis.length === 0 && _jsxs("li", { className: "mube:px-3 mube:py-4 mube:text-center mube:text-body-sm mube:text-muted-foreground", children: ["Ningu\u00E9m com \u201C", busca.trim(), "\u201D."] })] }), _jsxs("p", { className: "mube:flex mube:items-start mube:gap-2 mube:text-body-xs mube:text-muted-foreground", children: [_jsx(Icone, { nome: "Bell", tamanho: 14, className: "mube:mt-px" }), proprios
                                            ? "«Todos» e «Nenhum» mudam só quem está na lista (com uma procura, só os encontrados). As credenciais dê só a quem gere os acessos da empresa."
                                            : "«Todos» e «Nenhum» mudam só quem está na lista (com uma procura, só os encontrados). Quem fica sem suporte deixa de receber avisos; os pedidos que já fez continuam com a equipa. As credenciais dê só a quem gere os acessos da empresa."] })] }))] }) }), (mudou || aviso) && dados && (_jsxs("div", { className: "mube:flex mube:shrink-0 mube:items-center mube:justify-end mube:gap-3 mube:border-t mube:border-border mube:bg-card mube:px-4 mube:py-3 mube:animar-entrar", children: [aviso && (_jsx("p", { role: "status", className: `mube:mr-auto mube:text-body-sm ${aviso.tom === "erro" ? "mube:text-destructive" : "mube:text-status-success"}`, children: aviso.texto })), mudou && (_jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: () => {
                                    setEscolhidos(new Map(antes));
                                    setComSugestoes(new Set(sugestoesAntes));
                                }, disabled: aGuardar, children: "Descartar" }), _jsx(Botao, { aCarregar: aGuardar, onClick: guardar, children: "Guardar acessos" })] }))] }))] }));
}
