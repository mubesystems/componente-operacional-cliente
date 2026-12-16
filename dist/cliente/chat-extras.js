"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { mensagemDoErro, useRecado } from "./chat-recados.js";
import { TEXTOS as L } from "./chat-textos.js";
import { horaNaLista, motivoValido, pesquisaValida, pessoasDoGrupo, textoCorrido, tituloDaConversaMube, tituloDoGrupoValido, tomDoTicket } from "./conversas-regras.js";
import { Markdown } from "./markdown.js";
import { Avatar, Botao, Caixa, Flutuante, Icone, Janela, Rodinha } from "./ui.js";
/**
 * As peças do ecrã das conversas que vieram da v0.10.0 (avisos dos tickets,
 * sugestão da IA, fixadas, decisões, pesquisa, grupos da gestão). Tudo passa
 * pelos hooks do pacote; a plataforma volta a conferir cada permissão.
 */
// ─── O selo de um ticket ─────────────────────────────────────────────────────
const TOM_DO_SELO = {
    resolvido: "mube:border-transparent mube:bg-state-concluida-bg mube:text-state-concluida-fg",
    encerrado: "mube:border-border mube:bg-muted mube:text-muted-foreground",
    aberto: "mube:border-border mube:bg-card mube:text-foreground",
};
/** «INF-26 · Correção»; verde quando concluído. Abre o ticket a quem o pode ver. */
export function SeloDoTicket({ ticket, aoAbrir, titulo }) {
    const tom = tomDoTicket(ticket);
    const classe = `mube:inline-flex mube:max-w-full mube:items-center mube:gap-1 mube:rounded-full mube:border mube:px-2 mube:py-0.5 mube:text-body-xs mube:font-medium ${TOM_DO_SELO[tom]}`;
    const conteudo = (_jsxs(_Fragment, { children: [_jsx(Icone, { nome: tom === "resolvido" ? "Check circle" : "Kanban", tamanho: 12 }), _jsx("span", { className: "mube:font-mono", children: ticket.codigo }), _jsxs("span", { className: `mube:truncate ${tom === "aberto" ? "mube:text-muted-foreground" : ""}`, children: ["\u00B7 ", ticket.estado_rotulo] })] }));
    return aoAbrir ? (_jsx("button", { type: "button", onClick: () => aoAbrir(ticket.numero), className: `${classe} mube:transition-opacity mube:hover:opacity-80`, title: titulo ?? ticket.titulo, children: conteudo })) : (_jsx("span", { className: classe, title: titulo ?? ticket.titulo, children: conteudo }));
}
// ─── Aviso do sistema (ticket pronto para validar, concluído, encerrado) ─────
/**
 * Ao centro, sem autor: o texto da Mube e o selo do ticket com o estado de agora.
 * Com o ticket à espera do aceite, quem relatou (ou tem a permissão dos tickets)
 * responde «Está resolvido» ou «Ainda não está» (com o motivo).
 */
export function AvisoDoTicket({ mensagem: m, podeResponder, aoAbrirTicket, onAceitar, onRecusar, }) {
    const avisar = useRecado();
    const [aTratar, setATratar] = useState(null);
    const [aEscrever, setAEscrever] = useState(false);
    const [motivo, setMotivo] = useState("");
    const ticket = m.ticket ?? null;
    const aceitar = async () => {
        if (!ticket)
            return;
        setATratar("aceitar");
        try {
            await onAceitar(ticket.numero);
            avisar(L.notice_accepted);
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.notice_accept_error), "erro");
        }
        finally {
            setATratar(null);
        }
    };
    const recusar = async () => {
        if (!ticket || !motivoValido(motivo))
            return;
        setATratar("recusar");
        try {
            await onRecusar(ticket.numero, motivo.trim());
            avisar(L.notice_refused);
            setAEscrever(false);
            setMotivo("");
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.notice_refuse_error), "erro");
        }
        finally {
            setATratar(null);
        }
    };
    return (_jsxs("div", { className: "mube:flex mube:justify-center mube:py-1", role: "note", children: [_jsxs("div", { className: "mube:w-full mube:max-w-md mube:rounded-2xl mube:border mube:border-border mube:bg-muted/40 mube:px-4 mube:py-3 mube:text-center", children: [m.corpo && _jsx(Markdown, { texto: m.corpo }), _jsxs("div", { className: "mube:mt-2 mube:flex mube:flex-wrap mube:items-center mube:justify-center mube:gap-2", children: [ticket && _jsx(SeloDoTicket, { ticket: ticket, aoAbrir: aoAbrirTicket }), _jsx("span", { className: "mube:text-body-xs mube:text-muted-foreground", children: horaNaLista(m.criada_em) })] }), podeResponder && ticket && (_jsxs("div", { className: "mube:mt-3 mube:flex mube:flex-wrap mube:justify-center mube:gap-2", children: [_jsx(Botao, { tamanho: "sm", icone: "Check circle", aCarregar: aTratar === "aceitar", disabled: aTratar !== null, onClick: () => void aceitar(), children: L.notice_accept }), _jsx(Botao, { tamanho: "sm", estilo: "secundario", icone: "Desfazer", disabled: aTratar !== null, onClick: () => setAEscrever(true), children: L.notice_refuse })] }))] }), aEscrever && (_jsx(Janela, { titulo: L.notice_refuse_title, descricao: `${ticket ? `${ticket.codigo} · ${ticket.titulo}. ` : ""}${L.notice_refuse_hint}`, aoFechar: () => aTratar === null && setAEscrever(false), rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: () => setAEscrever(false), disabled: aTratar !== null, children: L.cancel }), _jsx(Botao, { "data-principal": true, aCarregar: aTratar === "recusar", disabled: aTratar !== null || !motivoValido(motivo), onClick: () => void recusar(), children: L.notice_refuse_send })] }), children: _jsx("textarea", { "data-foco": true, value: motivo, onChange: (e) => setMotivo(e.target.value), placeholder: L.notice_refuse_placeholder, rows: 4, disabled: aTratar !== null, className: "mube:w-full mube:resize-none mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:py-2 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" }) }))] }));
}
// ─── Marcas no balão (fixada, decisão) ───────────────────────────────────────
export function MarcasDoDestaque({ mensagem: m, minha }) {
    const fixada = m.destaques?.fixada;
    const decisao = m.destaques?.decisao;
    if (!fixada && !decisao)
        return null;
    return (_jsxs("div", { className: `mube:mt-1 mube:flex mube:flex-wrap mube:gap-1 ${minha ? "mube:justify-end" : ""}`, children: [fixada && (_jsxs("span", { className: "mube:inline-flex mube:items-center mube:gap-1 mube:rounded-full mube:border mube:border-border mube:bg-card mube:px-2 mube:py-0.5 mube:text-body-xs mube:text-muted-foreground", title: `${L.pinned} · ${fixada.por}`, children: [_jsx(Icone, { nome: "Pin", tamanho: 12 }), L.pinned_badge] })), decisao && (_jsxs("span", { className: "mube:inline-flex mube:items-center mube:gap-1 mube:rounded-full mube:border mube:border-banner-info-border mube:bg-banner-info-bg mube:px-2 mube:py-0.5 mube:text-body-xs mube:font-medium mube:text-banner-info-fg", title: `${L.decision_badge} · ${L.marked_by} ${decisao.por}`, children: [_jsx(Icone, { nome: "Verified", tamanho: 12 }), L.decision_badge] }))] }));
}
// ─── Faixa das fixadas (por baixo do cabeçalho) ──────────────────────────────
/** Como no WhatsApp: uma fixada de cada vez; tocar leva a ela e passa à seguinte. */
export function FaixaDasFixadas({ fixadas, onIr }) {
    const [indice, setIndice] = useState(0);
    if (fixadas.length === 0)
        return null;
    const i = indice % fixadas.length;
    const atual = fixadas[i];
    return (_jsxs("button", { type: "button", onClick: () => {
            onIr(atual.id);
            setIndice(i + 1);
        }, className: "mube:flex mube:w-full mube:shrink-0 mube:items-center mube:gap-2.5 mube:border-b mube:border-border mube:bg-card mube:px-4 mube:py-2 mube:text-left mube:transition-colors mube:hover:bg-muted/50", title: fixadas.length > 1 ? `${fixadas.length} ${L.pinned_many}` : L.pinned, children: [fixadas.length > 1 && (_jsx("span", { className: "mube:flex mube:shrink-0 mube:flex-col mube:gap-0.5", "aria-hidden": true, children: fixadas.map((f, j) => (_jsx("span", { className: `mube:h-2 mube:w-0.5 mube:rounded-full ${j === i ? "mube:bg-primary" : "mube:bg-muted-foreground/30"}` }, f.id))) })), _jsx(Icone, { nome: "Pin", tamanho: 14, className: "mube:text-primary" }), _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [_jsxs("span", { className: "mube:block mube:text-body-xs mube:font-medium mube:text-primary", children: [L.pinned, fixadas.length > 1 && ` ${i + 1}/${fixadas.length}`] }), _jsxs("span", { className: "mube:block mube:truncate mube:text-body-xs mube:text-muted-foreground", children: [_jsxs("span", { className: "mube:font-medium mube:text-foreground", children: [atual.autor.nome, ": "] }), textoCorrido(atual)] })] })] }));
}
/**
 * Pede a sugestão (título, impacto, tickets parecidos) 700 ms depois de a
 * escolha parar. Sem IA (ou com erro) dá null e o formulário segue como antes.
 */
export function useSugestaoDoTicket(ids, ativo, sugerir) {
    const chave = ids.join(",");
    const [resultado, setResultado] = useState(null);
    useEffect(() => {
        if (!ativo || !chave)
            return;
        let vivo = true;
        const t = setTimeout(() => {
            sugerir(chave.split(","))
                .then((s) => vivo && setResultado({ chave, sugestao: s }))
                .catch(() => vivo && setResultado({ chave, sugestao: null }));
        }, 700);
        return () => {
            vivo = false;
            clearTimeout(t);
        };
    }, [ativo, chave, sugerir]);
    const atual = resultado?.chave === chave ? resultado : null;
    return { sugestao: atual?.sugestao ?? null, aPreparar: ativo && Boolean(chave) && !atual };
}
/** «Parece o INF-22» com «Acrescentar ao INF-22», por cima do impacto. */
export function SemelhantesDaSugestao({ semelhantes, aTratar, onAcrescentar, }) {
    if (!semelhantes.length)
        return null;
    return (_jsx("div", { className: "mube:flex mube:flex-col mube:gap-1.5 mube:rounded-xl mube:border mube:border-banner-warning-border mube:bg-banner-warning-bg mube:p-2.5", children: semelhantes.map((s) => (_jsxs("div", { className: "mube:flex mube:items-center mube:gap-2 mube:text-body-xs mube:text-banner-warning-fg", children: [_jsx(Icone, { nome: "Sparkle", tamanho: 14 }), _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [L.suggestion_similar, " ", _jsx("span", { className: "mube:font-mono mube:font-medium", children: s.codigo }), _jsxs("span", { className: "mube:opacity-80", children: [" ", "\u00B7 ", s.titulo, " \u00B7 ", s.estado_rotulo] })] }), _jsxs(Botao, { tamanho: "sm", estilo: "secundario", disabled: aTratar, onClick: () => onAcrescentar(s), children: [L.suggestion_add_to, " ", s.codigo] })] }, s.numero))) }));
}
// ─── Linhas de pessoas com caixa (decisores, grupos, permissões) ─────────────
export function LinhaComCaixa({ nome, foto, marcada, desligada, aoMudar, extra, aMudar, }) {
    return (_jsxs("label", { className: `mube:flex mube:items-center mube:gap-2.5 mube:rounded-lg mube:px-1.5 mube:py-1.5 ${desligada ? "mube:opacity-70" : "mube:cursor-pointer mube:hover:bg-muted"}`, children: [_jsx(Caixa, { marcada: marcada, desligada: desligada, aoMudar: aoMudar }), _jsx(Avatar, { nome: nome, foto: foto, tamanho: 24 }), _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [_jsx("span", { className: "mube:block mube:truncate mube:text-body-sm mube:text-foreground", children: nome }), extra && _jsx("span", { className: "mube:block mube:truncate mube:text-body-xs mube:text-muted-foreground", children: extra })] }), aMudar && _jsx(Rodinha, {})] }));
}
/** O botão redondo do cabeçalho que abre um painel (permissões, decisores). */
export function BotaoDoCabecalho({ icone, rotulo, alternar, aberto }) {
    return (_jsx("button", { type: "button", onClick: alternar, "aria-label": rotulo, title: rotulo, "aria-expanded": aberto, className: `mube:flex mube:size-8 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:transition-colors mube:hover:bg-muted mube:hover:text-foreground ${aberto ? "mube:bg-muted mube:text-foreground" : ""}`, children: _jsx(Icone, { nome: icone }) }));
}
// ─── Decisores (no cabeçalho do grupo geral, só a gestão) ────────────────────
export function DecisoresDoGeral({ carregar, onMarcar, utilizadorId }) {
    return (_jsx(Flutuante, { className: "mube:w-72 mube:p-3", gatilho: (p) => _jsx(BotaoDoCabecalho, { icone: "User check", rotulo: L.deciders_title, ...p }), children: _jsx(PainelDosDecisores, { carregar: carregar, onMarcar: onMarcar, utilizadorId: utilizadorId }) }));
}
function PainelDosDecisores({ carregar, onMarcar, utilizadorId }) {
    const avisar = useRecado();
    const [gestao, setGestao] = useState(null);
    const [falhou, setFalhou] = useState(false);
    const [aMudar, setAMudar] = useState(null);
    useEffect(() => {
        let vivo = true;
        carregar()
            .then((g) => vivo && setGestao(g))
            .catch(() => vivo && setFalhou(true));
        return () => {
            vivo = false;
        };
    }, [carregar]);
    const mudar = async (id, decisor) => {
        setAMudar(id);
        try {
            await onMarcar(id, decisor);
            setGestao((g) => (g ? { ...g, equipa: g.equipa.map((p) => (p.id === id ? { ...p, decisor } : p)) } : g));
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.deciders_error), "erro");
        }
        finally {
            setAMudar(null);
        }
    };
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: "mube:text-label-strong mube:text-foreground", children: L.deciders_title }), _jsx("p", { className: "mube:mt-0.5 mube:mb-2 mube:text-body-xs mube:text-muted-foreground", children: L.deciders_hint }), falhou ? (_jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.group_load_error })) : !gestao ? (_jsx("div", { className: "mube:flex mube:justify-center mube:py-3", children: _jsx(Rodinha, {}) })) : (_jsx("div", { className: "mube:-mx-1.5", children: gestao.equipa.map((p) => (_jsx(LinhaComCaixa, { nome: p.nome, foto: p.foto_url, marcada: p.decisor, desligada: aMudar !== null || p.id === utilizadorId, aoMudar: (v) => void mudar(p.id, v), aMudar: aMudar === p.id }, p.id))) }))] }));
}
// ─── Criar / gerir um grupo (TaskForce) da gestão ────────────────────────────
/** O nome, as pessoas da equipa e os da Mube. Ao criar, quem cria entra sempre; ao gerir, também se arquiva. */
export function GrupoDaMube({ conversa, utilizadorId, carregar, onCriar, onMudar, onArquivar, onCriado, aoFechar, }) {
    const avisar = useRecado();
    const [gestao, setGestao] = useState(null);
    const [falhou, setFalhou] = useState(false);
    const [titulo, setTitulo] = useState(null);
    const [clientes, setClientes] = useState(null);
    const [mube, setMube] = useState(null);
    const [aGravar, setAGravar] = useState(false);
    const [aConfirmarArquivo, setAConfirmarArquivo] = useState(false);
    useEffect(() => {
        let vivo = true;
        carregar()
            .then((g) => vivo && setGestao(g))
            .catch(() => vivo && setFalhou(true));
        return () => {
            vivo = false;
        };
    }, [carregar]);
    const tituloAtual = titulo ?? (conversa ? tituloDaConversaMube(conversa) : "");
    const clientesAtuais = clientes ?? (conversa ? conversa.participantes.map((p) => p.id) : []);
    const mubeAtuais = mube ?? (conversa ? conversa.membros_mube.map((p) => p.id) : []);
    const alternar = (lista, id, ligar) => (ligar ? [...new Set([...lista, id])] : lista.filter((x) => x !== id));
    const fechar = () => !aGravar && aoFechar();
    const gravar = async () => {
        if (!tituloDoGrupoValido(tituloAtual) || aGravar)
            return;
        setAGravar(true);
        try {
            const pessoas = pessoasDoGrupo(clientesAtuais, utilizadorId);
            if (conversa) {
                await onMudar(conversa.id, {
                    ...(titulo !== null ? { titulo: tituloAtual.trim() } : {}),
                    ...(clientes !== null ? { clientes: pessoas } : {}),
                    ...(mube !== null ? { mube: mubeAtuais } : {}),
                });
                avisar(L.group_saved);
            }
            else {
                const nova = await onCriar({ titulo: tituloAtual.trim(), clientes: pessoas, ...(mubeAtuais.length ? { mube: mubeAtuais } : {}) });
                avisar(L.group_created);
                onCriado?.(nova);
            }
            setAGravar(false);
            aoFechar();
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.group_error), "erro");
            setAGravar(false);
        }
    };
    const arquivar = async () => {
        if (!conversa)
            return;
        setAGravar(true);
        try {
            await onArquivar(conversa.id);
            avisar(L.group_archived);
            setAGravar(false);
            aoFechar();
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.group_error), "erro");
            setAGravar(false);
        }
    };
    const semAlteracoes = Boolean(conversa) && titulo === null && clientes === null && mube === null;
    if (aConfirmarArquivo)
        return (_jsx(Janela, { titulo: L.group_archive_title, descricao: L.group_archive_confirm, aoFechar: () => !aGravar && setAConfirmarArquivo(false), largura: "mube:md:w-[420px]", rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: () => setAConfirmarArquivo(false), disabled: aGravar, children: L.cancel }), _jsx(Botao, { "data-principal": true, estilo: "destrutivo", icone: "Arquivar", aCarregar: aGravar, onClick: () => void arquivar(), children: L.group_archive })] }) }));
    return (_jsxs(Janela, { titulo: conversa ? L.group_manage : L.group_new, descricao: conversa ? tituloDaConversaMube(conversa) : undefined, aoFechar: fechar, rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: fechar, disabled: aGravar, children: L.cancel }), _jsx(Botao, { "data-principal": true, icone: conversa ? undefined : "Plus", aCarregar: aGravar, disabled: !tituloDoGrupoValido(tituloAtual) || !gestao || semAlteracoes, onClick: () => void gravar(), children: conversa ? L.group_save : L.group_create })] }), children: [_jsxs("label", { className: "mube:flex mube:flex-col mube:gap-1.5", children: [_jsx("span", { className: "mube:text-label-sm mube:text-foreground", children: L.group_name }), _jsx("input", { "data-foco": conversa ? undefined : true, value: tituloAtual, onChange: (e) => setTitulo(e.target.value), placeholder: L.group_name_placeholder, maxLength: 80, disabled: aGravar, className: "mube:h-10 mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" })] }), falhou ? (_jsx("p", { className: "mube:text-body-sm mube:text-muted-foreground", children: L.group_load_error })) : !gestao ? (_jsx("div", { className: "mube:flex mube:justify-center mube:py-6", children: _jsx(Rodinha, {}) })) : (_jsxs(_Fragment, { children: [_jsxs("section", { className: "mube:flex mube:flex-col mube:gap-1", children: [_jsx("p", { className: "mube:text-label-sm mube:text-foreground", children: L.group_people }), _jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.group_people_hint }), _jsx("div", { className: "mube:-mx-1.5 mube:max-h-72 mube:overflow-y-auto", children: gestao.equipa.map((p) => {
                                    const eu = p.id === utilizadorId;
                                    return _jsx(LinhaComCaixa, { nome: p.nome, foto: p.foto_url, marcada: eu || clientesAtuais.includes(p.id), desligada: eu || aGravar, aoMudar: (v) => setClientes(alternar(clientesAtuais, p.id, v)) }, p.id);
                                }) })] }), gestao.membros_mube.length > 0 && (_jsxs("section", { className: "mube:flex mube:flex-col mube:gap-1", children: [_jsx("p", { className: "mube:text-label-sm mube:text-foreground", children: L.group_mube }), _jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.group_mube_hint }), _jsx("div", { className: "mube:-mx-1.5", children: gestao.membros_mube.map((p) => (_jsx(LinhaComCaixa, { nome: p.nome, foto: p.foto_url, marcada: mubeAtuais.includes(p.id), desligada: aGravar, aoMudar: (v) => setMube(alternar(mubeAtuais, p.id, v)) }, p.id))) })] })), conversa && (_jsx("div", { children: _jsx(Botao, { tamanho: "sm", estilo: "fantasma", icone: "Arquivar", className: "mube:text-destructive", onClick: () => setAConfirmarArquivo(true), disabled: aGravar, children: L.group_archive }) }))] }))] }));
}
// ─── Procurar e Decisões (na lista das conversas) ────────────────────────────
function LinhaEncontrada({ item, onAbrir }) {
    return (_jsxs("button", { type: "button", onClick: () => onAbrir(item.conversa.id, item.mensagem.id), className: "mube:flex mube:w-full mube:flex-col mube:gap-0.5 mube:rounded-lg mube:px-2 mube:py-1.5 mube:text-left mube:hover:bg-muted", children: [_jsxs("span", { className: "mube:flex mube:items-baseline mube:justify-between mube:gap-2", children: [_jsx("span", { className: "mube:truncate mube:text-label-sm mube:text-foreground", children: tituloDaConversaMube(item.conversa) }), _jsx("span", { className: "mube:shrink-0 mube:text-body-xs mube:text-muted-foreground", children: horaNaLista(item.marcada_em ?? item.mensagem.criada_em) })] }), _jsxs("span", { className: "mube:line-clamp-2 mube:text-body-xs mube:text-muted-foreground", children: [_jsxs("span", { className: "mube:text-foreground", children: [item.mensagem.autor.nome, ": "] }), textoCorrido(item.mensagem, 180)] }), item.marcada_em && item.mensagem.destaques?.decisao && (_jsxs("span", { className: "mube:text-body-xs mube:text-muted-foreground", children: [L.marked_by, " ", item.mensagem.destaques.decisao.por] }))] }));
}
/** A lupa ao lado da pesquisa: procurar nas mensagens das conversas com a Mube, e as Decisões de todas. */
export function ProcurarNasConversas({ pesquisar, decisoes, onAbrir, }) {
    return (_jsx(Flutuante, { className: "mube:w-80 mube:p-2", gatilho: (p) => _jsx(BotaoDoCabecalho, { icone: "Search", rotulo: L.search, ...p }), children: (fechar) => (_jsx(PainelDaPesquisa, { pesquisar: pesquisar, decisoes: decisoes, onAbrir: (c, m) => {
                fechar();
                onAbrir(c, m);
            } })) }));
}
function PainelDaPesquisa({ pesquisar, decisoes, onAbrir, }) {
    const [separador, setSeparador] = useState("procurar");
    const [q, setQ] = useState("");
    const [achados, setAchados] = useState(null);
    const [lista, setLista] = useState(null);
    const termo = q.trim();
    useEffect(() => {
        if (!pesquisaValida(termo))
            return;
        let vivo = true;
        const t = setTimeout(() => {
            pesquisar(termo)
                .then((r) => vivo && setAchados({ q: termo, lista: r }))
                .catch(() => vivo && setAchados({ q: termo, lista: null }));
        }, 300);
        return () => {
            vivo = false;
            clearTimeout(t);
        };
    }, [termo, pesquisar]);
    useEffect(() => {
        if (separador !== "decisoes")
            return;
        let vivo = true;
        decisoes()
            .then((r) => vivo && setLista(r))
            .catch(() => vivo && setLista("erro"));
        return () => {
            vivo = false;
        };
    }, [separador, decisoes]);
    const resultado = achados?.q === termo ? achados : null;
    const nota = (t) => _jsx("p", { className: "mube:px-2 mube:py-3 mube:text-body-xs mube:text-muted-foreground", children: t });
    const aCarregar = (_jsx("div", { className: "mube:flex mube:justify-center mube:py-4", children: _jsx(Rodinha, {}) }));
    const separadorBotao = (valor, rotulo, icone) => (_jsxs("button", { type: "button", role: "tab", "aria-selected": separador === valor, onClick: () => setSeparador(valor), className: `mube:flex mube:flex-1 mube:items-center mube:justify-center mube:gap-1.5 mube:rounded-full mube:px-3 mube:py-1.5 mube:text-label-sm mube:transition-colors ${separador === valor ? "mube:bg-card mube:text-foreground mube:shadow-crisp-1" : "mube:text-muted-foreground mube:hover:text-foreground"}`, children: [_jsx(Icone, { nome: icone, tamanho: 14 }), rotulo] }));
    return (_jsxs("div", { className: "mube:flex mube:flex-col mube:gap-2", children: [_jsxs("div", { role: "tablist", className: "mube:flex mube:gap-1 mube:rounded-full mube:bg-muted mube:p-1", children: [separadorBotao("procurar", "Procurar", "Search"), separadorBotao("decisoes", L.decisions, "Verified")] }), separador === "procurar" ? (_jsxs(_Fragment, { children: [_jsx("input", { "data-foco": true, value: q, onChange: (e) => setQ(e.target.value), placeholder: L.search_placeholder, className: "mube:h-9 mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" }), _jsx("div", { className: "mube:max-h-80 mube:overflow-y-auto", children: !pesquisaValida(termo)
                            ? nota(L.search_short)
                            : !resultado
                                ? aCarregar
                                : !resultado.lista
                                    ? nota(L.search_error)
                                    : resultado.lista.length === 0
                                        ? nota(L.search_empty)
                                        : resultado.lista.map((r) => _jsx(LinhaEncontrada, { item: r, onAbrir: onAbrir }, r.mensagem.id)) })] })) : (_jsx("div", { className: "mube:max-h-96 mube:overflow-y-auto", children: lista === "erro" ? nota(L.decisions_error) : !lista ? aCarregar : lista.length === 0 ? nota(L.decisions_empty) : lista.map((r) => _jsx(LinhaEncontrada, { item: r, onAbrir: onAbrir }, r.mensagem.id)) }))] }));
}
