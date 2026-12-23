"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LinhaComCaixa } from "./chat-extras.js";
import { AvatarDaMube, AvatarDoGrupo } from "./chat-identidade.js";
import { mensagemDoErro, useRecado } from "./chat-recados.js";
import { TEXTOS as L } from "./chat-textos.js";
import { iconeDoGrupo, quadroDosTickets, resumoDosTickets, subtituloDaConversaMube, tituloDaConversaMube } from "./conversas-regras.js";
import { Avatar, Botao, Icone, Janela, Menu, Rodinha, dia } from "./ui.js";
export function InfoDaConversa({ conversa, carregarTickets, aoAbrirTicket, utilizadorId, gestao, onGerir, aoFechar, }) {
    const [tickets, setTickets] = useState(null);
    const [falhou, setFalhou] = useState(false);
    const [quadroAberto, setQuadroAberto] = useState(false);
    const [subJanela, setSubJanela] = useState(false);
    const ler = useCallback(() => carregarTickets()
        .then((t) => {
        setTickets(t);
        setFalhou(false);
    })
        .catch(() => setFalhou(true)), [carregarTickets]);
    useEffect(() => {
        void ler();
    }, [ler]);
    const titulo = tituloDaConversaMube(conversa);
    const criam = useMemo(() => new Set((conversa.permissoes ?? []).map((p) => p.id)), [conversa.permissoes]);
    if (quadroAberto)
        return _jsx(QuadroDeTickets, { titulo: titulo, tickets: tickets ?? [], aoAbrirTicket: aoAbrirTicket, aoFechar: () => setQuadroAberto(false) });
    return (_jsxs(Janela, { titulo: L.info_title, aoFechar: () => !subJanela && aoFechar(), largura: "mube:md:w-[480px]", children: [_jsxs("div", { className: "mube:flex mube:flex-col mube:items-center mube:gap-2 mube:pt-1 mube:text-center", children: [conversa.tipo === "individual" ? _jsx(AvatarDaMube, { nome: titulo, foto: conversa.pessoa_mube?.foto_url, tamanho: 72 }) : _jsx(AvatarDoGrupo, { tamanho: 72, icone: iconeDoGrupo(conversa) }), _jsxs("div", { children: [_jsx("p", { className: "mube:text-h4 mube:text-foreground", children: titulo }), _jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: subtituloDaConversaMube(conversa) })] }), onGerir && (_jsx(Botao, { tamanho: "sm", estilo: "secundario", icone: "Settings", onClick: onGerir, children: L.group_manage }))] }), falhou && !tickets ? (_jsxs("div", { className: "mube:flex mube:items-center mube:justify-between mube:gap-3 mube:rounded-2xl mube:border mube:border-border mube:p-4 mube:text-body-sm", role: "alert", children: [_jsx("span", { className: "mube:text-muted-foreground", children: L.info_tickets_error }), _jsx(Botao, { tamanho: "sm", estilo: "secundario", onClick: () => void ler(), children: L.info_retry })] })) : (_jsxs("button", { type: "button", disabled: !tickets || tickets.length === 0, onClick: () => setQuadroAberto(true), className: "mube:flex mube:w-full mube:items-center mube:gap-3 mube:rounded-2xl mube:border mube:border-border mube:bg-card mube:p-4 mube:text-left mube:transition-colors mube:enabled:hover:bg-muted/60", children: [_jsx("span", { className: "mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-muted mube:text-foreground", children: _jsx(Icone, { nome: "Kanban", tamanho: 20 }) }), _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [_jsx("span", { className: "mube:block mube:text-label-strong mube:text-foreground", children: L.info_tickets }), _jsx("span", { className: "mube:block mube:text-body-xs mube:text-muted-foreground", children: tickets ? resumoDosTickets(tickets) : L.ticket_add_loading })] }), !tickets ? _jsx(Rodinha, {}) : tickets.length > 0 && _jsx(Icone, { nome: "Chevron right", className: "mube:text-muted-foreground" })] })), conversa.tipo !== "individual" && (_jsxs(_Fragment, { children: [_jsx(Pessoas, { titulo: L.info_people, pessoas: conversa.participantes, grupo: titulo, lado: "equipa", criamTickets: criam, utilizadorId: utilizadorId, carregar: gestao?.carregar, onMudar: gestao?.equipa, onPermissao: gestao?.permissao, aoSubJanela: setSubJanela }), _jsx(Pessoas, { titulo: L.info_mube, pessoas: conversa.membros_mube, grupo: titulo, lado: "mube", utilizadorId: utilizadorId, carregar: gestao?.carregar, onMudar: gestao?.mube, aoSubJanela: setSubJanela })] }))] }));
}
function Pessoas({ titulo, pessoas, grupo, lado, criamTickets, utilizadorId, carregar, onMudar, onPermissao, aoSubJanela, }) {
    const avisar = useRecado();
    const [adicionar, setAdicionarEstado] = useState(false);
    const [aRemover, setARemoverEstado] = useState(null);
    const [ocupado, setOcupado] = useState(false);
    // Com uma janela por cima, o Esc fecha só essa.
    const setAdicionar = (v) => {
        setAdicionarEstado(v);
        aoSubJanela(v);
    };
    const setARemover = (p) => {
        setARemoverEstado(p);
        aoSubJanela(p !== null);
    };
    const correr = async (fazer, feito) => {
        setOcupado(true);
        try {
            await fazer();
            avisar(feito);
            return true;
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.people_error), "erro");
            return false;
        }
        finally {
            setOcupado(false);
        }
    };
    if (pessoas.length === 0 && !onMudar)
        return null;
    return (_jsxs("section", { children: [_jsxs("div", { className: "mube:mb-1 mube:flex mube:min-h-8 mube:items-center mube:justify-between mube:gap-2", children: [_jsxs("h3", { className: "mube:text-label-sm mube:text-muted-foreground", children: [titulo, " \u00B7 ", pessoas.length] }), onMudar && carregar && (_jsx(Botao, { tamanho: "sm", estilo: "fantasma", icone: "Plus", onClick: () => setAdicionar(true), disabled: ocupado, children: L.people_add }))] }), _jsx("ul", { className: "mube:flex mube:flex-col mube:divide-y mube:divide-border", children: pessoas.map((p) => {
                    const eu = lado === "equipa" && p.id === utilizadorId;
                    const cria = criamTickets?.has(p.id) ?? false;
                    // Ninguém se tira a si próprio, e o grupo fica sempre com alguém da Mube.
                    const podeTirar = Boolean(onMudar) && !eu && !(lado === "mube" && pessoas.length === 1);
                    const podePermissao = Boolean(onPermissao) && !eu;
                    return (_jsxs("li", { className: "mube:flex mube:min-h-12 mube:items-center mube:gap-3 mube:py-1.5", children: [lado === "mube" ? _jsx(AvatarDaMube, { nome: p.nome, foto: p.foto_url, tamanho: 32 }) : _jsx(Avatar, { nome: p.nome, foto: p.foto_url, tamanho: 32 }), _jsxs("span", { className: "mube:flex mube:min-w-0 mube:flex-1 mube:text-body-sm mube:text-foreground", children: [_jsx("span", { className: "mube:truncate", children: p.nome }), eu && _jsxs("span", { className: "mube:shrink-0 mube:whitespace-pre mube:text-muted-foreground", children: [" (", L.people_me, ")"] })] }), cria && _jsx("span", { className: "mube:shrink-0 mube:text-body-xs mube:text-muted-foreground", children: L.info_creates_tickets }), !ocupado && (_jsx(Menu, { rotulo: `${L.people_options} ${p.nome}`, itens: [
                                    podePermissao && {
                                        icone: "Kanban",
                                        rotulo: cria ? L.people_permission_remove : L.people_permission_give,
                                        aoEscolher: () => void correr(() => onPermissao(p.id, !cria), cria ? L.people_permission_off : L.people_permission_on),
                                    },
                                    podeTirar && { icone: "Minus", rotulo: L.people_remove, perigo: true, aoEscolher: () => setARemover(p) },
                                ] })), ocupado && _jsx(Rodinha, {})] }, p.id));
                }) }), adicionar && onMudar && carregar && (_jsx(AdicionarPessoas, { grupo: grupo, lado: lado, jaEstao: pessoas, carregar: carregar, aoFechar: () => setAdicionar(false), onAdicionar: (ids) => correr(() => onMudar([...pessoas.map((p) => p.id), ...ids]), ids.length === 1 ? L.people_added_one : L.people_added_many) })), aRemover && onMudar && (_jsx(Janela, { titulo: `${L.people_remove_title} ${aRemover.nome}?`, descricao: `${L.people_remove_hint} «${grupo}».`, largura: "mube:md:w-[420px]", aoFechar: () => !ocupado && setARemover(null), rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: () => setARemover(null), disabled: ocupado, children: L.cancel }), _jsx(Botao, { "data-principal": true, estilo: "destrutivo", aCarregar: ocupado, onClick: () => void correr(() => onMudar(pessoas.filter((p) => p.id !== aRemover.id).map((p) => p.id)), L.people_removed).then((ok) => ok && setARemover(null)), children: L.people_remove })] }) }))] }));
}
/** Escolher quem entra, com pesquisa: só quem ainda não está. */
function AdicionarPessoas({ grupo, lado, jaEstao, carregar, onAdicionar, aoFechar, }) {
    const [lista, setLista] = useState(null);
    const [falhou, setFalhou] = useState(false);
    const [escolhidos, setEscolhidos] = useState(new Set());
    const [procura, setProcura] = useState("");
    const [aGravar, setAGravar] = useState(false);
    useEffect(() => {
        let vivo = true;
        carregar()
            .then((g) => vivo && setLista(lado === "mube" ? g.membros_mube : g.equipa))
            .catch(() => vivo && setFalhou(true));
        return () => {
            vivo = false;
        };
    }, [carregar, lado]);
    const estao = new Set(jaEstao.map((p) => p.id));
    const termo = sem(procura);
    const disponiveis = (lista ?? []).filter((p) => !estao.has(p.id) && (!termo || sem(p.nome).includes(termo)));
    const alternar = (id, v) => setEscolhidos((antes) => {
        const n = new Set(antes);
        if (v)
            n.add(id);
        else
            n.delete(id);
        return n;
    });
    return (_jsx(Janela, { titulo: L.people_add_title, descricao: `${lado === "mube" ? L.people_add_mube_hint : L.people_add_team_hint} «${grupo}».`, aoFechar: () => !aGravar && aoFechar(), rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: aoFechar, disabled: aGravar, children: L.cancel }), _jsxs(Botao, { "data-principal": true, aCarregar: aGravar, disabled: escolhidos.size === 0, onClick: async () => {
                        setAGravar(true);
                        const ok = await onAdicionar([...escolhidos]);
                        setAGravar(false);
                        if (ok)
                            aoFechar();
                    }, children: [L.people_add, escolhidos.size > 0 ? ` (${escolhidos.size})` : ""] })] }), children: falhou ? (_jsx("p", { className: "mube:py-6 mube:text-center mube:text-body-sm mube:text-muted-foreground", children: L.group_load_error })) : !lista ? (_jsx("div", { className: "mube:flex mube:justify-center mube:py-10", children: _jsx(Rodinha, {}) })) : (_jsxs(_Fragment, { children: [_jsx("input", { "data-foco": true, value: procura, onChange: (e) => setProcura(e.target.value), placeholder: L.list_search, className: "mube:h-9 mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" }), _jsx("div", { className: "mube:-mx-1.5 mube:max-h-80 mube:overflow-y-auto", children: disponiveis.length === 0 ? (_jsx("p", { className: "mube:px-2 mube:py-6 mube:text-center mube:text-body-xs mube:text-muted-foreground", children: L.list_empty })) : (disponiveis.map((p) => _jsx(LinhaComCaixa, { nome: p.nome, foto: p.foto_url, marcada: escolhidos.has(p.id), desligada: aGravar, aoMudar: (v) => alternar(p.id, v) }, p.id))) })] })) }));
}
const sem = (t) => t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
/** O quadro dos tickets de uma conversa: quatro fases lado a lado; no telemóvel passa-se para o lado. */
function QuadroDeTickets({ titulo, tickets, aoAbrirTicket, aoFechar }) {
    return (_jsx(Janela, { titulo: L.board_title, descricao: `${titulo} · ${resumoDosTickets(tickets)}`, aoFechar: aoFechar, largura: "mube:md:w-[min(1080px,94vw)]", children: _jsx("div", { className: "mube:-mx-5 mube:flex mube:snap-x mube:snap-mandatory mube:gap-3 mube:overflow-x-auto mube:px-5 mube:pb-2 mube:md:mx-0 mube:md:grid mube:md:snap-none mube:md:grid-cols-4 mube:md:overflow-visible mube:md:px-0", children: quadroDosTickets(tickets).map((coluna) => (_jsxs("section", { "aria-label": coluna.rotulo, className: "mube:w-[82%] mube:shrink-0 mube:snap-start mube:rounded-2xl mube:bg-muted/50 mube:p-2.5 mube:md:w-auto mube:md:min-w-0", children: [_jsxs("h3", { className: "mube:mb-2 mube:flex mube:items-center mube:justify-between mube:px-1 mube:text-label-sm mube:text-foreground", children: [coluna.rotulo, _jsx("span", { className: "mube:text-muted-foreground mube:tabular-nums", children: coluna.tickets.length })] }), coluna.tickets.length === 0 ? (_jsx("p", { className: "mube:px-1 mube:pb-1 mube:text-body-xs mube:text-muted-foreground", children: L.board_empty })) : (_jsx("ul", { className: "mube:flex mube:flex-col mube:gap-2", children: coluna.tickets.map((t) => (_jsx("li", { children: _jsx(CartaoDoTicket, { ticket: t, aoAbrir: aoAbrirTicket }) }, t.numero))) }))] }, coluna.chave))) }) }));
}
function CartaoDoTicket({ ticket: t, aoAbrir }) {
    const fechado = t.estado === "concluida" || t.estado === "descartada";
    const classe = `mube:block mube:w-full mube:rounded-xl mube:border mube:border-border mube:bg-card mube:p-3 mube:text-left mube:shadow-crisp-1 ${aoAbrir ? "mube:transition-shadow mube:hover:shadow-soft-2" : ""}`;
    const conteudo = (_jsxs(_Fragment, { children: [_jsxs("span", { className: "mube:flex mube:items-center mube:justify-between mube:gap-2 mube:text-body-xs mube:text-muted-foreground", children: [_jsx("span", { className: "mube:font-mono", children: t.codigo }), _jsx("span", { className: `mube:truncate ${t.estado === "concluida" ? "mube:text-state-concluida-fg" : ""}`, children: t.estado_rotulo })] }), _jsx("span", { className: "mube:mt-1 mube:line-clamp-3 mube:block mube:text-body-sm mube:text-foreground", children: t.titulo }), !fechado && (t.prioridade || t.prazo) && (_jsxs("span", { className: "mube:mt-2 mube:flex mube:flex-wrap mube:gap-x-3 mube:text-body-xs mube:text-muted-foreground", children: [t.prioridade && _jsx("span", { children: t.prioridade.rotulo }), t.prazo && (_jsxs("span", { children: [L.board_due, " ", dia(t.prazo)] }))] }))] }));
    return aoAbrir ? (_jsx("button", { type: "button", onClick: () => aoAbrir(t.numero), className: classe, children: conteudo })) : (_jsx("div", { className: classe, children: conteudo }));
}
