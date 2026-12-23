"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AvisoDoTicket, BotaoDoCabecalho, DecisoresDoGeral, FaixaDasFixadas, GrupoDaMube, LinhaComCaixa, MarcasDoDestaque, ProcurarNasConversas, SeloDoTicket, SemelhantesDaSugestao, useSugestaoDoTicket } from "./chat-extras.js";
import { AvatarDaMube, AvatarDoGrupo, EtiquetaMube } from "./chat-identidade.js";
import { InfoDaConversa } from "./chat-info.js";
import { ReportarNaConversa } from "./chat-reportar.js";
import { mensagemDoErro, Recados, useRecado } from "./chat-recados.js";
import { TEXTOS as L } from "./chat-textos.js";
import { BotaoComoFunciona } from "./chat-tutorial.js";
import { ProvedorDoSuporte, useEscuro, useMotor, useNoNavegador } from "./componente.js";
import { aceitaMensagens, agruparFio, eDecisao, eMinha, estaFixada, fixadasPorOrdem, horaDe, horaNaLista, iconeDoGrupo, imagensDoColar, IMPACTOS_DO_TICKET, inserirMencao, mencaoEmCurso, mencoesNoTexto, mensagensDaSelecao, pessoasDaConversaParaMencionar, pessoasDaPermissao, pessoasParaMencionar, podeCriarTicketsNaConversa, podeDesligarDoTicket, podeDestacar, podeEntrarNoTicket, podeGerirOGrupo, podeGerirPermissoes, podeResponderAoAviso, porLerDaConversaMube, previaDaConversaMube, rotuloDoDia, subtituloDaConversaMube, tituloDaConversaMube, tomDoTicket, } from "./conversas-regras.js";
import { recarregarConversasMube, useConversasMube, useMensagensMube } from "./conversas.js";
import { Ficheiro } from "./ficheiros.js";
import { Markdown } from "./markdown.js";
import { Anexos } from "./multimedia.js";
import { GravadorDeAudio } from "./relato.js";
import { DetalheDoTicket } from "./tickets.js";
import { Avatar, Botao, Caixa, Esqueleto, Flutuante, Icone, Janela, Menu, Rodinha, Vazio } from "./ui.js";
/**
 * O ecrã das conversas com a Mube (v0.14.0; antes era desenhado por cada
 * software): a lista (o grupo geral, as TaskForces e os membros da Mube) e a
 * conversa ao lado; no telemóvel a conversa entra por cima. Tudo passa pelos
 * hooks do pacote → a parte servidor → a plataforma, que volta a conferir cada
 * permissão. O tempo real fica com o software (`recarregarConversasMube`).
 *
 *   <ConversasMube className="h-full" />
 *
 * v0.19.0: um ticket (o selo, o menu da mensagem, o aviso, o quadro) abre numa
 * folha por cima das conversas, sem sair delas. Com `ticketNaFolha={false}`,
 * volta a ser o software a abri-lo, pelo `aoAbrirTicket`.
 */
export function ConversasMube({ base = "/api/mube", tema = "auto", className = "", aoAbrirTicket, novoGrupoDaEquipa, aoAbrirConversa, conversaInicial, mensagemInicial, ticketNaFolha = true, }) {
    const motor = useMotor(base);
    const escuro = useEscuro(tema);
    const noNavegador = useNoNavegador();
    const sessao = motor.sessao;
    const [ticketAberto, setTicketAberto] = useState(null);
    const { api, avisos, versao, recarregarAvisos, recarregarSessao } = motor;
    // v0.19.0: o contexto do suporte, só para o detalhe do ticket (como o do RelatarMube).
    const contexto = useMemo(() => {
        if (!sessao)
            return null;
        return {
            api,
            sessao,
            avisos,
            recarregarAvisos,
            recarregarSessao,
            versao,
            ticketAberto,
            abrirTicket: setTicketAberto,
            fecharTicket: () => setTicketAberto(null),
            abrirSugestao: () => { },
            sugestaoAberta: null,
            fecharSugestao: () => { },
            abrirSeparador: () => { },
        };
    }, [api, sessao, avisos, versao, recarregarAvisos, recarregarSessao, ticketAberto]);
    // Os tickets dos outros só os vê quem vê os da equipa toda.
    const veOsDaEquipa = Boolean(sessao && (sessao.gestor || sessao.todos));
    const abrirTicket = !veOsDaEquipa ? undefined : ticketNaFolha ? setTicketAberto : aoAbrirTicket;
    return (_jsx("div", { className: `mube-c ${escuro ? "mube-escuro" : ""} ${className}`, style: { colorScheme: escuro ? "dark" : "light", height: className ? undefined : "100%" }, children: _jsxs(Recados, { children: [!noNavegador || !sessao ? (_jsx("div", { "aria-busy": "true", className: "mube:flex mube:h-full mube:items-center mube:justify-center mube:bg-card", children: _jsx(Rodinha, {}) })) : !sessao.utilizador ? (_jsx("div", { className: "mube:flex mube:h-full mube:bg-card", children: _jsx(Vazio, { icone: "Comment", titulo: "Entre no software para falar com a Mube" }) })) : (_jsx(Lista, { base: base, utilizadorId: sessao.utilizador.id, pessoaDaMube: sessao.pessoaDaMube ?? null, aoAbrirTicket: abrirTicket, novoGrupoDaEquipa: novoGrupoDaEquipa, aoAbrirConversa: aoAbrirConversa, conversaInicial: conversaInicial ?? null, mensagemInicial: mensagemInicial ?? null })), contexto && ticketAberto !== null && (_jsx(ProvedorDoSuporte, { value: contexto, children: _jsx(DetalheDoTicket, { numero: ticketAberto, aoMudar: () => { }, porCima: true }) }))] }) }));
}
const sem = (t) => t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
function Lista({ base, utilizadorId, pessoaDaMube, aoAbrirTicket, novoGrupoDaEquipa, aoAbrirConversa, conversaInicial, mensagemInicial, }) {
    const avisar = useRecado();
    const mube = useConversasMube({ base });
    const { individualCom, abrirIndividual } = mube;
    const [aberta, setAbertaEstado] = useState(null);
    const [alvo, setAlvo] = useState(null);
    const [procura, setProcura] = useState("");
    const [aAbrir, setAAbrir] = useState(null);
    const [novoComMube, setNovoComMube] = useState(false);
    const setAberta = useCallback((id) => {
        setAbertaEstado(id);
        aoAbrirConversa?.(id);
    }, [aoAbrirConversa]);
    const abrir = useCallback((id) => {
        setAlvo(null);
        setAberta(id);
    }, [setAberta]);
    const abrirNaMensagem = useCallback((id, mensagemId) => {
        setAlvo({ mensagemId, pedido: Date.now() });
        setAberta(id);
    }, [setAberta]);
    // v0.18.0: abrir a conversa pedida pelo software (um aviso), uma vez por pedido.
    const pedidoFeitoRef = useRef(null);
    useEffect(() => {
        const pedido = conversaInicial ? `${conversaInicial}:${mensagemInicial ?? ""}` : null;
        if (!pedido || pedidoFeitoRef.current === pedido)
            return;
        pedidoFeitoRef.current = pedido;
        if (mensagemInicial)
            abrirNaMensagem(conversaInicial, mensagemInicial);
        else
            abrir(conversaInicial);
    }, [conversaInicial, mensagemInicial, abrir, abrirNaMensagem]);
    // Tocar num membro da Mube abre a individual com ele (a primeira vez cria-a).
    const abrirMembro = async (m) => {
        const existente = individualCom(m.id);
        if (existente)
            return abrir(existente.id);
        setAAbrir(m.id);
        try {
            abrir((await abrirIndividual(m.id)).id);
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.open_error), "erro");
        }
        finally {
            setAAbrir(null);
        }
    };
    const termo = sem(procura);
    const grupos = useMemo(() => [...mube.grupos]
        // Por ler primeiro, depois a mais recente.
        .sort((a, b) => Number(porLerDaConversaMube(b) > 0) - Number(porLerDaConversaMube(a) > 0) || (b.ultima_mensagem_em ?? b.criada_em).localeCompare(a.ultima_mensagem_em ?? a.criada_em))
        .filter((c) => !termo || [tituloDaConversaMube(c), ...c.participantes.map((p) => p.nome), ...c.membros_mube.map((p) => p.nome)].some((t) => sem(t).includes(termo))), [mube.grupos, termo]);
    // Os da Mube com quem se pode falar, mais as individuais já abertas com quem entretanto saiu do projeto.
    const pessoas = useMemo(() => {
        const daLista = new Set(mube.membrosMube.map((m) => m.id));
        const antigas = mube.individuais.flatMap((c) => (c.pessoa_mube && !daLista.has(c.pessoa_mube.id) ? [c.pessoa_mube] : []));
        return [...mube.membrosMube, ...antigas].filter((m) => !termo || sem(m.nome).includes(termo));
    }, [mube.membrosMube, mube.individuais, termo]);
    const conversa = mube.conversas.find((c) => c.id === aberta) ?? null;
    if (mube.ativo === false) {
        return (_jsx("div", { className: "mube:flex mube:h-full mube:bg-card", children: _jsx(Vazio, { icone: "Comment", titulo: L.list_off }) }));
    }
    return (_jsxs("div", { className: "mube:relative mube:flex mube:h-full mube:overflow-hidden mube:bg-card", children: [_jsxs("div", { className: `mube:flex mube:w-full mube:min-w-0 mube:shrink-0 mube:flex-col mube:md:w-80 mube:md:border-r mube:md:border-border ${aberta ? "mube:max-md:hidden" : ""}`, children: [_jsxs("div", { className: "mube:flex mube:shrink-0 mube:items-center mube:justify-between mube:gap-2 mube:px-4 mube:py-3", children: [_jsx("h2", { className: "mube:text-label-strong mube:text-foreground", children: L.list_title }), _jsx(NovoGrupo, { aoComMube: mube.podeCriarGrupos ? () => setNovoComMube(true) : undefined, aoDaEquipa: novoGrupoDaEquipa })] }), _jsx("div", { className: "mube:shrink-0 mube:px-3 mube:pb-2", children: _jsx(BotaoComoFunciona, {}) }), _jsxs("div", { className: "mube:flex mube:shrink-0 mube:items-center mube:gap-1 mube:px-3 mube:pb-2", children: [_jsxs("label", { className: "mube:relative mube:flex-1", children: [_jsx(Icone, { nome: "Search", tamanho: 14, className: "mube:pointer-events-none mube:absolute mube:top-1/2 mube:left-2.5 mube:-translate-y-1/2 mube:text-muted-foreground" }), _jsx("input", { value: procura, onChange: (e) => setProcura(e.target.value), placeholder: L.list_search, "aria-label": L.list_search, className: "mube:h-8 mube:w-full mube:rounded-full mube:border mube:border-input mube:bg-card mube:pr-3 mube:pl-8 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" })] }), _jsx(ProcurarNasConversas, { pesquisar: mube.pesquisar, decisoes: mube.decisoes, onAbrir: abrirNaMensagem })] }), _jsx("div", { className: "mube:flex mube:min-h-0 mube:flex-1 mube:flex-col mube:gap-0.5 mube:overflow-y-auto mube:px-1 mube:pb-4", children: mube.aCarregar && mube.conversas.length === 0 ? (Array.from({ length: 4 }).map((_, i) => (_jsxs("div", { className: "mube:flex mube:items-center mube:gap-3 mube:px-3 mube:py-2", children: [_jsx(Esqueleto, { className: "mube:size-10 mube:shrink-0 mube:rounded-full" }), _jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1.5", children: [_jsx(Esqueleto, { className: "mube:h-3 mube:w-28" }), _jsx(Esqueleto, { className: "mube:h-3 mube:w-40" })] })] }, i)))) : (_jsxs(_Fragment, { children: [grupos.map((c) => (_jsx(Linha, { avatar: _jsx(AvatarDoGrupo, { icone: iconeDoGrupo(c) }), nome: tituloDaConversaMube(c), etiqueta: c.tipo !== "geral", hora: horaNaLista(c.ultima_mensagem_em), previa: previaDaConversaMube(c), vazio: subtituloDaConversaMube(c), porLer: porLerDaConversaMube(c), ativa: aberta === c.id, aoEscolher: () => abrir(c.id) }, c.id))), pessoas.length > 0 && _jsx("p", { className: "mube:px-3 mube:pt-3 mube:pb-1 mube:text-label-sm mube:text-muted-foreground", children: L.team_section }), pessoas.map((m) => {
                                    const individual = individualCom(m.id);
                                    return (_jsx(Linha, { avatar: _jsx(AvatarDaMube, { nome: m.nome, foto: m.foto_url }), nome: m.nome, etiqueta: true, hora: horaNaLista(individual?.ultima_mensagem_em), previa: individual ? previaDaConversaMube(individual) : null, vazio: "Equipa da Mube", porLer: individual ? porLerDaConversaMube(individual) : 0, ativa: Boolean(individual) && aberta === individual?.id, aAbrir: aAbrir === m.id, aoEscolher: () => void abrirMembro(m) }, m.id));
                                }), grupos.length === 0 && pessoas.length === 0 && (_jsx("p", { className: "mube:px-4 mube:py-10 mube:text-center mube:text-body-xs mube:text-muted-foreground", children: mube.erro ?? (termo ? L.list_empty : L.list_none) }))] })) })] }), aberta ? (_jsx("div", { className: "mube:flex mube:min-h-0 mube:min-w-0 mube:flex-1 mube:flex-col mube:bg-card mube:animar-entrar mube:max-md:animar-de-lado", children: _jsx(PainelDaConversa, { base: base, conversaId: aberta, inicial: conversa, utilizadorId: utilizadorId, pessoaDaMube: pessoaDaMube, aoVoltar: () => setAberta(null), alvo: alvo, aoAbrirTicket: aoAbrirTicket }) }, aberta)) : (_jsx("div", { className: "mube:hidden mube:flex-1 mube:md:flex", children: _jsx(Vazio, { icone: "Comment", titulo: L.list_select }) })), novoComMube && mube.podeCriarGrupos && (_jsx(GrupoDaMube, { conversa: null, utilizadorId: utilizadorId, carregar: mube.gestaoDosGrupos, onCriar: mube.criarGrupo, onMudar: mube.mudarGrupo, onArquivar: mube.arquivarGrupo, onCriado: (c) => abrir(c.id), aoFechar: () => setNovoComMube(false) }))] }));
}
/** «Novo grupo»: escolhe-se logo se a Mube entra. Com uma só opção, o botão abre-a. */
function NovoGrupo({ aoComMube, aoDaEquipa }) {
    if (!aoComMube && !aoDaEquipa)
        return null;
    const botao = (props) => (_jsx(Botao, { tamanho: "sm", estilo: "fantasma", icone: "Plus", ...props, children: L.group_new_short }));
    if (!aoComMube)
        return botao({ onClick: aoDaEquipa, title: L.group_new_team });
    if (!aoDaEquipa)
        return botao({ onClick: aoComMube, title: L.group_new_mube });
    const opcao = (icone, titulo, ajuda, fazer, fechar) => (_jsxs("button", { type: "button", role: "menuitem", onClick: () => {
            fechar();
            fazer();
        }, className: "mube:flex mube:w-full mube:items-start mube:gap-2.5 mube:rounded-lg mube:px-2.5 mube:py-2 mube:text-left mube:hover:bg-muted", children: [_jsx(Icone, { nome: icone, className: "mube:mt-0.5" }), _jsxs("span", { children: [_jsx("span", { className: "mube:block mube:text-body-sm mube:text-foreground", children: titulo }), _jsx("span", { className: "mube:block mube:text-body-xs mube:text-muted-foreground", children: ajuda })] })] }));
    return (_jsx(Flutuante, { papel: "menu", className: "mube:w-72 mube:p-1", gatilho: ({ alternar, aberto }) => botao({ onClick: alternar, "aria-expanded": aberto }), children: (fechar) => (_jsxs(_Fragment, { children: [opcao("Comment", L.group_new_mube, L.group_new_mube_hint, aoComMube, fechar), opcao("Users", L.group_new_team, L.group_new_team_hint, aoDaEquipa, fechar)] })) }));
}
/** Uma linha da lista, como as conversas da equipa: avatar, nome, hora, prévia, por ler. */
function Linha({ avatar, nome, etiqueta, hora, previa, vazio, porLer, ativa, aAbrir, aoEscolher, }) {
    return (_jsxs("button", { type: "button", onClick: aoEscolher, disabled: aAbrir, "aria-current": ativa ? "true" : undefined, className: `mube:flex mube:w-full mube:items-center mube:gap-3 mube:rounded-xl mube:px-3 mube:py-2 mube:text-left mube:transition-colors mube:hover:bg-muted/60 ${ativa ? "mube:bg-muted" : ""}`, children: [avatar, _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [_jsxs("span", { className: "mube:flex mube:items-baseline mube:justify-between mube:gap-2", children: [_jsxs("span", { className: "mube:flex mube:min-w-0 mube:items-center mube:gap-1.5", children: [_jsx("span", { className: `mube:truncate mube:text-body-sm mube:text-foreground ${porLer > 0 ? "mube:font-semibold" : ""}`, children: nome }), etiqueta && _jsx(EtiquetaMube, {})] }), aAbrir ? _jsx(Rodinha, {}) : hora && _jsx("span", { className: `mube:shrink-0 mube:text-[10px] ${porLer > 0 ? "mube:font-medium mube:text-primary" : "mube:text-muted-foreground"}`, children: hora })] }), _jsxs("span", { className: "mube:mt-0.5 mube:flex mube:min-w-0 mube:items-center mube:gap-1.5", children: [previa ? (_jsx("span", { className: `mube:min-w-0 mube:truncate mube:text-body-xs ${porLer > 0 ? "mube:font-medium mube:text-foreground" : "mube:text-muted-foreground"}`, children: previa })) : (_jsx("span", { className: "mube:truncate mube:text-body-xs mube:text-muted-foreground/70", children: vazio })), porLer > 0 && (_jsx("span", { className: "mube:ml-auto mube:flex mube:h-4 mube:min-w-4 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-primary mube:px-1 mube:text-[9px] mube:font-bold mube:text-primary-foreground", children: porLer > 99 ? "99+" : porLer }))] })] })] }));
}
// ─── A conversa aberta ───────────────────────────────────────────────────────
/** Quantas páginas anteriores se carregam, no máximo, à procura da mensagem a mostrar. */
const PAGINAS_A_PROCURAR = 8;
const naoEntraram = (n) => `${n} ${n === 1 ? L.ticket_failed_one : L.ticket_failed_many}`;
const excerto = (m) => (m.apagada ? L.deleted_message : (m.corpo ?? "").replace(/\s+/g, " ").slice(0, 80));
const ecraDeToque = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
function PainelDaConversa({ base, conversaId, inicial, utilizadorId, pessoaDaMube, aoVoltar, alvo, aoAbrirTicket, }) {
    const avisar = useRecado();
    const { conversa: lida, mensagens, aCarregar, erro, defasado, haMais, carregarAnteriores, enviar, enviarFicheiro, editar, apagar, marcarLida, criarTicket, acrescentarATicket, desligarTicket, ticketsDaConversa, sugerirTicket, aceitarTicket, recusarTicket, destacar, destaques, } = useMensagensMube(conversaId, { base });
    const { definirPermissao, podeCriarGrupos, gestaoDosGrupos, criarGrupo, mudarGrupo, arquivarGrupo, marcarDecisor } = useConversasMube({ base });
    const conversa = lida ?? inicial;
    // A Mube pode fechar uma TaskForce com a conversa aberta: o envio responde
    // `conversa_fechada` e a conversa fica só para leitura.
    const [fechada, setFechada] = useState(false);
    const podeEscrever = aceitaMensagens(conversa) && !fechada;
    const podeTickets = podeCriarTicketsNaConversa(conversa) && !fechada;
    const [valor, setValor] = useState("");
    // v0.18.0: menções com @ — quem se escolheu, a que está a ser escrita e a linha marcada da lista.
    const [mencionadas, setMencionadas] = useState([]);
    const [mencao, setMencao] = useState(null);
    const [naLista, setNaLista] = useState(0);
    const [anexos, setAnexos] = useState([]);
    const [respostaA, setRespostaA] = useState(null);
    const [aEditar, setAEditar] = useState(null);
    const [aEnviar, setAEnviar] = useState(false);
    const [aCarregarAnteriores, setACarregarAnteriores] = useState(false);
    const [aApagar, setAApagar] = useState(null);
    const [noFundo, setNoFundo] = useState(true);
    const [vistaAte, setVistaAte] = useState(null);
    const [aGravar, setAGravar] = useState(false);
    const [aGerirGrupo, setAGerirGrupo] = useState(false);
    const [infoAberta, setInfoAberta] = useState(false);
    const caixaRef = useRef(null);
    const ficheirosRef = useRef(null);
    const scrollRef = useRef(null);
    const fimRef = useRef(null);
    const primeiraVezRef = useRef(true);
    const ultimaRef = useRef(null);
    // A distância ao fundo antes de carregar as anteriores, para não saltar.
    const restaurarRef = useRef(null);
    // ── v0.18.0: menções com @ (as pessoas da conversa, sem quem escreve).
    const mencionaveis = useMemo(() => pessoasDaConversaParaMencionar(conversa, { utilizadorId, pessoaDaMube }), [conversa, utilizadorId, pessoaDaMube]);
    const candidatas = useMemo(() => (mencao ? pessoasParaMencionar(mencionaveis, mencao.termo) : []), [mencao, mencionaveis]);
    const mencionar = (p) => {
        const caixa = caixaRef.current;
        if (!mencao)
            return;
        const r = inserirMencao(valor, mencao.inicio, caixa?.selectionStart ?? valor.length, p.nome);
        setValor(r.texto);
        setMencionadas((ja) => (ja.some((x) => x.tipo === p.tipo && x.id === p.id) ? ja : [...ja, p]));
        setMencao(null);
        requestAnimationFrame(() => {
            caixa?.focus();
            caixa?.setSelectionRange(r.cursor, r.cursor);
        });
    };
    const porId = useMemo(() => new Map(mensagens.map((m) => [m.id, m])), [mensagens]);
    const dias = useMemo(() => agruparFio(mensagens), [mensagens]);
    // ── Marcar como lida: ao abrir e quando chegam mensagens com a conversa à vista.
    const ultimaId = mensagens.at(-1)?.id ?? null;
    const novasAbaixo = useMemo(() => {
        if (noFundo || !vistaAte)
            return 0;
        const i = mensagens.findIndex((m) => m.id === vistaAte);
        return i < 0 ? 0 : mensagens.slice(i + 1).filter((m) => !eMinha(m, utilizadorId, pessoaDaMube)).length;
    }, [noFundo, vistaAte, mensagens, utilizadorId, pessoaDaMube]);
    useEffect(() => {
        if (!ultimaId)
            return;
        const marcar = () => {
            if (document.visibilityState === "visible")
                void marcarLida().catch(() => { });
        };
        marcar();
        document.addEventListener("visibilitychange", marcar);
        return () => document.removeEventListener("visibilitychange", marcar);
    }, [ultimaId, marcarLida]);
    // ── Scroll à WhatsApp: abre no fundo; as novas só puxam se já se está no fundo
    // (ou se são minhas); as anteriores entram por cima sem mexer na vista.
    useLayoutEffect(() => {
        const el = scrollRef.current;
        if (!el)
            return;
        if (restaurarRef.current !== null) {
            el.scrollTop = el.scrollHeight - restaurarRef.current;
            restaurarRef.current = null;
            return;
        }
        const ultima = mensagens.at(-1);
        if (!ultima)
            return;
        if (primeiraVezRef.current) {
            primeiraVezRef.current = false;
            ultimaRef.current = ultima.id;
            fimRef.current?.scrollIntoView({ block: "end" });
            return;
        }
        if (ultima.id === ultimaRef.current)
            return;
        ultimaRef.current = ultima.id;
        if (eMinha(ultima, utilizadorId, pessoaDaMube) || noFundo)
            requestAnimationFrame(() => fimRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }));
    }, [mensagens, utilizadorId, pessoaDaMube, noFundo]);
    const aoRolar = () => {
        const el = scrollRef.current;
        if (!el)
            return;
        const fundo = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        setNoFundo(fundo);
        if (fundo)
            setVistaAte(ultimaId);
    };
    // Uma imagem que acaba de carregar aumenta a conversa: quem estava no fundo continua no fundo.
    const aoCarregarMedia = () => {
        if (noFundo)
            fimRef.current?.scrollIntoView({ block: "end" });
    };
    const verAnteriores = async () => {
        const el = scrollRef.current;
        if (!el || aCarregarAnteriores)
            return;
        setACarregarAnteriores(true);
        restaurarRef.current = el.scrollHeight - el.scrollTop;
        try {
            await carregarAnteriores();
        }
        catch (e) {
            restaurarRef.current = null;
            avisar(mensagemDoErro(e, L.load_error), "erro");
        }
        finally {
            setACarregarAnteriores(false);
        }
    };
    // ── Fixadas: as da plataforma (podem ser mais antigas do que as carregadas),
    // relidas quando muda uma fixada nas mensagens que se vêem.
    const [fixadasLidas, setFixadasLidas] = useState(null);
    const assinaturaDasFixadas = useMemo(() => mensagens.filter(estaFixada).map((m) => `${m.id}:${m.destaques?.fixada?.em}`).join(","), [mensagens]);
    useEffect(() => {
        let vivo = true;
        destaques()
            .then((d) => vivo && setFixadasLidas(d.fixadas))
            .catch(() => vivo && setFixadasLidas(null));
        return () => {
            vivo = false;
        };
    }, [destaques, assinaturaDasFixadas]);
    const fixadas = useMemo(() => {
        const carregadas = new Set(mensagens.map((m) => m.id));
        return fixadasPorOrdem([...mensagens, ...(fixadasLidas ?? []).filter((f) => !carregadas.has(f.id))]);
    }, [mensagens, fixadasLidas]);
    // ── Ir para uma mensagem (fixadas, pesquisa, decisões): se ainda não está
    // carregada, carregam-se as anteriores até ela (no máximo umas páginas).
    const procuraRef = useRef(null);
    const realcar = useCallback((id) => {
        const el = scrollRef.current?.querySelector(`[data-mensagem="${CSS.escape(id)}"]`);
        if (!el)
            return false;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.dataset.realce = "1";
        setTimeout(() => {
            delete el.dataset.realce;
        }, 1600);
        return true;
    }, []);
    const continuarProcura = useCallback(() => {
        const p = procuraRef.current;
        if (!p)
            return;
        if (realcar(p.id) || !haMais || p.tentativas >= PAGINAS_A_PROCURAR) {
            procuraRef.current = null;
            return;
        }
        p.tentativas += 1;
        const el = scrollRef.current;
        if (el)
            restaurarRef.current = el.scrollHeight - el.scrollTop;
        carregarAnteriores().catch(() => {
            procuraRef.current = null;
            restaurarRef.current = null;
        });
    }, [realcar, haMais, carregarAnteriores]);
    const irParaMensagem = useCallback((id) => {
        procuraRef.current = { id, tentativas: 0 };
        continuarProcura();
    }, [continuarProcura]);
    useEffect(() => {
        if (procuraRef.current)
            requestAnimationFrame(continuarProcura);
    }, [mensagens, continuarProcura]);
    const alvoPedido = alvo ? `${alvo.mensagemId}:${alvo.pedido}` : null;
    const alvoTratadoRef = useRef(null);
    useEffect(() => {
        if (!alvo || !alvoPedido || alvoTratadoRef.current === alvoPedido || mensagens.length === 0)
            return;
        alvoTratadoRef.current = alvoPedido;
        requestAnimationFrame(() => irParaMensagem(alvo.mensagemId));
    }, [alvo, alvoPedido, mensagens.length, irParaMensagem]);
    // ── Compor, editar, apagar
    const focar = () => requestAnimationFrame(() => caixaRef.current?.focus());
    useLayoutEffect(() => {
        const el = caixaRef.current;
        if (!el)
            return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    }, [valor]);
    const comecarEdicao = (m) => {
        setAEditar(m);
        setValor(m.corpo ?? "");
        setRespostaA(null);
        setAnexos([]);
        focar();
    };
    const cancelarEdicao = () => {
        setAEditar(null);
        setValor("");
    };
    const erroDeEnvio = (e, omissao) => {
        if (typeof e === "object" && e !== null && e.codigo === "conversa_fechada")
            setFechada(true);
        avisar(mensagemDoErro(e, omissao), "erro");
    };
    const submeter = async () => {
        if (aEnviar || !podeEscrever)
            return;
        const texto = valor.trim();
        if (aEditar) {
            if (!texto)
                return;
            setAEnviar(true);
            try {
                if (texto !== (aEditar.corpo ?? "").trim())
                    await editar(aEditar.id, texto);
                cancelarEdicao();
            }
            catch (e) {
                erroDeEnvio(e, L.edit_error);
            }
            finally {
                setAEnviar(false);
                focar();
            }
            return;
        }
        if (!texto && anexos.length === 0)
            return;
        setAEnviar(true);
        try {
            // Os ficheiros sobem primeiro (cada um direto ao armazenamento da Mube) e a mensagem leva os ids.
            const ficheiros = await Promise.all(anexos.map((f) => enviarFicheiro(f, f.name)));
            await enviar(texto, { respostaA: respostaA?.id ?? null, ficheiros: ficheiros.map((f) => f.id), mencoes: mencoesNoTexto(texto, mencionadas) });
            setValor("");
            setMencionadas([]);
            setMencao(null);
            setAnexos([]);
            setRespostaA(null);
        }
        catch (e) {
            erroDeEnvio(e, anexos.length > 0 ? L.upload_error : L.send_error);
        }
        finally {
            setAEnviar(false);
            focar();
        }
    };
    const confirmarApagar = async () => {
        if (!aApagar)
            return;
        try {
            await apagar(aApagar.id);
            if (aEditar?.id === aApagar.id)
                cancelarEdicao();
            if (respostaA?.id === aApagar.id)
                setRespostaA(null);
            setAApagar(null);
        }
        catch (e) {
            erroDeEnvio(e, L.delete_error);
        }
    };
    const juntarFicheiros = (files) => {
        if (files.length)
            setAnexos((antes) => [...antes, ...files]);
    };
    // «voice» no nome: é assim que os dois lados reconhecem uma mensagem de voz.
    const enviarVoz = async (audio) => {
        const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
        setAEnviar(true);
        try {
            const f = await enviarFicheiro(audio, `voice-message-${Date.now()}.${ext}`);
            await enviar("", { respostaA: respostaA?.id ?? null, ficheiros: [f.id] });
            setRespostaA(null);
        }
        catch (e) {
            erroDeEnvio(e, L.upload_error);
        }
        finally {
            setAEnviar(false);
        }
    };
    const inserirEmoji = (emoji) => {
        const el = caixaRef.current;
        const pos = el?.selectionStart ?? valor.length;
        setValor((v) => v.slice(0, pos) + emoji + v.slice(pos));
        requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(pos + emoji.length, pos + emoji.length);
        });
    };
    const responder = useCallback((m) => {
        setRespostaA(m);
        requestAnimationFrame(() => caixaRef.current?.focus());
    }, []);
    // ── v0.16.0: «Reportar um problema» na conversa (o botão preto do compositor).
    const [aReportar, setAReportar] = useState(false);
    // ── Tickets: escolher as mensagens (a do menu já vai escolhida).
    const [selecao, setSelecao] = useState(null);
    const [aTratar, setATratar] = useState(false);
    const comecarSelecao = useCallback((m, modo) => {
        setAEditar(null);
        setSelecao({ modo, ids: podeEntrarNoTicket(m) ? [m.id] : [] });
    }, []);
    const alternarSelecao = useCallback((m) => {
        if (!podeEntrarNoTicket(m))
            return;
        setSelecao((s) => (s ? { ...s, ids: s.ids.includes(m.id) ? s.ids.filter((x) => x !== m.id) : [...s.ids, m.id] } : s));
    }, []);
    const aEscolher = selecao !== null;
    useEffect(() => {
        if (!aEscolher)
            return;
        const tecla = (e) => {
            if (e.key === "Escape" && !aTratar)
                setSelecao(null);
        };
        document.addEventListener("keydown", tecla);
        return () => document.removeEventListener("keydown", tecla);
    }, [aEscolher, aTratar]);
    const escolhidas = useMemo(() => (selecao ? mensagensDaSelecao(mensagens, selecao.ids) : []), [selecao, mensagens]);
    /** Acrescenta uma a uma; devolve quantas falharam (o ticket fica com as outras). */
    const acrescentarTodas = async (lista, numero) => {
        let falharam = 0;
        for (const m of lista) {
            try {
                await acrescentarATicket(m.id, numero);
            }
            catch {
                falharam += 1;
            }
        }
        return falharam;
    };
    const criarComAsEscolhidas = async (impacto, titulo) => {
        if (!escolhidas.length || aTratar)
            return;
        setATratar(true);
        try {
            // Num só pedido: a primeira (a mais antiga) cria o ticket, as outras entram nele.
            const r = await criarTicket(escolhidas.map((m) => m.id), impacto, titulo?.trim() || undefined);
            avisar(r.repetido ? `${L.ticket_repeated} ${r.codigo}` : `${L.ticket_created}: ${r.codigo}${escolhidas.length > 1 ? ` (${escolhidas.length} ${L.ticket_messages})` : ""}`);
            setSelecao(null);
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.ticket_error), "erro");
        }
        finally {
            setATratar(false);
        }
    };
    const acrescentarAsEscolhidas = async (ticket) => {
        if (!escolhidas.length || aTratar)
            return;
        setATratar(true);
        try {
            const falharam = await acrescentarTodas(escolhidas, ticket.numero);
            if (falharam === escolhidas.length)
                return avisar(L.ticket_add_error, "erro");
            const texto = `${L.ticket_added} ${ticket.codigo}`;
            avisar(falharam ? `${texto} · ${naoEntraram(falharam)}` : texto, falharam ? "aviso" : "ok");
            setSelecao(null);
        }
        finally {
            setATratar(false);
        }
    };
    const aoDesligarTicket = useCallback(async (m) => {
        try {
            await desligarTicket(m.id);
            avisar(L.ticket_unlinked);
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.ticket_unlink_error), "erro");
        }
    }, [desligarTicket, avisar]);
    const mudarPermissao = useCallback((alvoId, dar) => definirPermissao(conversaId, alvoId, dar), [definirPermissao, conversaId]);
    const aoDestacar = useCallback(async (m, tipo, ligado) => {
        try {
            await destacar(m.id, tipo, ligado);
            if (tipo === "fixada" && ligado && fixadas.length >= 3)
                avisar(L.pin_hint, "info");
        }
        catch (e) {
            if (typeof e === "object" && e !== null && e.codigo === "conversa_fechada")
                setFechada(true);
            avisar(mensagemDoErro(e, L.highlight_error), "erro");
        }
    }, [destacar, fixadas.length, avisar]);
    // O grupo geral não tem lista própria: está lá quem é decisor. Um a um, que é como a plataforma o aceita.
    const decisores = conversa?.participantes;
    const mudarDecisores = async (ids) => {
        const atuais = (decisores ?? []).map((p) => p.id);
        try {
            for (const id of ids.filter((x) => !atuais.includes(x)))
                await marcarDecisor(id, true);
            for (const id of atuais.filter((x) => !ids.includes(x)))
                await marcarDecisor(id, false);
        }
        finally {
            recarregarConversasMube(conversaId, base);
        }
    };
    const titulo = conversa ? tituloDaConversaMube(conversa) : "Mube";
    return (_jsxs("div", { className: "mube:flex mube:h-full mube:flex-col", children: [_jsxs("div", { className: "mube:flex mube:shrink-0 mube:items-center mube:gap-2 mube:border-b mube:border-border mube:px-3 mube:py-2.5 mube:md:px-4", children: [_jsx("button", { type: "button", onClick: aoVoltar, "aria-label": L.back, className: "mube:flex mube:size-8 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:text-foreground mube:hover:bg-muted mube:md:hidden", children: _jsx(Icone, { nome: "Chevron left" }) }), _jsxs("button", { type: "button", onClick: () => conversa && setInfoAberta(true), disabled: !conversa, "aria-label": `${L.info_open}: ${titulo}`, className: "mube:flex mube:min-w-0 mube:flex-1 mube:items-center mube:gap-3 mube:rounded-xl mube:px-1.5 mube:py-0.5 mube:text-left mube:transition-colors mube:enabled:hover:bg-muted/60", children: [conversa?.tipo === "individual" ? _jsx(AvatarDaMube, { nome: titulo, foto: conversa.pessoa_mube?.foto_url, tamanho: 36 }) : _jsx(AvatarDoGrupo, { tamanho: 36, icone: conversa ? iconeDoGrupo(conversa) : null }), _jsxs("span", { className: "mube:min-w-0 mube:flex-1", children: [_jsxs("span", { className: "mube:flex mube:min-w-0 mube:items-center mube:gap-1.5", children: [_jsx("span", { className: "mube:truncate mube:text-label-strong mube:text-foreground", children: titulo }), conversa?.tipo !== "geral" && _jsx(EtiquetaMube, {})] }), _jsx("span", { className: "mube:block mube:truncate mube:text-body-xs mube:text-muted-foreground", title: L.external, children: conversa ? subtituloDaConversaMube(conversa) : L.external })] })] }), conversa && !fechada && (
                    // No telemóvel o cabeçalho fica só com o nome: isto está na informação do grupo.
                    _jsxs("div", { className: "mube:flex mube:items-center mube:max-md:hidden", children: [podeGerirPermissoes(conversa) && _jsx(PermissoesDoGrupo, { conversa: conversa, utilizadorId: utilizadorId, aoMudar: mudarPermissao }), conversa.tipo === "geral" && podeCriarGrupos && _jsx(DecisoresDoGeral, { carregar: gestaoDosGrupos, onMarcar: marcarDecisor, utilizadorId: utilizadorId }), podeGerirOGrupo(conversa) && _jsx(BotaoDoCabecalho, { icone: "Settings", rotulo: L.group_manage, alternar: () => setAGerirGrupo(true), aberto: aGerirGrupo })] }))] }), _jsx(FaixaDasFixadas, { fixadas: fixadas, onIr: irParaMensagem }, conversaId), defasado && (_jsxs("p", { role: "status", className: "mube:flex mube:shrink-0 mube:items-start mube:gap-2 mube:border-b mube:border-banner-warning-border mube:bg-banner-warning-bg mube:px-4 mube:py-2 mube:text-body-xs mube:text-banner-warning-fg", children: [_jsx(Icone, { nome: "Alert", tamanho: 14, className: "mube:mt-0.5" }), L.stale] })), _jsxs("div", { className: "mube:relative mube:min-h-0 mube:flex-1", children: [_jsxs("div", { ref: scrollRef, onScroll: aoRolar, onLoadCapture: aoCarregarMedia, className: `mube:absolute mube:inset-0 mube:overflow-x-hidden mube:overflow-y-auto mube:overscroll-contain mube:px-3 mube:pt-2 mube:pb-4 mube:transition-[filter,opacity] mube:duration-200 mube:md:px-4 ${aEditar ? "mube:opacity-90 mube:blur-sm" : ""}`, children: [haMais && (_jsx("div", { className: "mube:flex mube:justify-center mube:py-1", children: _jsx(Botao, { tamanho: "sm", estilo: "fantasma", aCarregar: aCarregarAnteriores, onClick: () => void verAnteriores(), children: aCarregarAnteriores ? L.loading_older : L.load_older }) })), aCarregar && mensagens.length === 0 ? (Array.from({ length: 4 }).map((_, i) => (_jsxs("div", { className: `mube:mb-4 mube:flex mube:gap-3 ${i % 2 ? "mube:justify-end" : ""}`, children: [i % 2 === 0 && _jsx(Esqueleto, { className: "mube:size-8 mube:shrink-0 mube:rounded-full" }), _jsx(Esqueleto, { className: `mube:h-12 mube:rounded-2xl ${i % 2 === 0 ? "mube:w-56" : "mube:w-44"}` })] }, i)))) : erro && mensagens.length === 0 ? (_jsx(Vazio, { icone: "Alert", titulo: L.load_error, texto: erro })) : mensagens.length === 0 ? (_jsx(Vazio, { icone: "Comment", titulo: L.no_messages })) : (dias.map((d) => (_jsxs("section", { children: [_jsx("div", { className: "mube:sticky mube:top-0 mube:z-[1] mube:flex mube:justify-center mube:py-2", children: _jsx("span", { className: "mube:rounded-full mube:border mube:border-border mube:bg-card/90 mube:px-3 mube:py-0.5 mube:text-body-xs mube:text-muted-foreground mube:shadow-crisp-1 mube:backdrop-blur", children: rotuloDoDia(d.iso) }) }), d.linhas.map(({ m, primeira, ultima }) => (_jsx("div", { "data-mensagem": m.id, className: `mube:-mx-2 mube:scroll-mt-16 mube:rounded-xl mube:px-2 mube:transition-colors mube:duration-700 mube:data-[realce=1]:bg-primary/10 ${ultima || m.ticket ? "mube:mb-3" : "mube:mb-0.5"}`, children: m.sistema ? (_jsx(AvisoDoTicket, { mensagem: m, podeResponder: !fechada && podeResponderAoAviso(m, conversa, utilizadorId), aoAbrirTicket: aoAbrirTicket, onAceitar: aceitarTicket, onRecusar: recusarTicket })) : (_jsx(MensagemDaMube, { mensagem: m, pai: m.resposta_a ? (porId.get(m.resposta_a) ?? null) : null, minha: eMinha(m, utilizadorId, pessoaDaMube), euId: pessoaDaMube ?? utilizadorId, podeEscrever: podeEscrever, aSerEditada: aEditar?.id === m.id, podeTickets: podeTickets, aoAbrirTicket: aoAbrirTicket, onResponder: responder, onEditar: comecarEdicao, onApagar: setAApagar, aSelecionar: aEscolher, selecionada: selecao?.ids.includes(m.id) ?? false, onSelecionar: comecarSelecao, onAlternar: alternarSelecao, onDesligarTicket: aoDesligarTicket, destacavel: podeDestacar(m, podeEscrever), onDestacar: aoDestacar, primeira: primeira, ultima: ultima, comAutor: conversa?.tipo !== "individual" })) }, m.id)))] }, d.dia)))), _jsx("div", { ref: fimRef, "aria-hidden": true, className: "mube:h-px" })] }), !noFundo && (_jsxs("button", { type: "button", onClick: () => fimRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }), "aria-label": L.go_bottom, className: "mube:absolute mube:right-3 mube:bottom-3 mube:z-10 mube:flex mube:size-10 mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground/85 mube:text-background mube:shadow-soft-4 mube:backdrop-blur mube:animar-aparecer", children: [_jsx(Icone, { nome: "Chevron down", tamanho: 20 }), novasAbaixo > 0 && (_jsx("span", { className: "mube:absolute mube:-top-1 mube:-right-1 mube:flex mube:h-4 mube:min-w-4 mube:items-center mube:justify-center mube:rounded-full mube:bg-destructive mube:px-1 mube:text-[10px] mube:font-medium mube:text-destructive-foreground mube:ring-2 mube:ring-card", children: novasAbaixo > 99 ? "99+" : novasAbaixo }))] }))] }), aReportar && podeTickets && (_jsx(ReportarNaConversa, { acoes: { enviarFicheiro, enviar, criarTicket: (id, impacto) => criarTicket(id, impacto) }, aoFechar: () => setAReportar(false), aoTerminar: (r) => {
                    if (r.ok)
                        avisar(r.repetido ? `${L.ticket_repeated} ${r.codigo}` : `${L.ticket_created}: ${r.codigo}`);
                    else
                        avisar(r.mensagemEnviada ? L.report_no_ticket : mensagemDoErro(r.erro, L.report_not_sent), "erro");
                } })), selecao && podeTickets ? (_jsx(BarraDaSelecao, { modo: selecao.modo, escolhidas: escolhidas.length, ids: escolhidas.map((m) => m.id), sugerir: sugerirTicket, aTratar: aTratar, carregarTickets: ticketsDaConversa, onCriar: (i, t) => void criarComAsEscolhidas(i, t), onAcrescentar: (t) => void acrescentarAsEscolhidas(t), onCancelar: () => setSelecao(null) })) : podeEscrever ? (_jsxs("div", { className: `mube:flex mube:shrink-0 mube:flex-col mube:gap-2 mube:border-t mube:border-border mube:px-3 mube:py-3 mube:pb-[calc(env(safe-area-inset-bottom)+12px)] mube:md:px-4 mube:md:pb-[max(0.75rem,env(safe-area-inset-bottom))] ${aEditar ? "mube:bg-primary/[0.04]" : ""}`, onDragOver: (e) => {
                    if (!aEditar && e.dataTransfer.types.includes("Files"))
                        e.preventDefault();
                }, onDrop: (e) => {
                    if (aEditar || aEnviar || !e.dataTransfer.files.length)
                        return;
                    e.preventDefault();
                    juntarFicheiros(Array.from(e.dataTransfer.files));
                }, children: [aEditar && (_jsxs("div", { className: "mube:flex mube:items-center mube:gap-2 mube:rounded-lg mube:border-l-2 mube:border-primary mube:bg-muted/60 mube:px-3 mube:py-1.5 mube:text-body-xs", children: [_jsx(Icone, { nome: "Edit", tamanho: 12, className: "mube:text-primary" }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:font-medium mube:text-primary", children: L.editing }), _jsx("button", { type: "button", onClick: cancelarEdicao, disabled: aEnviar, "aria-label": L.cancel_edit, title: L.cancel_edit, className: "mube:flex mube:size-7 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted", children: _jsx(Icone, { nome: "X" }) })] })), respostaA && !aEditar && (_jsxs("div", { className: "mube:flex mube:items-center mube:gap-2 mube:rounded-lg mube:border-l-2 mube:border-primary mube:bg-muted/60 mube:px-3 mube:py-1.5 mube:text-body-xs", children: [_jsxs("div", { className: "mube:min-w-0 mube:flex-1", children: [_jsxs("span", { className: "mube:text-muted-foreground", children: [L.reply_to, " "] }), _jsx("span", { className: "mube:font-medium mube:text-foreground", children: respostaA.autor.nome }), _jsx("p", { className: "mube:mt-0.5 mube:truncate mube:text-muted-foreground", children: excerto(respostaA) })] }), _jsx("button", { type: "button", onClick: () => setRespostaA(null), "aria-label": L.no_reply, className: "mube:flex mube:size-6 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted", children: _jsx(Icone, { nome: "X", tamanho: 12 }) })] })), anexos.length > 0 && !aEditar && (_jsx("ul", { className: "mube:flex mube:flex-wrap mube:gap-2", children: anexos.map((f, i) => (_jsxs("li", { className: "mube:flex mube:max-w-60 mube:items-center mube:gap-2 mube:rounded-xl mube:border mube:border-border mube:bg-card mube:py-1 mube:pr-1 mube:pl-1.5", children: [_jsx(Ficheiro, { nome: f.name, tipoMime: f.type, tamanho: 28 }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:truncate mube:text-body-xs mube:text-foreground", children: f.name }), aEnviar ? (_jsx(Rodinha, {})) : (_jsx("button", { type: "button", onClick: () => setAnexos((a) => a.filter((_, j) => j !== i)), "aria-label": `${L.remove_file} ${f.name}`, className: "mube:flex mube:size-6 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted", children: _jsx(Icone, { nome: "X", tamanho: 12 }) }))] }, `${f.name}-${i}`))) })), aGravar && !aEditar ? (_jsxs("div", { className: "mube:flex mube:items-start mube:gap-2", children: [_jsx("div", { className: "mube:min-w-0 mube:flex-1", children: aEnviar ? (_jsxs("p", { className: "mube:flex mube:items-center mube:gap-2 mube:py-2 mube:text-body-sm mube:text-muted-foreground", children: [_jsx(Rodinha, {}), L.voice_sending] })) : (_jsx(GravadorDeAudio, { autoIniciar: true, aoGravar: (blob) => {
                                        setAGravar(false);
                                        void enviarVoz(blob);
                                    }, aoEstado: (aGravarAgora) => !aGravarAgora && setAGravar(false) })) }), !aEnviar && (_jsx("button", { type: "button", onClick: () => setAGravar(false), "aria-label": L.cancel, className: "mube:flex mube:size-8 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted", children: _jsx(Icone, { nome: "X" }) }))] })) : (_jsxs("div", { className: "mube:relative mube:flex mube:items-end mube:gap-1.5", children: [candidatas.length > 0 && (_jsx(ListaDeMencoes, { pessoas: candidatas, marcada: Math.min(naLista, candidatas.length - 1), aoEscolher: mencionar, aoMarcar: setNaLista })), podeTickets && !aEditar && (_jsx("button", { type: "button", onClick: () => setAReportar(true), disabled: aEnviar, title: L.report_problem, "aria-label": L.report_problem, className: "mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground mube:text-background mube:transition-opacity mube:hover:opacity-85", children: _jsx(Icone, { nome: "Ticket" }) })), _jsx("textarea", { ref: caixaRef, value: valor, onChange: (e) => {
                                    setValor(e.target.value);
                                    // v0.18.0: um @ no início ou depois de um espaço abre a lista (não ao editar).
                                    setMencao(aEditar ? null : mencaoEmCurso(e.target.value, e.target.selectionStart ?? e.target.value.length));
                                    setNaLista(0);
                                }, onBlur: () => setMencao(null), onKeyDown: (e) => {
                                    if (candidatas.length > 0) {
                                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                                            e.preventDefault();
                                            setNaLista((i) => (i + (e.key === "ArrowDown" ? 1 : candidatas.length - 1)) % candidatas.length);
                                            return;
                                        }
                                        if (e.key === "Enter" || e.key === "Tab") {
                                            e.preventDefault();
                                            mencionar(candidatas[Math.min(naLista, candidatas.length - 1)]);
                                            return;
                                        }
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            setMencao(null);
                                            return;
                                        }
                                    }
                                    // No telemóvel o Enter muda de linha; envia-se pelo botão.
                                    if (e.key === "Enter" && !e.shiftKey && !ecraDeToque()) {
                                        e.preventDefault();
                                        void submeter();
                                    }
                                    if (e.key === "Escape" && aEditar) {
                                        e.preventDefault();
                                        cancelarEdicao();
                                    }
                                }, onPaste: (e) => {
                                    if (aEditar || aEnviar)
                                        return;
                                    const imagens = imagensDoColar(e.clipboardData);
                                    if (!imagens.length)
                                        return;
                                    e.preventDefault();
                                    juntarFicheiros(imagens);
                                }, placeholder: aEditar ? L.edit_placeholder : L.placeholder, rows: 1, disabled: aEnviar, "aria-label": L.compose_label, className: "mube:max-h-40 mube:min-h-10 mube:min-w-0 mube:flex-1 mube:resize-none mube:rounded-2xl mube:border mube:border-input mube:bg-card mube:px-3.5 mube:py-2 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" }), !aEditar && (_jsxs(_Fragment, { children: [_jsx("div", { className: "mube:max-md:hidden", children: _jsx(Emojis, { aoEscolher: inserirEmoji }) }), _jsx("input", { ref: ficheirosRef, type: "file", multiple: true, hidden: true, onChange: (e) => {
                                            juntarFicheiros(Array.from(e.target.files ?? []));
                                            e.target.value = "";
                                        } }), _jsx(BotaoDoCompositor, { icone: "Attachment", rotulo: L.attach_file, onClick: () => ficheirosRef.current?.click(), desligado: aEnviar }), _jsx(BotaoDoCompositor, { icone: "Mic", rotulo: L.record, onClick: () => setAGravar(true), desligado: aEnviar })] })), _jsx("button", { type: "button", onClick: () => void submeter(), disabled: aEnviar || (aEditar ? !valor.trim() : !valor.trim() && anexos.length === 0), title: aEditar ? L.save_edit : L.send, "aria-label": aEditar ? L.save_edit : L.send, className: "mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-primary mube:text-primary-foreground mube:transition-colors mube:hover:bg-primary-hover mube:disabled:bg-muted mube:disabled:text-muted-foreground", children: aEnviar ? _jsx(Rodinha, {}) : _jsx(Icone, { nome: aEditar ? "Tick" : "Send" }) })] }))] })) : (_jsxs("p", { className: "mube:flex mube:shrink-0 mube:items-center mube:justify-center mube:gap-2 mube:border-t mube:border-border mube:px-4 mube:py-3 mube:pb-[calc(env(safe-area-inset-bottom)+12px)] mube:text-body-xs mube:text-muted-foreground mube:md:pb-[max(0.75rem,env(safe-area-inset-bottom))]", children: [_jsx(Icone, { nome: "Cadeado", tamanho: 14 }), L.closed] })), infoAberta && conversa && (_jsx(InfoDaConversa, { conversa: conversa, carregarTickets: ticketsDaConversa, aoAbrirTicket: aoAbrirTicket, utilizadorId: utilizadorId, aoFechar: () => setInfoAberta(false), gestao: fechada || conversa.arquivada
                    ? undefined
                    : {
                        carregar: gestaoDosGrupos,
                        // Na TaskForce muda-se a lista; no geral, quem é decisor (só a gestão; os da Mube são os do projeto).
                        ...(podeGerirOGrupo(conversa)
                            ? {
                                equipa: async (ids) => void (await mudarGrupo(conversa.id, { clientes: ids })),
                                mube: async (ids) => void (await mudarGrupo(conversa.id, { mube: ids })),
                            }
                            : conversa.tipo === "geral" && podeCriarGrupos
                                ? { equipa: mudarDecisores }
                                : {}),
                        ...(podeGerirPermissoes(conversa) ? { permissao: mudarPermissao } : {}),
                    }, onGerir: podeGerirOGrupo(conversa) && !fechada
                    ? () => {
                        setInfoAberta(false);
                        setAGerirGrupo(true);
                    }
                    : undefined })), aGerirGrupo && conversa && podeGerirOGrupo(conversa) && (_jsx(GrupoDaMube, { conversa: conversa, utilizadorId: utilizadorId, carregar: gestaoDosGrupos, onCriar: criarGrupo, onMudar: mudarGrupo, onArquivar: arquivarGrupo, aoFechar: () => setAGerirGrupo(false) })), aApagar && (_jsx(Janela, { titulo: L.delete_title, descricao: L.delete_confirm, largura: "mube:md:w-[420px]", aoFechar: () => setAApagar(null), rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: () => setAApagar(null), children: L.cancel }), _jsx(Botao, { "data-principal": true, estilo: "destrutivo", icone: "Trash", onClick: () => void confirmarApagar(), children: L.delete })] }) }))] }));
}
/** v0.18.0: a lista do @, por cima do compositor. O rato escolhe sem tirar o foco da caixa. */
function ListaDeMencoes({ pessoas, marcada, aoEscolher, aoMarcar, }) {
    return (_jsx("ul", { role: "listbox", "aria-label": L.mention_list, className: "mube:absolute mube:bottom-full mube:left-0 mube:z-20 mube:mb-2 mube:w-72 mube:max-w-full mube:overflow-hidden mube:rounded-xl mube:border mube:border-border mube:bg-card mube:py-1 mube:shadow-lg", children: pessoas.map((p, i) => (_jsxs("li", { role: "option", "aria-selected": i === marcada, onMouseDown: (e) => {
                e.preventDefault();
                aoEscolher(p);
            }, onMouseEnter: () => aoMarcar(i), className: `mube:flex mube:cursor-pointer mube:items-center mube:gap-2.5 mube:px-3 mube:py-1.5 mube:text-body-sm ${i === marcada ? "mube:bg-muted" : ""}`, children: [p.tipo === "mube" ? _jsx(AvatarDaMube, { nome: p.nome, foto: p.foto_url, tamanho: 24 }) : _jsx(Avatar, { nome: p.nome, foto: p.foto_url, tamanho: 24 }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:truncate mube:text-foreground", children: p.nome }), p.tipo === "mube" && _jsx(EtiquetaMube, {})] }, `${p.tipo}:${p.id}`))) }));
}
function BotaoDoCompositor({ icone, rotulo, onClick, desligado }) {
    return (_jsx("button", { type: "button", onClick: onClick, disabled: desligado, title: rotulo, "aria-label": rotulo, className: "mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:transition-colors mube:hover:bg-muted mube:hover:text-foreground mube:disabled:opacity-50", children: _jsx(Icone, { nome: icone }) }));
}
const EMOJIS = ["👍", "🙏", "😀", "😂", "😊", "😍", "🤔", "😅", "😮", "😢", "🎉", "🔥", "✅", "❌", "⚠️", "👀", "💡", "🚀", "👏", "🙌", "❤️", "💪", "👌", "🤝"];
/** No computador, os mais usados; no telemóvel estão no teclado. */
function Emojis({ aoEscolher }) {
    return (_jsx(Flutuante, { className: "mube:w-64 mube:p-2", gatilho: ({ alternar, aberto }) => (_jsx("button", { type: "button", onClick: alternar, "aria-label": L.emoji, title: L.emoji, "aria-expanded": aberto, className: `mube:flex mube:size-10 mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:text-[18px] mube:grayscale mube:transition mube:hover:bg-muted mube:hover:grayscale-0 ${aberto ? "mube:bg-muted mube:grayscale-0" : ""}`, children: "\uD83D\uDE42" })), children: (fechar) => (_jsx("div", { className: "mube:grid mube:grid-cols-8 mube:gap-0.5", children: EMOJIS.map((e) => (_jsx("button", { type: "button", onClick: () => {
                    aoEscolher(e);
                    fechar();
                }, className: "mube:flex mube:size-7 mube:items-center mube:justify-center mube:rounded-md mube:text-[18px] mube:hover:bg-muted", children: e }, e))) })) }));
}
// ─── Quem cria tickets (no cabeçalho de um grupo) ────────────────────────────
/** Como num grupo do WhatsApp: quem tem a permissão dá-a (e tira-a) aos outros. */
function PermissoesDoGrupo({ conversa, utilizadorId, aoMudar }) {
    const avisar = useRecado();
    const [aMudar, setAMudar] = useState(null);
    const pessoas = pessoasDaPermissao(conversa, utilizadorId);
    const mudar = async (id, dar) => {
        setAMudar(id);
        try {
            await aoMudar(id, dar);
        }
        catch (e) {
            avisar(mensagemDoErro(e, L.permissions_error), "erro");
        }
        finally {
            setAMudar(null);
        }
    };
    return (_jsxs(Flutuante, { className: "mube:w-72 mube:p-3", gatilho: (p) => _jsx(BotaoDoCabecalho, { icone: "Key", rotulo: L.permissions_title, ...p }), children: [_jsx("p", { className: "mube:text-label-strong mube:text-foreground", children: L.permissions_title }), _jsx("p", { className: "mube:mt-0.5 mube:mb-2 mube:text-body-xs mube:text-muted-foreground", children: L.permissions_hint }), pessoas.length === 0 ? (_jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.permissions_empty })) : (_jsx("div", { className: "mube:-mx-1.5", children: pessoas.map((p) => (_jsx(LinhaComCaixa, { nome: p.nome, foto: p.fotoUrl, marcada: p.pode, desligada: aMudar !== null, aoMudar: (v) => void mudar(p.id, v), extra: p.pode && p.dadaPor ? `${L.permissions_given_by} ${p.dadaPor}` : null, aMudar: aMudar === p.id }, p.id))) }))] }));
}
// ─── A barra da escolha das mensagens do ticket ──────────────────────────────
/** No lugar do compositor, enquanto se escolhem as mensagens: quantas vão, e o impacto (criar) ou o ticket (acrescentar). */
function BarraDaSelecao({ modo, escolhidas, ids, sugerir, aTratar, carregarTickets, onCriar, onAcrescentar, onCancelar, }) {
    const [impactoEscolhido, setImpacto] = useState(null);
    const [tituloEscrito, setTitulo] = useState(null);
    // A sugestão preenche o que ainda não se escolheu; o que se escreve fica.
    const { sugestao, aPreparar } = useSugestaoDoTicket(ids, modo === "criar" && escolhidas > 0, sugerir);
    const impacto = impactoEscolhido ?? sugestao?.impacto ?? null;
    const titulo = tituloEscrito ?? sugestao?.titulo ?? "";
    const [ticket, setTicket] = useState(null);
    const [lista, setLista] = useState(null);
    const [falhou, setFalhou] = useState(false);
    useEffect(() => {
        if (modo !== "acrescentar")
            return;
        let vivo = true;
        carregarTickets()
            .then((l) => vivo && setLista(l))
            .catch(() => vivo && setFalhou(true));
        return () => {
            vivo = false;
        };
    }, [modo, carregarTickets]);
    const contagem = escolhidas === 0 ? (modo === "criar" ? L.selection_create_hint : L.selection_add_hint) : `${escolhidas} ${escolhidas === 1 ? L.selection_count_one : L.selection_count_many}`;
    const opcao = (escolhida) => `mube:rounded-xl mube:border mube:px-2.5 mube:py-1.5 mube:text-left mube:transition-colors mube:disabled:opacity-60 ${escolhida ? "mube:border-primary mube:bg-primary/10" : "mube:border-border mube:bg-card mube:hover:bg-muted"}`;
    const nota = (t) => _jsx("p", { className: "mube:text-body-xs mube:text-muted-foreground", children: t });
    return (_jsxs("div", { className: "mube:flex mube:shrink-0 mube:flex-col mube:gap-2.5 mube:border-t mube:border-border mube:bg-primary/[0.03] mube:px-4 mube:py-3 mube:pb-[calc(env(safe-area-inset-bottom)+12px)] mube:md:pb-[max(0.75rem,env(safe-area-inset-bottom))]", children: [_jsxs("div", { className: "mube:flex mube:items-center mube:gap-2", children: [_jsx(Icone, { nome: "Kanban", className: "mube:text-primary" }), _jsx("p", { className: `mube:min-w-0 mube:flex-1 mube:text-body-sm ${escolhidas === 0 ? "mube:text-muted-foreground" : "mube:font-medium mube:text-foreground"}`, "aria-live": "polite", children: contagem }), _jsx(Botao, { tamanho: "sm", estilo: "fantasma", onClick: onCancelar, disabled: aTratar, children: L.cancel })] }), modo === "criar" ? (_jsxs(_Fragment, { children: [aPreparar && (_jsxs("p", { className: "mube:flex mube:items-center mube:gap-1.5 mube:text-body-xs mube:text-muted-foreground", "aria-live": "polite", children: [_jsx(Rodinha, {}), L.suggestion_loading] })), sugestao && _jsx(SemelhantesDaSugestao, { semelhantes: sugestao.semelhantes, aTratar: aTratar, onAcrescentar: onAcrescentar }), (sugestao || tituloEscrito !== null) && (_jsxs("label", { className: "mube:flex mube:flex-col mube:gap-1", children: [_jsx("span", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.suggestion_title }), _jsx("input", { value: titulo, onChange: (e) => setTitulo(e.target.value), maxLength: 140, disabled: aTratar, className: "mube:h-9 mube:w-full mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" }), sugestao && tituloEscrito === null && _jsx("span", { className: "mube:text-body-xs mube:text-muted-foreground", children: L.suggestion_hint })] })), nota(L.ticket_impact), _jsx("div", { className: "mube:grid mube:grid-cols-2 mube:gap-2 mube:sm:grid-cols-4", role: "radiogroup", "aria-label": L.ticket_impact, children: IMPACTOS_DO_TICKET.map((i) => (_jsxs("button", { type: "button", role: "radio", "aria-checked": impacto === i.valor, onClick: () => setImpacto(i.valor), disabled: aTratar, className: opcao(impacto === i.valor), children: [_jsx("span", { className: "mube:block mube:text-label-sm mube:text-foreground", children: i.rotulo }), _jsx("span", { className: "mube:block mube:text-body-xs mube:leading-tight mube:text-muted-foreground", children: i.ajuda })] }, i.valor))) }), _jsx("div", { className: "mube:flex mube:justify-end", children: _jsx(Botao, { tamanho: "sm", icone: "Kanban", aCarregar: aTratar, disabled: escolhidas === 0 || !impacto, onClick: () => impacto && onCriar(impacto, titulo), children: L.ticket_create_confirm }) })] })) : (_jsxs(_Fragment, { children: [nota(L.ticket_choose), falhou ? (nota(L.ticket_add_error)) : !lista ? (nota(L.ticket_add_loading)) : lista.length === 0 ? (nota(L.ticket_add_empty)) : (_jsx("div", { className: "mube:flex mube:max-h-40 mube:flex-col mube:gap-1 mube:overflow-y-auto", role: "radiogroup", "aria-label": L.ticket_choose, children: lista.map((t) => (_jsxs("button", { type: "button", role: "radio", "aria-checked": ticket?.numero === t.numero, onClick: () => setTicket(t), disabled: aTratar, className: `${opcao(ticket?.numero === t.numero)} mube:flex mube:w-full mube:items-start mube:gap-2`, children: [_jsx("span", { className: "mube:shrink-0 mube:font-mono mube:text-body-xs mube:text-foreground", children: t.codigo }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:truncate mube:text-body-sm mube:text-foreground", children: t.titulo }), _jsx("span", { className: "mube:shrink-0 mube:text-body-xs mube:text-muted-foreground", children: t.estado_rotulo })] }, t.numero))) })), _jsx("div", { className: "mube:flex mube:justify-end", children: _jsxs(Botao, { tamanho: "sm", icone: "Link", aCarregar: aTratar, disabled: escolhidas === 0 || !ticket, onClick: () => ticket && onAcrescentar(ticket), children: [L.ticket_add_confirm, " ", ticket?.codigo ?? "…"] }) })] }))] }));
}
// ─── Uma mensagem ────────────────────────────────────────────────────────────
const MensagemDaMube = memo(function MensagemDaMube({ mensagem: m, pai, minha, podeEscrever, aSerEditada, podeTickets, aoAbrirTicket, aSelecionar, selecionada, onResponder, onEditar, onApagar, onSelecionar, onAlternar, onDesligarTicket, destacavel, onDestacar, primeira, ultima, comAutor, euId, }) {
    const avisar = useRecado();
    const [menuAberto, setMenuAberto] = useState(false);
    if (m.apagada) {
        return (_jsx("div", { className: `mube:flex mube:py-0.5 ${minha ? "mube:justify-end" : "mube:justify-start"} ${!minha && comAutor ? "mube:pl-10" : ""}`, children: _jsx("p", { className: "mube:rounded-full mube:bg-muted/50 mube:px-3 mube:py-1 mube:text-body-xs mube:text-muted-foreground mube:italic", children: L.deleted_message }) }));
    }
    const daMube = m.autor.tipo === "mube";
    const ticket = m.ticket ?? null;
    const resolvido = ticket ? tomDoTicket(ticket) === "resolvido" : false;
    const selecionavel = podeEntrarNoTicket(m);
    const temImagem = m.anexos.some((a) => a.tipo_mime?.startsWith("image/"));
    // No telemóvel, um pouco mais estreito: as ações ao lado (menu e ticket) cabem no ecrã.
    const largura = temImagem ? "mube:max-w-[68%] mube:lg:max-w-[min(440px,76%)]" : "mube:max-w-[78%] mube:max-lg:max-w-[68%]";
    const copiar = () => {
        if (!m.corpo)
            return;
        navigator.clipboard
            .writeText(m.corpo)
            .then(() => avisar(L.copied))
            .catch(() => avisar(L.copy_error, "erro"));
    };
    const itens = [
        podeEscrever && { icone: "Reply", rotulo: L.reply, aoEscolher: () => onResponder(m) },
        Boolean(m.corpo) && { icone: "Copy", rotulo: L.copy, aoEscolher: copiar },
        destacavel && "separador",
        destacavel && { icone: "Pin", rotulo: estaFixada(m) ? L.unpin : L.pin, aoEscolher: () => onDestacar(m, "fixada", !estaFixada(m)) },
        destacavel && { icone: "Verified", rotulo: eDecisao(m) ? L.undecision : L.decision, aoEscolher: () => onDestacar(m, "decisao", !eDecisao(m)) },
        "separador",
        ...(ticket
            ? [
                aoAbrirTicket && { icone: "Abrir", rotulo: `${L.ticket_open} ${ticket.codigo}`, aoEscolher: () => aoAbrirTicket(ticket.numero) },
                podeTickets && podeDesligarDoTicket(ticket) && { icone: "Close circle", rotulo: L.ticket_unlink, aoEscolher: () => onDesligarTicket(m) },
            ]
            : [
                podeTickets && { icone: "Kanban", rotulo: L.ticket_create, aoEscolher: () => onSelecionar(m, "criar") },
                podeTickets && { icone: "Link", rotulo: L.ticket_add, aoEscolher: () => onSelecionar(m, "acrescentar") },
            ]),
        minha && podeEscrever && "separador",
        minha && podeEscrever && Boolean(m.corpo) && { icone: "Edit", rotulo: L.edit, aoEscolher: () => onEditar(m) },
        minha && podeEscrever && { icone: "Trash", rotulo: L.delete, perigo: true, aoEscolher: () => onApagar(m) },
    ];
    const avatar = daMube ? _jsx(AvatarDaMube, { nome: m.autor.nome, foto: m.autor.foto_url, tamanho: 32 }) : _jsx(Avatar, { nome: m.autor.nome, foto: m.autor.foto_url, tamanho: 32 });
    const balao = minha
        ? `${!primeira ? "mube:rounded-tr-md" : ""} ${ultima ? "mube:rounded-br-sm" : "mube:rounded-br-md"} ${resolvido ? "mube:bg-state-concluida-fg mube:text-card" : "mube:bg-primary mube:text-primary-foreground"}`
        : `${!primeira ? "mube:rounded-tl-md" : ""} ${ultima ? "mube:rounded-bl-sm" : "mube:rounded-bl-md"} ${resolvido ? "mube:bg-state-concluida-bg mube:text-state-concluida-fg" : "mube:bg-muted mube:text-foreground"}`;
    return (_jsxs("div", { className: `mube:group mube:flex mube:items-end mube:gap-2 ${minha ? "mube:justify-end" : ""} ${aSelecionar ? `mube:-mx-2 mube:rounded-xl mube:px-2 mube:py-1 mube:transition-colors ${selecionavel ? "mube:cursor-pointer mube:hover:bg-muted/50" : "mube:opacity-50"} ${selecionada ? "mube:bg-primary/5 mube:ring-1 mube:ring-primary/20" : ""}` : ""}`, onClick: aSelecionar && selecionavel ? () => onAlternar(m) : undefined, title: aSelecionar && !selecionavel && ticket ? L.selection_unavailable : undefined, children: [aSelecionar && (_jsx("span", { className: `mube:self-center ${minha ? "mube:mr-auto" : ""}`, children: _jsx(Caixa, { marcada: selecionada, desligada: !selecionavel, aoMudar: () => onAlternar(m), rotulo: selecionavel ? L.selection_include : L.selection_unavailable }) })), !minha && comAutor && _jsx("div", { className: "mube:w-8 mube:shrink-0", children: ultima && avatar }), _jsxs("div", { className: `${largura} mube:flex mube:min-w-0 mube:flex-col ${minha ? "mube:items-end" : "mube:items-start"}`, children: [_jsxs("div", { className: "mube:relative mube:max-w-full mube:min-w-0", children: [_jsxs("div", { className: `mube:min-w-0 mube:rounded-2xl mube:px-3.5 mube:py-2 ${balao} ${aSerEditada ? "mube:ring-2 mube:ring-primary/60 mube:ring-offset-2 mube:ring-offset-card" : ""} ${aSelecionar ? "mube:pointer-events-none mube:select-none" : ""}`, children: [!minha && comAutor && primeira && (_jsxs("p", { className: "mube:mb-0.5 mube:flex mube:items-center mube:gap-1.5 mube:text-label-sm", children: [_jsx("span", { className: "mube:truncate", children: m.autor.nome || "Utilizador" }), daMube && _jsx(EtiquetaMube, {})] })), pai && (_jsxs("div", { className: `mube:mb-1.5 mube:rounded-lg mube:border-l-2 mube:px-2.5 mube:py-1.5 ${minha ? "mube:border-primary-foreground/40 mube:bg-primary-foreground/15" : "mube:border-primary/30 mube:bg-primary/5"}`, children: [_jsxs("p", { className: `mube:text-body-xs mube:font-semibold ${minha ? "" : "mube:text-primary"}`, children: [L.reply_to, " ", pai.autor.nome] }), _jsx("p", { className: "mube:truncate mube:text-body-xs mube:opacity-80", children: excerto(pai) })] })), m.corpo && _jsx(Markdown, { texto: m.corpo, escuro: minha, mencoes: m.mencoes ?? [], euId: euId }), m.anexos.length > 0 && (_jsx("div", { className: `${m.corpo ? "mube:mt-1.5" : ""} ${minha ? "mube:rounded-lg mube:bg-card mube:p-1 mube:text-foreground" : ""}`, children: _jsx(Anexos, { anexos: m.anexos, compacto: true }) })), _jsxs("div", { className: "mube:mt-0.5 mube:flex mube:items-center mube:justify-end mube:gap-1.5 mube:text-[10px] mube:tabular-nums mube:opacity-70", children: [m.editada && _jsx("span", { children: L.edited }), _jsx("span", { children: horaDe(m.criada_em) })] })] }), _jsxs("div", { className: `mube:absolute mube:top-1/2 mube:flex mube:-translate-y-1/2 mube:items-center mube:transition-opacity ${minha ? "mube:right-full mube:mr-1 mube:flex-row-reverse" : "mube:left-full mube:ml-1"} ${menuAberto ? "mube:opacity-100" : "mube:opacity-0 mube:group-hover:opacity-100 mube:focus-within:opacity-100 mube:max-md:opacity-70"} ${aSelecionar ? "mube:invisible" : ""}`, children: [_jsx(Menu, { rotulo: L.more, icone: "Chevron down", alinhar: minha ? "fim" : "inicio", itens: itens, aoMudar: setMenuAberto }), podeEscrever && (_jsx("button", { type: "button", onClick: () => onResponder(m), title: L.reply, "aria-label": L.reply, className: "mube:flex mube:size-7 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted mube:hover:text-foreground mube:max-md:hidden", children: _jsx(Icone, { nome: "Reply", tamanho: 14 }) })), podeTickets && !ticket && selecionavel && (_jsx("button", { type: "button", onClick: () => onSelecionar(m, "criar"), title: L.ticket_from_message, "aria-label": L.ticket_from_message, className: "mube:flex mube:size-7 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted mube:hover:text-foreground", children: _jsx(Icone, { nome: "Ticket", tamanho: 14 }) }))] })] }), ticket && (_jsx("div", { className: `mube:mt-1 mube:flex ${minha ? "mube:justify-end" : ""}`, children: _jsx(SeloDoTicket, { ticket: ticket, aoAbrir: aoAbrirTicket, titulo: `${ticket.titulo} · ${ticket.origem ? L.ticket_origin_hint : L.ticket_linked_hint}` }) })), _jsx(MarcasDoDestaque, { mensagem: m, minha: minha }), m.reacoes.length > 0 && (_jsx("div", { className: `mube:mt-1 mube:flex mube:flex-wrap mube:gap-1 ${minha ? "mube:justify-end" : ""}`, children: m.reacoes.map((r) => (_jsxs("span", { className: "mube:inline-flex mube:items-center mube:gap-0.5 mube:rounded-full mube:border mube:border-border mube:bg-card mube:px-1.5 mube:py-px mube:text-body-xs", children: [r.emoji, r.total > 1 && _jsx("span", { className: "mube:text-[10px] mube:text-muted-foreground", children: r.total })] }, r.emoji))) }))] })] }));
});
