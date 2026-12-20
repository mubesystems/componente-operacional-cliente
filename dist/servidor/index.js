/**
 * A parte servidor do componente, a instalar no software do cliente (K16,
 * requisito 13 do mapa do v1). Num só Route Handler do Next:
 *
 *   // app/api/mube/[...caminho]/route.ts
 *   import { criarRotasMube, armazemSupabase } from "@mubesystems/componente-operacional/servidor"
 *   export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
 *     utilizador: async () => { … quem tem sessão no software do cliente … },
 *     armazem: armazemSupabase(supabaseComServiceRole),
 *     // conversas: true,   // as conversas com a Mube (v0.6.0), desligadas por omissão
 *     // aoFalhar: (erro, { onde, nivel }) => …,   // as falhas do pacote no registo de erros do software (v0.13.0)
 *   })
 *
 * Desde a 0.13.0, por omissão qualquer pessoa com sessão reporta e vê os seus
 * pedidos; o gestor escolhe em "Acessos" quem vê os de todos, a Drive e as
 * credenciais. O modo anterior pede `relatosAbertos: false` e `proprios: false`.
 *
 * O navegador só fala com estas rotas; a chave do projeto fica aqui (requisito
 * 1). Quem pede é sempre o utilizador da sessão do software do cliente, nunca
 * um id vindo do navegador.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { VERSAO } from "../gerado/versao.js";
import { textoDoMarkdown } from "../markdown.js";
export { armazemEmMemoria, armazemSupabase } from "./armazem.js";
/**
 * v0.18.0: quem avisar de uma mensagem nova. Todas as pessoas do cliente da
 * conversa, menos quem escreveu (como num grupo do WhatsApp). As contas da
 * Mube no software (`contas`: conta → membro) só quando o membro é mencionado:
 * o resto acompanham-no no Operacional. Ninguém é avisado de si próprio.
 */
export function avisoDaMensagem(conversa, mensagem, contas = new Map()) {
    if (mensagem.apagada || mensagem.sistema)
        return { destinatarios: [], mencionados: [] };
    const doAutor = (conta) => mensagem.autor?.tipo === "cliente" ? conta === mensagem.autor.id : contas.get(conta) === mensagem.autor?.id;
    const participantes = (conversa.participantes ?? []).map((p) => p.id).filter((id) => !doAutor(id));
    const mencoes = mensagem.mencoes ?? [];
    const clientes = new Set(mencoes.filter((m) => m.tipo === "cliente").map((m) => m.id));
    const membros = new Set(mencoes.filter((m) => m.tipo === "mube").map((m) => m.id));
    const contasMencionadas = [...contas].filter(([conta, pessoa]) => membros.has(pessoa) && !doAutor(conta)).map(([conta]) => conta);
    const destinatarios = [...new Set([...participantes, ...contasMencionadas])];
    const mencionados = destinatarios.filter((id) => clientes.has(id) || contasMencionadas.includes(id));
    return { destinatarios, mencionados };
}
const HORA_MS = 3_600_000;
const MINUTO_MS = 60_000;
/**
 * v0.13.0: a lista dos tickets volta a perguntar à plataforma o que mudou, no
 * máximo uma vez a cada 30 minutos e só quando alguém a abre: os webhooks que
 * se perderam (o software em baixo) acabam por chegar à cópia.
 */
const RESSINCRONIZAR_MS = 30 * MINUTO_MS;
/** Folga para os relógios do software e da plataforma não baterem certo. */
const FOLGA_MS = 10 * MINUTO_MS;
/**
 * A versão do pacote em que o SQL (\`sql/componente-mube.sql\`) mudou por último.
 * O SQL grava-a em \`mube_estado\`; abaixo dela, o pacote avisa pelo \`aoFalhar\`.
 */
export const VERSAO_DO_SQL = "0.13.0";
/** "0.12.1" < "0.13.0", número a número. */
export function versaoAntes(a, b) {
    const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
    const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        if ((pa[i] ?? 0) !== (pb[i] ?? 0))
            return (pa[i] ?? 0) < (pb[i] ?? 0);
    }
    return false;
}
/** Quanto o webhook espera pelo `aoMudarTicket` antes de responder (a plataforma dá 10 s). */
const GANCHO_MS = 5_000;
/** v0.18.0: as menções que o navegador mandou, só no formato certo (a plataforma confere quem). */
function mencoesDoPedido(v) {
    if (!Array.isArray(v))
        return undefined;
    const certas = v
        .filter((x) => Boolean(x) && (x.tipo === "mube" || x.tipo === "cliente") && typeof x.id === "string" && x.id.length > 0 && x.id.length <= 200)
        .slice(0, 40)
        .map((x) => ({ tipo: x.tipo, id: x.id }));
    return certas.length ? certas : undefined;
}
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
class Falha extends Error {
    estado;
    codigo;
    constructor(estado, codigo, mensagem) {
        super(mensagem);
        this.estado = estado;
        this.codigo = codigo;
    }
}
const json = (corpo, estado = 200) => Response.json(corpo, { status: estado, headers: { "Cache-Control": "no-store" } });
const ESTADOS = {
    relato: "Relato",
    triagem: "Triagem",
    contencao: "Contenção",
    correcao: "Correção",
    em_validacao: "Em Validação",
    aguardando_aceite: "Aguardando Aceite",
    concluida: "Concluída",
    descartada: "Encerrado",
};
export function criarRotasMube(config) {
    const url = (config.url ?? process.env.MUBE_URL ?? "").replace(/\/$/, "");
    const chave = config.chave ?? process.env.MUBE_CHAVE ?? "";
    const clienteId = config.clienteId ?? process.env.MUBE_CLIENTE_ID ?? "";
    const projetoId = config.projetoId ?? process.env.MUBE_PROJETO_ID ?? "";
    const { armazem } = config;
    // v0.13.0: o modo de hoje é o de omissão (ver as opções).
    const relatosAbertos = config.relatosAbertos ?? true;
    const proprios = (config.proprios ?? true) && relatosAbertos;
    /** v0.13.0: uma falha do pacote vai ao registo de erros do software (\`aoFalhar\`) ou, sem ele, ao console. */
    function registar(onde, erro, nivel = "erro") {
        if (config.aoFalhar) {
            try {
                config.aoFalhar(erro, { onde, nivel });
            }
            catch {
                // o registo nunca derruba o pedido
            }
            return;
        }
        console.error(`[mube] ${onde}`, erro);
    }
    // ─── A API da plataforma ──────────────────────────────────────────────────
    async function plataforma(metodo, caminho, corpo) {
        if (!url || !chave || !clienteId || !projetoId)
            throw new Falha(500, "mube_por_configurar", "Faltam MUBE_URL, MUBE_CHAVE, MUBE_CLIENTE_ID ou MUBE_PROJETO_ID.");
        let r;
        try {
            r = await fetch(`${url}/api/v1${caminho}`, {
                method: metodo,
                headers: { Authorization: `Bearer ${chave}`, "X-Mube-Cliente": clienteId, "X-Mube-Projeto": projetoId, "Content-Type": "application/json" },
                body: corpo === undefined ? undefined : JSON.stringify(corpo),
                cache: "no-store",
                signal: AbortSignal.timeout(20000),
            });
        }
        catch {
            throw new Falha(502, "plataforma_indisponivel", "Não foi possível contactar o suporte. Tenta de novo daqui a pouco.");
        }
        const dados = (await r.json().catch(() => null));
        if (!r.ok)
            throw new Falha(r.status, dados?.erro?.codigo ?? "erro", dados?.erro?.mensagem ?? "O suporte não respondeu como esperado.");
        return dados;
    }
    /** Lê o ticket da plataforma e guarda-o na cópia. */
    async function atualizarTicket(numero) {
        const { ticket } = await plataforma("GET", `/tickets/${numero}`);
        await armazem.guardarTickets([semUrls(ticket)]);
        return ticket;
    }
    /**
     * A cópia dos tickets, página a página: todos na primeira vez; depois (v0.13.0)
     * só os que mudaram desde \`desde\` (uma plataforma anterior ignora o filtro e
     * manda todos, o que continua certo).
     */
    async function sincronizar(desde) {
        const comecou = new Date().toISOString();
        let antes = null;
        do {
            const filtros = new URLSearchParams();
            if (antes)
                filtros.set("antes", String(antes));
            if (desde)
                filtros.set("desde", desde);
            const pagina = await plataforma("GET", `/tickets${filtros.toString() ? `?${filtros}` : ""}`);
            await armazem.guardarTickets(pagina.tickets);
            antes = pagina.seguinte;
        } while (antes);
        if (!desde)
            await armazem.marcarSincronizado();
        await armazem.gravarEstado?.("sincronizado_em", comecou);
    }
    /**
     * v0.13.0: se a última sincronização tem mais de 30 minutos, pede à
     * plataforma o que mudou desde então, sem atrasar quem pediu a lista. Um só
     * pedido de cada vez; com a plataforma em baixo, tenta da próxima vez.
     */
    let ressincronizacao = null;
    async function talvezRessincronizar() {
        if (ressincronizacao || !armazem.lerEstado)
            return;
        const ultima = await armazem.lerEstado("sincronizado_em").catch(() => null);
        const em = typeof ultima === "string" ? Date.parse(ultima) : Number.NaN;
        if (!Number.isNaN(em) && Date.now() - em < RESSINCRONIZAR_MS)
            return;
        const desde = Number.isNaN(em) ? undefined : new Date(em - FOLGA_MS).toISOString();
        ressincronizacao = sincronizar(desde)
            .catch((e) => {
            if (!indisponivel(e))
                registar("tickets: a cópia não se ressincronizou", e);
        })
            .finally(() => {
            ressincronizacao = null;
        });
    }
    /**
     * v0.13.0: o SQL do pacote está à altura desta versão? Confere-se uma vez por
     * processo; abaixo, avisa pelo \`aoFalhar\` (o gestor não pode fazer nada; quem
     * mantém o software, sim).
     */
    let sqlConferido = false;
    async function conferirSql() {
        if (sqlConferido || !armazem.lerEstado)
            return;
        sqlConferido = true;
        try {
            const aplicada = await armazem.lerEstado("versao_sql");
            if (typeof aplicada !== "string" || versaoAntes(aplicada, VERSAO_DO_SQL)) {
                registar("sql", new Error(`O SQL do componente da Mube está atrasado (${typeof aplicada === "string" ? aplicada : "sem versão"}; o pacote ${VERSAO} pede ${VERSAO_DO_SQL}). Reaplique dist/sql/componente-mube.sql.`));
            }
        }
        catch (e) {
            registar("sql: não foi possível ler a versão aplicada", e);
        }
    }
    /**
     * v0.13.0 (\`proprios\`): quem comenta, aceita ou recusa um ticket seu pela
     * primeira vez entra na lista de liberados (sem Drive nem credenciais): a
     * plataforma só aceita escrita de quem lá está. A lista vai inteira, por isso
     * em fila, no processo: dois pedidos ao mesmo tempo não se apagam um ao outro.
     */
    let filaDeLiberar = Promise.resolve();
    function garantirLiberado(quem) {
        const vez = filaDeLiberar.then(async () => {
            const atuais = await armazem.liberados();
            if (atuais.some((l) => l.id === quem.id))
                return;
            const equipa = config.equipa ? new Map((await equipaDoCliente()).map((p) => [p.id, p])) : null;
            // Com a equipa do software, quem já não está nela sai da lista (como em Acessos).
            if (equipa && !equipa.has(quem.id))
                throw new Falha(403, "fora_da_equipa", "Não está na equipa deste software.");
            const lista = [...atuais, { id: quem.id, drive: false, credenciais: false }].filter((l) => !equipa || equipa.has(l.id));
            const dados = (id) => {
                const p = equipa?.get(id) ?? (id === quem.id ? quem : null);
                return { id, nome: p?.nome ?? null, email: p?.email ?? null, fotoUrl: p?.fotoUrl ?? null };
            };
            // Primeiro a plataforma: se falhar, a cópia não muda.
            await plataforma("PUT", "/liberados", { utilizadores: lista.map((l) => ({ ...dados(l.id), drive: l.drive, credenciais: l.credenciais })) });
            await armazem.definirLiberados(lista);
        });
        filaDeLiberar = vez.catch(() => undefined);
        return vez;
    }
    // ─── Conversas com a Mube (v0.6.0, D5 a D9) ────────────────────────────────
    /** A cópia das conversas; um armazém feito à mão para a v0.4 não a tem. */
    function copiaDeConversas() {
        const a = armazem;
        const precisa = ["guardarConversas", "conversa", "conversasDe", "participantesDe", "guardarMensagens", "mensagens", "marcarConversaLida", "porLer"];
        if (precisa.some((k) => typeof a[k] !== "function")) {
            throw new Falha(501, "armazem_sem_conversas", "O armazém não guarda conversas. Use o armazemSupabase (ou o armazemEmMemoria) da v0.6.");
        }
        return a;
    }
    /** A cópia é uma conveniência: com a plataforma a responder, falhar a guardar não falha o pedido. */
    async function naCopia(fazer) {
        try {
            await fazer();
        }
        catch (e) {
            registar("conversas: a cópia falhou (o SQL do pacote foi reaplicado?)", e);
        }
    }
    async function avisarSoftware(conversaId, ids) {
        if (!config.aoMudarConversas)
            return;
        try {
            // v0.15.0: as contas da Mube no software que estão nesta conversa (pelo membro da Mube) também ouvem.
            const daMube = await contasDaMubeNaConversa(conversaId);
            await config.aoMudarConversas(conversaId, [...new Set([...ids, ...daMube])]);
        }
        catch (e) {
            registar("aoMudarConversas", e);
        }
    }
    /** A equipa do software (de `config.equipa`), guardada 5 minutos: o contador pergunta muitas vezes. */
    let equipaEmCache = null;
    async function naEquipa(id) {
        if (!config.equipa)
            return true;
        if (!equipaEmCache || Date.now() - equipaEmCache.em > 5 * MINUTO_MS) {
            try {
                equipaEmCache = { ids: new Set((await equipaDoCliente()).map((p) => p.id)), em: Date.now() };
            }
            catch {
                return true;
            }
        }
        return equipaEmCache.ids.has(id);
    }
    // v0.14.0: as contas da Mube no software (sabe-o a plataforma: pelo email de um
    // membro da Mube ou marcadas lá). Nunca contam como pessoas do cliente: ficam
    // fora dos Acessos e das conversas. Chegam na resposta do `PUT /equipa` e
    // guardam-se no armazém, para o processo seguinte já as conhecer.
    let contasDaMube = null;
    async function lerContasDaMube() {
        if (contasDaMube)
            return contasDaMube;
        const guardadas = await armazem.lerEstado?.("contas_da_mube").catch(() => null);
        contasDaMube = new Set(Array.isArray(guardadas) ? guardadas.filter((x) => typeof x === "string") : []);
        return contasDaMube;
    }
    // v0.15.0: de que membro da Mube é cada uma dessas contas (id no software → id da pessoa).
    // Pelas conversas, a conta fala como o próprio membro da Mube (o nome e a marca da Mube),
    // nos grupos em que ele está; o resto (tickets, gerir os grupos) faz-se no Operacional.
    let pessoasDasContas = null;
    async function lerPessoasDasContas() {
        if (pessoasDasContas)
            return pessoasDasContas;
        const guardadas = await armazem.lerEstado?.("contas_da_mube_pessoas").catch(() => null);
        const obj = guardadas && typeof guardadas === "object" && !Array.isArray(guardadas) ? guardadas : {};
        pessoasDasContas = new Map(Object.entries(obj).filter((e) => typeof e[1] === "string"));
        return pessoasDasContas;
    }
    /** O membro da Mube desta conta do software (ou null). */
    async function pessoaDaMubeDaConta(id) {
        if (!(await lerContasDaMube()).has(id))
            return null;
        return (await lerPessoasDasContas()).get(id) ?? null;
    }
    /** As contas da Mube no software cujo membro está nesta conversa (pela cópia). */
    async function contasDaMubeNaConversa(conversaId) {
        const pessoas = await lerPessoasDasContas().catch(() => new Map());
        if (!pessoas.size)
            return [];
        let c = null;
        try {
            c = await copiaDeConversas().conversa(conversaId);
        }
        catch {
            return [];
        }
        if (!c)
            return [];
        const naConversa = new Set([...(c.membros_mube ?? []).map((m) => m.id), ...(c.pessoa_mube ? [c.pessoa_mube.id] : [])]);
        return [...pessoas].filter(([, pessoa]) => naConversa.has(pessoa)).map(([conta]) => conta);
    }
    /** A equipa do software sem as contas da Mube: é esta que os Acessos e as conversas usam. */
    async function equipaDoCliente() {
        if (!config.equipa)
            return [];
        const [equipa, mube] = await Promise.all([config.equipa(), lerContasDaMube()]);
        return mube.size ? equipa.filter((p) => !mube.has(p.id)) : equipa;
    }
    async function enviarEquipa() {
        if (!config.equipa)
            return;
        // Vai a equipa toda: é a plataforma que separa as contas da Mube.
        const equipa = await config.equipa();
        const r = await plataforma("PUT", "/equipa", { utilizadores: equipa.map((p) => ({ id: p.id, nome: p.nome ?? null, email: p.email ?? null, fotoUrl: p.fotoUrl ?? null })) });
        // Uma plataforma anterior não manda o campo: fica o que se sabia.
        if (Array.isArray(r?.da_mube)) {
            const lista = r.da_mube.filter((x) => typeof x === "string");
            contasDaMube = new Set(lista);
            equipaEmCache = null;
            await armazem.gravarEstado?.("contas_da_mube", lista).catch((e) => registar("contas_da_mube", e, "aviso"));
        }
        if (r?.da_mube_pessoas && typeof r.da_mube_pessoas === "object" && !Array.isArray(r.da_mube_pessoas)) {
            const mapa = Object.fromEntries(Object.entries(r.da_mube_pessoas).filter((e) => typeof e[1] === "string"));
            pessoasDasContas = new Map(Object.entries(mapa));
            await armazem.gravarEstado?.("contas_da_mube_pessoas", mapa).catch((e) => registar("contas_da_mube_pessoas", e, "aviso"));
        }
    }
    // D5: declara as capacidades e envia a equipa ao arrancar (no primeiro
    // pedido, sem o atrasar) e de hora a hora. Se a plataforma estiver em baixo,
    // tenta outra vez passado um minuto; nunca rebenta um pedido por isto.
    let ativacao = null;
    let declaradaEm = 0;
    let tentadaEm = 0;
    function ativar() {
        // Sem a opção (nem `false`), o mesmo que a v0.5: não se declara nada.
        if (config.conversas === undefined)
            return null;
        if (ativacao)
            return ativacao;
        const agora = Date.now();
        if (declaradaEm && agora - declaradaEm < HORA_MS)
            return null;
        if (agora - tentadaEm < MINUTO_MS)
            return null;
        tentadaEm = agora;
        ativacao = (async () => {
            // v0.9.0: com as conversas vêm os tickets a partir das mensagens (o software desenha o botão e o chip; GUIA §3.8).
            // v0.10.0: os grupos da gestão, os avisos dos tickets e os destaques (GUIA §3.9).
            const ligadas = Boolean(config.conversas);
            await plataforma("PUT", "/capacidades", {
                versao: VERSAO,
                conversas: ligadas,
                tickets_das_conversas: ligadas,
                grupos_do_cliente: ligadas,
                avisos_de_tickets: ligadas,
                destaques: ligadas,
            });
            if (config.conversas)
                await enviarEquipa();
            if (config.conversas)
                await limparCopia();
            declaradaEm = Date.now();
        })()
            .catch((e) => registar("conversas: não foi possível declarar à plataforma", e, indisponivel(e) ? "aviso" : "erro"))
            .finally(() => {
            ativacao = null;
        });
        return ativacao;
    }
    const indisponivel = (e) => e instanceof Falha && (e.codigo === "plataforma_indisponivel" || e.estado >= 500);
    /** v0.10.0 (`retencaoDias`): a cópia só guarda as mensagens dos últimos N dias. */
    async function limparCopia() {
        const dias = config.retencaoDias;
        if (!dias || !Number.isFinite(dias) || dias < 1)
            return;
        const limpar = armazem.limparMensagensAntes;
        if (!limpar)
            return;
        await limpar(new Date(Date.now() - Math.floor(dias) * 24 * HORA_MS).toISOString()).catch((e) => registar("conversas: a cópia não foi limpa", e));
    }
    /** Um pedido à plataforma que, em baixo, dá 502 com uma frase para a pessoa. */
    async function naPlataforma(metodo, caminho, corpo) {
        try {
            return await plataforma(metodo, caminho, corpo);
        }
        catch (e) {
            if (indisponivel(e))
                throw new Falha(502, "plataforma_indisponivel", "Não foi possível: a Mube não respondeu. Tente de novo daqui a pouco.");
            throw e;
        }
    }
    /** D6: o evento `mensagem` ou `conversa` guardado na cópia, e o aviso ao software. */
    async function guardarEventoDeConversa(tipo, dados) {
        const copia = copiaDeConversas();
        const conversa = dados.conversa;
        if (!conversa?.id)
            return;
        // Quem a via antes também é avisado (ex.: saiu da TaskForce, ou foi arquivada).
        const antes = await copia.participantesDe(conversa.id).catch(() => []);
        await copia.guardarConversas([conversa]);
        if (tipo === "mensagem") {
            const mensagem = dados.mensagem;
            if (mensagem?.id)
                await copia.guardarMensagens([mensagem]);
        }
        await avisarSoftware(conversa.id, [...antes, ...(conversa.participantes ?? []).map((p) => p.id)]);
    }
    /** As rotas `conversas/*` e `equipa-mube`, sempre com a pessoa da sessão (D7). */
    async function rotaDeConversas(request, metodo, partes, quem) {
        if (!config.conversas)
            throw new Falha(404, "rota_inexistente", "Rota desconhecida.");
        const copia = copiaDeConversas();
        // A primeira vez: espera pela declaração, senão a plataforma ainda diz que estão desligadas.
        await ativar();
        // v0.10.0: `gestor` vai com quem age (a plataforma confia no software, como no `id`): só serve para gerir os grupos.
        // v0.11.0: com `grupos`, o software separa quem gere os grupos de quem gere os acessos.
        const gestor = quem.grupos ?? Boolean(quem.gestor);
        const utilizador = { id: quem.id, nome: quem.nome ?? null, email: quem.email ?? null, fotoUrl: quem.fotoUrl ?? null, gestor };
        const doPedido = async () => (await request.json().catch(() => ({})));
        const quemNoUrl = `utilizador=${encodeURIComponent(quem.id)}`;
        const avisar = async (conversaId) => avisarSoftware(conversaId, await copia.participantesDe(conversaId).catch(() => [quem.id]));
        // ─── v0.10.0: grupos da gestão, pesquisa e decisões ───
        if (partes[1] === "gestao" && partes.length === 2 && metodo === "GET") {
            return json(await naPlataforma("GET", `/conversas/gestao?${quemNoUrl}${gestor ? "&gestor=1" : ""}`));
        }
        if (partes[1] === "gestao" && partes.length === 2 && metodo === "PUT") {
            // Quem está no grupo geral é da gestão, não de quem só cria grupos.
            if (!quem.gestor)
                throw new Falha(403, "sem_permissao", "Só a gestão escolhe quem está no grupo geral.");
            const { pessoa, decisor } = await doPedido();
            return json(await naPlataforma("PUT", "/conversas/gestao", { utilizador, pessoa, decisor }));
        }
        if (partes[1] === "pesquisa" && partes.length === 2 && metodo === "GET") {
            const q = new URL(request.url).searchParams.get("q") ?? "";
            if (q.trim().length < 2)
                return json({ resultados: [] });
            return json(await naPlataforma("GET", `/conversas/pesquisa?${quemNoUrl}&q=${encodeURIComponent(q.slice(0, 100))}`));
        }
        if (partes[1] === "decisoes" && partes.length === 2 && metodo === "GET") {
            return json(await naPlataforma("GET", `/conversas/decisoes?${quemNoUrl}`));
        }
        if (partes.length === 1 && metodo === "POST") {
            const { titulo, clientes, mube } = await doPedido();
            const r = await naPlataforma("POST", "/conversas", { utilizador, titulo, clientes, mube });
            await naCopia(() => copia.guardarConversas([r.conversa]));
            await avisarSoftware(r.conversa.id, (r.conversa.participantes ?? []).map((p) => p.id));
            return json(r, 201);
        }
        if (partes[0] === "equipa-mube" && partes.length === 1 && metodo === "GET") {
            try {
                const r = await plataforma("GET", `/equipa-mube?${quemNoUrl}`);
                return json({ membros: r.membros, conversaIndividual: true });
            }
            catch (e) {
                // Quem não pode ter conversa individual não vê os membros da Mube: lista vazia, sem erro.
                if (e instanceof Falha && e.codigo === "sem_conversa_individual")
                    return json({ membros: [], conversaIndividual: false });
                throw e;
            }
        }
        if (partes.length === 1 && metodo === "GET") {
            try {
                const r = await plataforma("GET", `/conversas?${quemNoUrl}${gestor ? "&gestor=1" : ""}`);
                await naCopia(() => copia.guardarConversas(r.conversas));
                return json({ conversas: r.conversas, defasado: false, podeCriarGrupos: gestor && Boolean(r.pode_criar_grupos) });
            }
            catch (e) {
                if (!indisponivel(e))
                    throw e;
                // A plataforma não respondeu: a cópia, com o aviso de que pode estar atrasada.
                const lista = await copia.conversasDe(quem.id);
                const porLer = await copia.porLer(quem.id, lista.map((c) => c.id));
                const conversas = lista
                    .map((c) => ({ ...c, por_ler: porLer.get(c.id) ?? 0 }))
                    .sort((a, b) => (b.ultima_mensagem_em ?? b.criada_em).localeCompare(a.ultima_mensagem_em ?? a.criada_em));
                return json({ conversas, defasado: true });
            }
        }
        if (partes[1] === "individual" && partes.length === 2 && metodo === "POST") {
            const { pessoaId } = await doPedido();
            const r = await plataforma("POST", "/conversas/individual", { utilizador, pessoaId });
            await naCopia(() => copia.guardarConversas([r.conversa]));
            return json(r);
        }
        // Os ficheiros de uma mensagem: basta estar na equipa (não é preciso o suporte).
        if (partes[1] === "ficheiros" && partes.length === 2 && metodo === "POST")
            return json(await enviarFicheiro(request, utilizador, "conversa"), 201);
        // v0.7.0: o contador do menu (`useNaoLidosMube`) lê da cópia, sem ir à
        // plataforma: os eventos `mensagem`/`conversa` do webhook e as leituras
        // (`mube_conversa_leituras`) mantêm-na em dia. Se a cópia falhar (o SQL
        // por reaplicar), pergunta-se à plataforma, como até à 0.6.
        if (partes[1] === "por-ler" && partes.length === 2 && metodo === "GET") {
            let lista;
            let porLer;
            // v0.15.0: a conta de um membro da Mube não está nos participantes da cópia: conta a plataforma.
            if (await pessoaDaMubeDaConta(quem.id)) {
                const r = await plataforma("GET", `/conversas?${quemNoUrl}`);
                return json({ naoLidos: r.conversas.reduce((n, c) => n + (c.por_ler ?? 0), 0), conversas: r.conversas.length, fonte: "plataforma" });
            }
            try {
                lista = await copia.conversasDe(quem.id);
                porLer = await copia.porLer(quem.id, lista.map((c) => c.id));
            }
            catch (e) {
                registar("conversas: o contador não leu a cópia; pergunta à plataforma", e);
                const r = await plataforma("GET", `/conversas?${quemNoUrl}`);
                await naCopia(() => copia.guardarConversas(r.conversas));
                return json({ naoLidos: r.conversas.reduce((n, c) => n + (c.por_ler ?? 0), 0), conversas: r.conversas.length, fonte: "plataforma" });
            }
            // Sem conversas na cópia: quem não está na equipa não tem as conversas ligadas (como a plataforma diria).
            if (!lista.length && !(await naEquipa(quem.id)))
                throw new Falha(403, "fora_da_equipa", "Não está na equipa deste software.");
            return json({ naoLidos: [...porLer.values()].reduce((n, v) => n + v, 0), conversas: lista.length, fonte: "copia" });
        }
        const id = partes[1];
        if (!id || !ID.test(id))
            throw new Falha(404, "conversa_inexistente", "Essa conversa não existe.");
        // v0.10.0: a gestão muda (PATCH) ou arquiva (DELETE) uma TaskForce em que está.
        if (partes.length === 2 && (metodo === "PATCH" || metodo === "DELETE")) {
            const pedido = metodo === "PATCH" ? await doPedido() : {};
            const antes = await copia.participantesDe(id).catch(() => [quem.id]);
            const r = await naPlataforma(metodo, `/conversas/${id}`, {
                utilizador,
                ...(metodo === "PATCH" ? { titulo: pedido.titulo, clientes: pedido.clientes, mube: pedido.mube } : {}),
            });
            if (r.conversa)
                await naCopia(() => copia.guardarConversas([r.conversa]));
            await avisarSoftware(id, [...antes, ...(r.conversa?.participantes.map((p) => p.id) ?? [])]);
            return json(r);
        }
        if (partes[2] === "destaques" && partes.length === 3 && metodo === "GET") {
            return json(await naPlataforma("GET", `/conversas/${id}/destaques?${quemNoUrl}`));
        }
        // v0.10.0: fixar / marcar como decisão.
        if (partes[2] === "mensagens" && partes.length === 5 && ID.test(partes[3]) && partes[4] === "destaque" && metodo === "PUT") {
            const { tipo, ligado } = await doPedido();
            const r = await naPlataforma("PUT", `/conversas/${id}/mensagens/${partes[3]}/destaque`, { utilizador, tipo, ligado });
            if (r.mensagem)
                await naCopia(() => copia.guardarMensagens([r.mensagem]));
            await avisar(id);
            return json(r);
        }
        // v0.10.0: «Está resolvido» / «Ainda não está» no aviso do ticket.
        if (partes[2] === "tickets" && partes.length === 5 && /^\d+$/.test(partes[3]) && (partes[4] === "aceite" || partes[4] === "recusa") && metodo === "POST") {
            const pedido = await doPedido();
            const r = await naPlataforma("POST", `/conversas/${id}/tickets/${partes[3]}/${partes[4]}`, {
                utilizador,
                ...(partes[4] === "recusa" ? { motivo: pedido.motivo, ficheiros: pedido.ficheiros } : {}),
            });
            await avisar(id);
            return json(r);
        }
        // v0.10.0: a sugestão da IA para o ticket (título, impacto, resumo, parecidos).
        if (partes[2] === "ticket" && partes[3] === "sugestao" && partes.length === 4 && metodo === "POST") {
            const { mensagens } = await doPedido();
            return json(await naPlataforma("POST", `/conversas/${id}/ticket/sugestao`, { utilizador, mensagens }));
        }
        if (partes[2] === "mensagens" && partes.length === 3 && metodo === "GET") {
            const antes = new URL(request.url).searchParams.get("antes");
            try {
                const r = await plataforma("GET", `/conversas/${id}/mensagens?${quemNoUrl}${antes ? `&antes=${encodeURIComponent(antes)}` : ""}`);
                await naCopia(async () => {
                    await copia.guardarConversas([r.conversa]);
                    await copia.guardarMensagens(r.mensagens);
                });
                return json({ ...r, defasado: false });
            }
            catch (e) {
                if (!indisponivel(e))
                    throw e;
                const conversa = await copia.conversa(id);
                // D7: na cópia também só vê quem participa.
                if (!conversa || conversa.arquivada || !conversa.participantes.some((p) => p.id === quem.id))
                    throw new Falha(404, "conversa_inexistente", "Essa conversa não existe.");
                const mensagens = await copia.mensagens(id, { antes, limite: 50 });
                return json({ conversa, mensagens, seguinte: mensagens.length === 50 ? mensagens[0].criada_em : null, defasado: true });
            }
        }
        if (partes[2] === "mensagens" && partes.length === 3 && metodo === "POST") {
            const { corpo, respostaA, ficheiros, mencoes } = await doPedido();
            let r;
            try {
                r = await plataforma("POST", `/conversas/${id}/mensagens`, { utilizador, corpo, respostaA: respostaA ?? undefined, ficheiros, mencoes: mencoesDoPedido(mencoes) });
            }
            catch (e) {
                if (indisponivel(e))
                    throw new Falha(502, "plataforma_indisponivel", "A mensagem não foi enviada: a Mube não respondeu. Tente de novo daqui a pouco.");
                throw e;
            }
            await naCopia(() => copia.guardarMensagens([r.mensagem]));
            await avisarSoftware(id, await copia.participantesDe(id).catch(() => [quem.id]));
            return json(r, 201);
        }
        if (partes[2] === "mensagens" && partes.length === 4 && ID.test(partes[3]) && (metodo === "PATCH" || metodo === "DELETE")) {
            const pedido = metodo === "PATCH" ? await doPedido() : {};
            try {
                await plataforma(metodo, `/conversas/${id}/mensagens/${partes[3]}`, { utilizador, ...(metodo === "PATCH" ? { corpo: pedido.corpo } : {}) });
            }
            catch (e) {
                if (indisponivel(e))
                    throw new Falha(502, "plataforma_indisponivel", "Não foi possível mudar a mensagem: a Mube não respondeu. Tente de novo daqui a pouco.");
                throw e;
            }
            // O evento da plataforma traz a mensagem como ficou; até lá, a cópia já mostra a mudança.
            await naCopia(async () => {
                const [atual] = (await copia.mensagens(id, { limite: 500 })).filter((m) => m.id === partes[3]);
                if (atual) {
                    await copia.guardarMensagens([
                        metodo === "DELETE"
                            ? { ...atual, apagada: true, corpo: null, anexos: [], reacoes: [] }
                            : { ...atual, editada: true, corpo: typeof pedido.corpo === "string" ? pedido.corpo : atual.corpo },
                    ]);
                }
            });
            await avisarSoftware(id, await copia.participantesDe(id).catch(() => [quem.id]));
            return json({ ok: true });
        }
        // ─── v0.9.0: tickets a partir das mensagens (sempre em nome da pessoa da sessão) ───
        if (partes[2] === "mensagens" && partes.length === 5 && ID.test(partes[3]) && partes[4] === "ticket" && ["POST", "PUT", "DELETE"].includes(metodo)) {
            const pedido = metodo === "DELETE" ? {} : await doPedido();
            const extra = metodo === "POST" ? { impacto: pedido.impacto, titulo: typeof pedido.titulo === "string" ? pedido.titulo : undefined, mensagens: Array.isArray(pedido.mensagens) ? pedido.mensagens : undefined } : metodo === "PUT" ? { numero: pedido.numero } : {};
            try {
                const r = await plataforma(metodo, `/conversas/${id}/mensagens/${partes[3]}/ticket`, { utilizador, ...extra });
                await avisarSoftware(id, await copia.participantesDe(id).catch(() => [quem.id]));
                return json(r, metodo === "POST" ? 201 : 200);
            }
            catch (e) {
                if (indisponivel(e))
                    throw new Falha(502, "plataforma_indisponivel", "Não foi possível: a Mube não respondeu. Tente de novo daqui a pouco.");
                throw e;
            }
        }
        if (partes[2] === "tickets" && partes.length === 3 && metodo === "GET") {
            try {
                return json(await plataforma("GET", `/conversas/${id}/tickets?${quemNoUrl}`));
            }
            catch (e) {
                if (indisponivel(e))
                    throw new Falha(502, "plataforma_indisponivel", "A Mube não respondeu. Tente de novo daqui a pouco.");
                throw e;
            }
        }
        if (partes[2] === "permissoes" && partes.length === 3 && metodo === "PUT") {
            const pedido = await doPedido();
            try {
                await plataforma("PUT", `/conversas/${id}/permissoes`, { utilizador, alvo: pedido.alvo, criar_tickets: pedido.criar_tickets });
                return json({ ok: true });
            }
            catch (e) {
                if (indisponivel(e))
                    throw new Falha(502, "plataforma_indisponivel", "Não foi possível: a Mube não respondeu. Tente de novo daqui a pouco.");
                throw e;
            }
        }
        if (partes[2] === "lidas" && partes.length === 3 && metodo === "POST") {
            const { ate } = await doPedido();
            // O `ate` (a hora da última mensagem) guarda-se tal como veio: as horas da
            // plataforma têm microssegundos, e cortá-las aos milissegundos deixava a
            // última mensagem por ler no contador da cópia (v0.7.0). Só não se aceita
            // uma hora no futuro (com 5 min de folga para os relógios).
            const lida = typeof ate === "string" ? Date.parse(ate) : Number.NaN;
            const quando = typeof ate === "string" && !Number.isNaN(lida) && lida <= Date.now() + 5 * MINUTO_MS ? ate : new Date().toISOString();
            await naCopia(() => copia.marcarConversaLida(id, quem.id, quando));
            try {
                await plataforma("POST", `/conversas/${id}/lidas`, { utilizador, ate: quando });
            }
            catch (e) {
                // Ler fica registado aqui; a plataforma acerta da próxima vez.
                if (!indisponivel(e))
                    throw e;
                return json({ ok: true, defasado: true });
            }
            return json({ ok: true });
        }
        throw new Falha(404, "rota_inexistente", "Rota desconhecida.");
    }
    // ─── Webhook (S26, S27): a plataforma avisa, a cópia atualiza-se ───────────
    async function webhook(request) {
        const corpo = await request.text();
        const assinatura = request.headers.get("x-mube-assinatura") ?? "";
        const esperada = `sha256=${createHmac("sha256", chave).update(corpo).digest("hex")}`;
        // Requisito 8: só se aceita o que a plataforma assinou com a chave do projeto.
        if (!chave || assinatura.length !== esperada.length || !timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))) {
            return json({ erro: { codigo: "assinatura_invalida", mensagem: "Assinatura inválida." } }, 401);
        }
        const evento = JSON.parse(corpo);
        // D6: as conversas guardam-se pela id da conversa e da mensagem, por isso
        // repetir não duplica; se a cópia falhar, a resposta não é 2xx e a
        // plataforma volta a tentar. Nunca criam avisos do suporte (`mube_notificacoes`).
        if (evento.tipo === "mensagem" || evento.tipo === "conversa") {
            if (config.conversas)
                await guardarEventoDeConversa(evento.tipo, evento.dados);
            // v0.18.0: os avisos de uma mensagem nova, uma vez por evento (a cópia já gravou).
            if (config.conversas && config.aoMensagemNova && evento.tipo === "mensagem" && evento.dados.acao === "nova") {
                if (await armazem.eventoNovo(evento.id))
                    await chamarAoMensagemNova(evento.dados);
            }
            return json({ ok: true });
        }
        // Requisito 9: o mesmo evento pode chegar mais de uma vez.
        if (!(await armazem.eventoNovo(evento.id)))
            return json({ ok: true, repetido: true });
        const ticket = evento.dados.ticket;
        if (ticket) {
            try {
                await atualizarTicket(ticket.numero);
            }
            catch {
                // Sem a leitura, fica pelo menos o estado (e o tipo) que veio no evento.
                if (evento.tipo === "estado") {
                    await armazem.guardarTickets([
                        {
                            numero: ticket.numero,
                            codigo: ticket.codigo,
                            estado: evento.dados.estado,
                            estado_rotulo: ESTADOS[evento.dados.estado],
                        },
                    ]);
                }
            }
        }
        const aviso = notificacaoDoEvento(evento);
        if (aviso)
            await armazem.guardarNotificacao(aviso);
        if (evento.tipo === "estado" && ticket)
            await chamarAoMudarTicket(ticket, evento.dados);
        if (evento.tipo === "sugestao")
            await chamarAoMudarSugestao(evento.dados);
        // 2xx dentro do tempo limite: conta como entregue (S28, S32).
        return json({ ok: true });
    }
    /**
     * v0.7.0: o gancho do software, depois de a cópia se atualizar. Quem
     * relatou vem do evento (a cópia de reserva, quando a leitura
     * falha, não os tem); a cópia só completa o nome. Nunca falha o webhook:
     * o evento já está marcado como visto e não volta a ser tratado.
     */
    async function chamarAoMudarTicket(ticket, dados) {
        if (!config.aoMudarTicket)
            return;
        try {
            const copia = await armazem.ticket(ticket.numero).catch(() => null);
            const doEvento = dados.relatado_por;
            const idDoEvento = typeof doEvento?.id === "string" && doEvento.id ? doEvento.id : null;
            // Uma plataforma anterior à 0.7 não manda `relatado_por`: fica o da cópia.
            const id = doEvento === undefined ? (copia?.relatado_por?.id ?? null) : idDoEvento;
            const relatadoPor = id ? { id, nome: copia?.relatado_por?.id === id ? (copia.relatado_por.nome ?? null) : null } : null;
            const estado = dados.estado;
            const mudanca = {
                ticket: copia ?? { numero: ticket.numero, codigo: ticket.codigo, estado, estado_rotulo: ESTADOS[estado] },
                estado,
                estadoAnterior: dados.estado_anterior ?? null,
                relatadoPor,
            };
            let espera;
            const tempo = new Promise((resolver) => {
                espera = setTimeout(() => resolver("tempo"), GANCHO_MS);
            });
            const fim = await Promise.race([Promise.resolve(config.aoMudarTicket(mudanca)).then(() => "ok"), tempo]).finally(() => clearTimeout(espera));
            if (fim === "tempo")
                registar("aoMudarTicket", new Error(`${ticket.codigo} demorou mais de ${GANCHO_MS / 1000} s; o webhook respondeu sem esperar`), "aviso");
        }
        catch (e) {
            registar("aoMudarTicket", e);
        }
    }
    // ─── O pedido do navegador ────────────────────────────────────────────────
    /** v0.8.0: como o `aoMudarTicket`: espera até 5 s e nunca falha o webhook. */
    async function chamarAoMudarSugestao(dados) {
        if (!config.aoMudarSugestao)
            return;
        try {
            const quem = dados.sugerido_por;
            const mudanca = {
                sugestao: dados.sugestao,
                estado: dados.estado,
                estadoAnterior: dados.estado_anterior ?? null,
                resposta: dados.resposta ?? null,
                sugeridoPor: typeof quem?.id === "string" && quem.id ? { id: quem.id } : null,
            };
            let parar = () => { };
            const tempo = new Promise((resolver) => {
                const id = setTimeout(() => resolver("tempo"), GANCHO_MS);
                parar = () => clearTimeout(id);
            });
            const fim = await Promise.race([Promise.resolve(config.aoMudarSugestao(mudanca)).then(() => "ok"), tempo]).finally(parar);
            if (fim === "tempo")
                registar("aoMudarSugestao", new Error(`${mudanca.sugestao?.codigo} demorou mais de ${GANCHO_MS / 1000} s; o webhook respondeu sem esperar.`), "aviso");
        }
        catch (e) {
            registar("aoMudarSugestao", e);
        }
    }
    /** v0.18.0: como o `aoMudarTicket`: espera até 5 s e nunca falha o webhook. */
    async function chamarAoMensagemNova(evento) {
        if (!config.aoMensagemNova || !evento?.conversa || !evento.mensagem)
            return;
        try {
            const contas = await lerPessoasDasContas().catch(() => new Map());
            const { destinatarios, mencionados } = avisoDaMensagem(evento.conversa, evento.mensagem, contas);
            if (!destinatarios.length)
                return;
            let parar = () => { };
            const tempo = new Promise((resolver) => {
                const id = setTimeout(() => resolver("tempo"), GANCHO_MS);
                parar = () => clearTimeout(id);
            });
            const fim = await Promise.race([
                Promise.resolve(config.aoMensagemNova({ conversa: evento.conversa, mensagem: evento.mensagem, destinatarios, mencionados })).then(() => "ok"),
                tempo,
            ]).finally(parar);
            if (fim === "tempo")
                registar("aoMensagemNova", new Error(`A mensagem ${evento.mensagem.id} demorou mais de ${GANCHO_MS / 1000} s; o webhook respondeu sem esperar.`), "aviso");
        }
        catch (e) {
            registar("aoMensagemNova", e);
        }
    }
    async function tratar(request, contexto) {
        const caminho = ((await contexto.params).caminho ?? []).join("/");
        const metodo = request.method.toUpperCase();
        try {
            if (metodo === "POST" && caminho === "webhook")
                return await webhook(request);
            // D5: com a opção das conversas, declará-las (no primeiro pedido e de hora a hora), sem esperar.
            void ativar();
            // v0.13.0: o SQL à altura do pacote (uma vez por processo, sem esperar).
            void conferirSql();
            const quem = await config.utilizador(request);
            const escolha = quem ? (await armazem.liberados()).find((l) => l.id === quem.id) : undefined;
            const liberado = quem ? (quem.liberado ?? Boolean(escolha)) : false;
            // A Drive só com o suporte; por omissão, quem tem o suporte vê-a.
            const drive = liberado && (quem?.drive ?? escolha?.drive ?? true);
            // As credenciais (S63) também se escolhem por pessoa; por omissão, não.
            const credenciais = liberado && (quem?.credenciais ?? escolha?.credenciais ?? false);
            // v0.20.0: o separador das notificações, por omissão sim; o software pode tirá-lo por pessoa.
            const notificacoes = Boolean(quem) && quem?.notificacoes !== false;
            const gestor = Boolean(quem?.gestor);
            // v0.7.0: com `relatosAbertos`, qualquer pessoa com sessão reporta.
            const podeRelatar = liberado || (relatosAbertos && Boolean(quem));
            // v0.8.0: a permissão de Sugestões, à parte do suporte. Na 0.12, com `proprios`, é o «Ver todos».
            const escolhaDeTodos = quem ? (quem.todos ?? quem.sugestoes ?? (await armazem.acessosSugestoes()).includes(quem.id)) : false;
            // v0.12.0: cada pessoa vê os seus; tudo, o gestor e quem tem «Ver todos».
            const veTickets = proprios ? Boolean(quem) : liberado;
            const veTodos = proprios ? Boolean(quem) && (gestor || escolhaDeTodos) : liberado;
            const comSugestoes = proprios ? Boolean(quem) : escolhaDeTodos;
            const veTodasAsSugestoes = proprios ? veTodos : comSugestoes;
            if (metodo === "GET" && caminho === "sessao") {
                // S65: se já fez o tour, só da cópia do próprio software.
                const tour = quem && (veTickets || gestor) ? await armazem.tour(quem.id).catch(() => null) : null;
                return json({
                    utilizador: quem ? { id: quem.id, nome: quem.nome ?? null } : null,
                    liberado,
                    drive,
                    credenciais,
                    notificacoes,
                    gestor,
                    tour,
                    conversas: Boolean(config.conversas),
                    relatar: podeRelatar,
                    sugestoes: comSugestoes,
                    // v0.12.0: vê os tickets (os seus, ou todos com `todos`).
                    tickets: veTickets,
                    todos: veTodos,
                    // v0.15.0: a conta é de um membro da Mube; nas conversas, as mensagens dele são as «minhas».
                    pessoaDaMube: quem && config.conversas ? await pessoaDaMubeDaConta(quem.id).catch(() => null) : null,
                });
            }
            if (!quem)
                throw new Falha(401, "sem_sessao", "Entre no software para usar o suporte.");
            // O tour guiado (S65): fica marcado aqui, na cópia; o tour em si não pede nada à plataforma.
            if (metodo === "POST" && caminho === "tour") {
                const { estado } = (await request.json().catch(() => ({})));
                if (estado !== "concluido" && estado !== "dispensado")
                    throw new Falha(400, "estado_invalido", "Estado do tour inválido.");
                await armazem.marcarTour(quem.id, estado);
                return json({ ok: true });
            }
            // Acessos: o gestor escolhe, da equipa do software, quem usa o suporte (S14, S18).
            if (caminho === "acessos") {
                if (!gestor)
                    throw new Falha(403, "sem_permissao", "Só quem gere o software escolhe os acessos ao suporte.");
                if (!config.equipa)
                    throw new Falha(501, "equipa_por_configurar", "Falta indicar a equipa do software (opção `equipa`).");
                const equipa = await equipaDoCliente();
                if (metodo === "GET") {
                    const escolhas = new Map((await armazem.liberados()).map((l) => [l.id, l]));
                    const veSugestoes = new Set(await armazem.acessosSugestoes());
                    return json({
                        proprios,
                        equipa: equipa.map((p) => ({
                            ...p,
                            liberado: escolhas.has(p.id),
                            drive: escolhas.get(p.id)?.drive ?? false,
                            credenciais: escolhas.get(p.id)?.credenciais ?? false,
                            sugestoes: veSugestoes.has(p.id),
                            todos: veSugestoes.has(p.id),
                        })),
                    });
                }
                if (metodo === "PUT") {
                    // { acessos: [{ id, drive, credenciais }] }; `{ ids }` (versões anteriores) dá a Drive a todos.
                    const pedido = (await request.json().catch(() => ({})));
                    const lista = Array.isArray(pedido.acessos)
                        ? pedido.acessos
                        : Array.isArray(pedido.ids)
                            ? pedido.ids.map((id) => ({ id, drive: true }))
                            : null;
                    if (!lista || lista.some((a) => !a || typeof a.id !== "string"))
                        throw new Falha(400, "acessos_invalidos", "Indique a lista de pessoas.");
                    const daEquipa = new Map(equipa.map((p) => [p.id, p]));
                    const escolhidos = [
                        ...new Map(lista
                            .filter((a) => daEquipa.has(a.id))
                            .map((a) => [a.id, { id: a.id, drive: a.drive !== false, credenciais: a.credenciais === true }])).values(),
                    ];
                    // Primeiro a plataforma: se falhar, nada muda aqui.
                    await plataforma("PUT", "/liberados", {
                        utilizadores: escolhidos.map((a) => {
                            const p = daEquipa.get(a.id);
                            return { id: p.id, nome: p.nome ?? null, email: p.email ?? null, fotoUrl: p.fotoUrl ?? null, drive: a.drive, credenciais: a.credenciais };
                        }),
                    });
                    await armazem.definirLiberados(escolhidos);
                    // Sem o campo (pacote anterior), a permissão de Sugestões («Ver todos» na 0.12) não muda.
                    const todos = Array.isArray(pedido.todos) ? pedido.todos : pedido.sugestoes;
                    if (Array.isArray(todos))
                        await armazem.definirAcessosSugestoes(todos.filter((id) => typeof id === "string" && daEquipa.has(id)));
                    return json({ liberados: escolhidos.length, comDrive: escolhidos.filter((a) => a.drive).length, comCredenciais: escolhidos.filter((a) => a.credenciais).length });
                }
            }
            // As conversas com a Mube (v0.6.0): não pedem o suporte, só estar na equipa (D3).
            const segmentos = caminho.split("/");
            if (segmentos[0] === "conversas" || segmentos[0] === "equipa-mube")
                return await rotaDeConversas(request, metodo, segmentos, quem);
            // v0.11.0: as reuniões da equipa com a Mube e as entregas, a quem o software as abre. Sem cópia; não pedem o suporte.
            if (metodo === "GET" && caminho === "reunioes") {
                if (!(quem.reunioes ?? gestor))
                    throw new Falha(403, "sem_permissao", "Não tem acesso às reuniões com a Mube.");
                await ativar();
                return json(await naPlataforma("GET", `/reunioes?utilizador=${encodeURIComponent(quem.id)}&gestor=1`));
            }
            if (metodo === "GET" && caminho === "entregas") {
                if (!(quem.entregas ?? gestor))
                    throw new Falha(403, "sem_permissao", "Não tem acesso às entregas deste projeto.");
                return json(await naPlataforma("GET", "/entregas"));
            }
            const utilizador = { id: quem.id, nome: quem.nome ?? null, email: quem.email ?? null, fotoUrl: quem.fotoUrl ?? null };
            const corpo = async () => ({ ...(await request.json().catch(() => ({}))), utilizador });
            // v0.7.0, `relatosAbertos`: quem não está liberado também reporta (e envia
            // os ficheiros do relato). Antes do portão; tudo o resto continua fechado.
            if (!liberado && relatosAbertos && metodo === "POST") {
                if (caminho === "relatos")
                    return await relatar(await corpo(), false);
                // Sem acesso aos tickets, o único envio possível é o de um relato.
                if (caminho === "ficheiros")
                    return json(await enviarFicheiro(request, utilizador, "relato"), 201);
            }
            // v0.8.0: as sugestões são uma permissão à parte do suporte. Sem cópia: leem-se da plataforma.
            if (segmentos[0] === "sugestoes") {
                if (metodo === "GET") {
                    if (!comSugestoes)
                        throw new Falha(403, "sem_permissao", "Não tem acesso às sugestões deste projeto.");
                    const r = (await plataforma("GET", `/${caminho}`));
                    if (veTodasAsSugestoes)
                        return json(r);
                    // v0.12.0: só as que a pessoa fez.
                    const sua = (sg) => sg?.sugerido_por?.id === quem.id;
                    if (Array.isArray(r.sugestoes))
                        return json({ ...r, sugestoes: r.sugestoes.filter(sua) });
                    if (r.sugestao && !sua(r.sugestao))
                        throw new Falha(404, "sugestao_inexistente", "Essa sugestão não existe.");
                    return json(r);
                }
                if (metodo === "POST" && segmentos.length === 1) {
                    if (!comSugestoes && !relatosAbertos)
                        throw new Falha(403, "sem_permissao", "Não tem acesso às sugestões deste projeto.");
                    return json(await plataforma("POST", "/sugestoes", await corpo()), 201);
                }
            }
            if (metodo === "POST" && caminho === "transcricoes") {
                if (!comSugestoes && !podeRelatar)
                    throw new Falha(403, "sem_permissao", "Não pode transcrever áudio neste projeto.");
                return json(await plataforma("POST", "/transcricoes", await corpo()));
            }
            if (!liberado && comSugestoes && metodo === "POST" && caminho === "ficheiros")
                return json(await enviarFicheiro(request, utilizador, "relato"), 201);
            if (!liberado && !veTickets)
                throw new Falha(403, "nao_liberado", "Não tem acesso ao suporte deste projeto.");
            const partes = caminho.split("/");
            // v0.12.0: sem «Ver todos», só os tickets que a pessoa reportou (ou a que juntou um relato).
            const doProprio = (t) => Boolean(t) && (t.relatado_por?.id === quem.id || (t.relatos ?? []).some((r) => r.utilizador?.id === quem.id));
            const exigirOSeu = async (numero) => {
                if (veTodos)
                    return;
                if (!doProprio(await armazem.ticket(numero)))
                    throw new Falha(404, "ticket_inexistente", "Esse ticket não existe.");
            };
            // Tickets: lidos da cópia; o detalhe tenta a plataforma primeiro.
            if (metodo === "GET" && caminho === "tickets") {
                if (!(await armazem.sincronizado()))
                    await sincronizar().catch(() => undefined);
                else
                    await talvezRessincronizar();
                const [todosOsTickets, avisos] = await Promise.all([armazem.tickets(), armazem.notificacoes(quem.id, 300)]);
                const paraEle = filtroDosAvisos(todosOsTickets, quem.id, gestor);
                const porLer = new Set(avisos.filter((n) => !n.lida && n.ticket_numero && paraEle(n)).map((n) => n.ticket_numero));
                const tickets = veTodos ? todosOsTickets : todosOsTickets.filter(doProprio);
                return json({ tickets: tickets.map((t) => ({ ...t, nao_lido: porLer.has(t.numero) })) });
            }
            if (metodo === "GET" && partes[0] === "tickets" && partes.length === 2) {
                const numero = Number(partes[1]);
                await exigirOSeu(numero);
                try {
                    return json({ ticket: await atualizarTicket(numero), defasado: false });
                }
                catch (e) {
                    const copia = await armazem.ticket(numero);
                    if (!copia)
                        throw e;
                    // A plataforma não respondeu: mostra-se a cópia, com o aviso de que pode estar atrasada.
                    return json({ ticket: copia, defasado: true });
                }
            }
            if (metodo === "POST" && caminho === "relatos")
                return await relatar(await corpo(), true);
            if (metodo === "POST" && partes[0] === "tickets" && partes.length === 3 && ["comentarios", "aceite", "recusa"].includes(partes[2])) {
                await exigirOSeu(Number(partes[1]));
                // v0.13.0: a plataforma só aceita escrita de quem está liberado.
                if (proprios && !liberado)
                    await garantirLiberado(quem);
                const r = await plataforma("POST", `/${caminho}`, await corpo());
                await atualizarTicket(Number(partes[1])).catch(() => undefined);
                return json(r, partes[2] === "comentarios" ? 201 : 200);
            }
            // Ficheiros: o corpo é o ficheiro, que segue em stream até ao R2 (sem CORS no navegador).
            if (metodo === "POST" && caminho === "ficheiros")
                return json(await enviarFicheiro(request, utilizador), 201);
            // Drive: só para quem a pode ver; segue para a plataforma, com o utilizador da sessão.
            if (partes[0] === "drive") {
                // S59: a Drive é escolhida por pessoa, entre os liberados.
                if (!drive)
                    throw new Falha(403, "sem_drive", "Não tem acesso à Drive deste projeto.");
                if (metodo === "GET")
                    return json(await plataforma("GET", `/${caminho}${new URL(request.url).search}`));
                if (["POST", "PATCH", "DELETE"].includes(metodo))
                    return json(await plataforma(metodo, `/${caminho}`, await corpo()), metodo === "POST" ? 201 : 200);
            }
            // Credenciais (S63): só para quem as tem; seguem para a plataforma, com o utilizador da sessão. Nunca se guardam aqui, nem os valores.
            if (partes[0] === "credenciais") {
                if (!credenciais)
                    throw new Falha(403, "sem_credenciais", "Não tem acesso às credenciais deste projeto.");
                if (metodo === "GET" && partes.length === 1)
                    return json(await plataforma("GET", "/credenciais"));
                if (metodo === "POST" && partes.length === 1)
                    return json(await plataforma("POST", "/credenciais", await corpo()), 201);
                if (["PUT", "DELETE"].includes(metodo) && partes.length === 2)
                    return json(await plataforma(metodo, `/${caminho}`, await corpo()));
                // Ver o que se enviou: decifrado na plataforma, a pedido, e registado.
                if (metodo === "POST" && partes.length === 3 && partes[2] === "revelar")
                    return json(await plataforma("POST", `/${caminho}`, await corpo()));
            }
            // Notificações: só na cópia. Os pedidos de credenciais só a quem as vê;
            // os avisos de um ticket só a quem tem a ver com ele (e ao gestor).
            if (metodo === "GET" && caminho === "notificacoes") {
                // v0.20.0: sem o separador, nada (e o número dos por ler fica a zero).
                if (!notificacoes)
                    return json({ notificacoes: [] });
                const [tickets, todos] = await Promise.all([armazem.tickets(), armazem.notificacoes(quem.id, 400)]);
                const paraEle = filtroDosAvisos(tickets, quem.id, gestor);
                const avisos = todos.filter((n) => (credenciais || n.tipo !== "credencial") && paraEle(n)).slice(0, 100);
                return json({ notificacoes: avisos.map((n) => paraQuem(n, quem.id)) });
            }
            if (metodo === "POST" && caminho === "notificacoes/lidas") {
                const { ids } = (await request.json().catch(() => ({})));
                await armazem.marcarLidas(quem.id, ids === "todas" || !ids ? "todas" : ids.slice(0, 500));
                return json({ ok: true });
            }
            throw new Falha(404, "rota_inexistente", "Rota desconhecida.");
        }
        catch (e) {
            if (e instanceof Falha)
                return json({ erro: { codigo: e.codigo, mensagem: e.message } }, e.estado);
            registar("pedido", e);
            return json({ erro: { codigo: "interno", mensagem: "Erro inesperado no suporte." } }, 500);
        }
    }
    /**
     * O relato (um erro ou, desde a 0.7, uma sugestão). A cópia guarda sempre o
     * ticket; o aviso "recebido" só a quem o pode ler (um liberado).
     */
    async function relatar(pedido, liberado) {
        const r = await plataforma("POST", "/relatos", pedido);
        await armazem.guardarTickets([semUrls(r.ticket)]);
        if (!r.repetido && liberado) {
            await armazem.guardarNotificacao({
                id: `recebido-${r.ticket.id}`,
                tipo: "recebido",
                ticket_numero: r.ticket.numero,
                titulo: "O seu relato foi recebido",
                corpo: `${r.ticket.codigo} entrou na fila de triagem.`,
                criado_em: new Date().toISOString(),
            });
        }
        return json(r, 201);
    }
    async function enviarFicheiro(request, utilizador, finalidade) {
        if (!request.body)
            throw new Falha(400, "ficheiro_vazio", "O ficheiro veio vazio.");
        let nome = "ficheiro";
        try {
            nome = decodeURIComponent(request.headers.get("x-nome") ?? "").trim().slice(0, 200) || nome;
        }
        catch {
            // nome mal codificado: fica o genérico
        }
        const tipoMime = (request.headers.get("content-type") ?? "").split(";")[0].trim() || "application/octet-stream";
        const tamanho = Number(request.headers.get("content-length") ?? 0);
        const pedido = await plataforma("POST", "/ficheiros", { utilizador, nome, tipoMime, tamanhoBytes: tamanho, ...(finalidade ? { finalidade } : {}) });
        const envio = await fetch(pedido.url_de_envio, {
            method: "PUT",
            headers: { "Content-Type": tipoMime, ...(tamanho ? { "Content-Length": String(tamanho) } : {}) },
            body: request.body,
            // @ts-expect-error -- o fetch do Node precisa de `duplex` para enviar um stream.
            duplex: "half",
        });
        if (!envio.ok)
            throw new Falha(502, "envio_falhou", "Não foi possível guardar o ficheiro. Tenta outra vez.");
        const confirmado = await plataforma("POST", `/ficheiros/${pedido.id}/confirmar`);
        return { id: pedido.id, nome, tipo_mime: tipoMime, tamanho_bytes: confirmado.tamanho_bytes ?? tamanho };
    }
    const rota = (request, contexto) => tratar(request, contexto);
    return { GET: rota, POST: rota, PUT: rota, PATCH: rota, DELETE: rota };
}
/**
 * A lista de quem o software do cliente liberou neste projeto (S14, S18).
 * Chamar quando a lista muda (e uma vez na instalação): quem não vier deixa de
 * estar liberado na plataforma.
 */
export async function sincronizarLiberados(utilizadores, config = {}) {
    const url = (config.url ?? process.env.MUBE_URL ?? "").replace(/\/$/, "");
    const r = await fetch(`${url}/api/v1/liberados`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${config.chave ?? process.env.MUBE_CHAVE ?? ""}`,
            "X-Mube-Cliente": config.clienteId ?? process.env.MUBE_CLIENTE_ID ?? "",
            "X-Mube-Projeto": config.projetoId ?? process.env.MUBE_PROJETO_ID ?? "",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ utilizadores }),
    });
    const dados = await r.json().catch(() => null);
    if (!r.ok)
        throw new Error(dados?.erro?.mensagem ?? `A plataforma respondeu ${r.status}.`);
    return dados;
}
/**
 * A equipa do software do cliente, para as conversas (D3): quem não vier sai
 * da equipa e deixa de ver as conversas. Com `conversas: true` o servidor já a
 * envia ao arrancar e de hora a hora; chamar isto quando a equipa muda.
 */
export async function sincronizarEquipaMube(pessoas, config = {}) {
    const url = (config.url ?? process.env.MUBE_URL ?? "").replace(/\/$/, "");
    const r = await fetch(`${url}/api/v1/equipa`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${config.chave ?? process.env.MUBE_CHAVE ?? ""}`,
            "X-Mube-Cliente": config.clienteId ?? process.env.MUBE_CLIENTE_ID ?? "",
            "X-Mube-Projeto": config.projetoId ?? process.env.MUBE_PROJETO_ID ?? "",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ utilizadores: pessoas.map((p) => ({ id: p.id, nome: p.nome ?? null, email: p.email ?? null, fotoUrl: p.fotoUrl ?? null })) }),
    });
    const dados = await r.json().catch(() => null);
    if (!r.ok)
        throw new Error(dados?.erro?.mensagem ?? `A plataforma respondeu ${r.status}.`);
    return dados;
}
/** As URLs assinadas caducam numa hora: não vale a pena guardá-las na cópia. */
function semUrls(t) {
    const limpar = (f) => {
        const { url: _url, ...resto } = f;
        void _url;
        return resto;
    };
    return {
        ...t,
        relatos: t.relatos?.map((r) => ({ ...r, anexos: r.anexos.map(limpar) })),
        comentarios: t.comentarios?.map((c) => ({ ...c, anexos: c.anexos.map(limpar) })),
    };
}
/**
 * Quem vê cada aviso. Um aviso sem ticket (ex.: um pedido de credencial) é
 * para todos; o de um ticket, para quem o relatou, quem lá comentou do lado
 * do cliente e quem a equipa mencionou. O gestor dos acessos vê todos.
 * Os avisos de estados intermédios, guardados por versões anteriores, já não
 * contam (ver `notificacaoDoEvento`).
 */
function filtroDosAvisos(tickets, utilizadorId, gestor) {
    const interessados = new Map();
    for (const t of tickets) {
        const ids = new Set();
        if (t.relatado_por?.id)
            ids.add(t.relatado_por.id);
        for (const r of t.relatos ?? [])
            if (r.utilizador?.id)
                ids.add(r.utilizador.id);
        for (const c of t.comentarios ?? [])
            if (c.autor.tipo === "cliente")
                ids.add(c.autor.id);
        interessados.set(t.numero, ids);
    }
    return (n) => {
        if (n.tipo === "estado" && n.titulo === "Estado atualizado")
            return false;
        if (gestor || !n.ticket_numero || n.mencionados?.includes(utilizadorId))
            return true;
        // Um ticket que ainda não está na cópia: sem saber de quem é, mostra-se.
        return interessados.get(n.ticket_numero)?.has(utilizadorId) ?? true;
    };
}
/** O aviso como cada pessoa o vê: a resposta em que foi mencionada passa a menção. */
function paraQuem(n, utilizadorId) {
    if (n.tipo !== "comentario" || !n.mencionados?.includes(utilizadorId))
        return n;
    // O código (QRE-12) vem da plataforma e abre o corpo da resposta: "QRE-12: “…”".
    const codigo = n.ticket_numero ? (n.corpo?.match(/^([A-Z][A-Z0-9]{1,5}-\d+):/)?.[1] ?? `#${n.ticket_numero}`) : null;
    return { ...n, tipo: "mencao", titulo: codigo ? `Menção da equipa em ${codigo}` : "Menção da equipa" };
}
/**
 * S19: o que o evento vira na central de notificações do componente. Nunca há
 * aviso interno, nem dos estados intermédios (Triagem, Contenção, Correção,
 * Em Validação): o cliente só é avisado do que lhe pede algo ou fecha o ticket.
 */
function notificacaoDoEvento(evento) {
    // Um aviso sem ticket (ex.: a equipa pediu uma credencial, S63).
    if (evento.tipo === "notificacao") {
        const n = evento.dados.notificacao;
        if (!n?.titulo)
            return null;
        const tipo = n.tipo === "credencial" ? "credencial" : "aviso";
        return { id: evento.id, tipo, ticket_numero: null, titulo: n.titulo.slice(0, 200), corpo: n.corpo?.slice(0, 500) ?? null, criado_em: evento.ocorrido_em };
    }
    // v0.8.0: a decisão sobre uma sugestão; a resposta da Mube é o corpo.
    if (evento.tipo === "sugestao") {
        const s = evento.dados.sugestao;
        if (!s?.codigo)
            return null;
        const resposta = evento.dados.resposta;
        return { id: evento.id, tipo: "aviso", ticket_numero: null, titulo: `Sugestão ${s.codigo}: ${String(evento.dados.estado_rotulo ?? "atualizada")}`, corpo: (resposta ?? s.titulo ?? "").slice(0, 500) || null, criado_em: evento.ocorrido_em };
    }
    const ticket = evento.dados.ticket;
    if (!ticket)
        return null;
    const base = { id: evento.id, ticket_numero: ticket.numero, criado_em: evento.ocorrido_em };
    if (evento.tipo === "estado") {
        const estado = evento.dados.estado;
        if (estado === "concluida")
            return { ...base, tipo: "concluido", titulo: "Ticket concluído", corpo: `${ticket.codigo} foi concluído.` };
        if (estado === "aguardando_aceite")
            return null; // o pedido de aceite tem aviso próprio
        if (estado === "descartada") {
            const descarte = evento.dados.descarte;
            return { ...base, tipo: "estado", titulo: "Ticket encerrado", corpo: `${ticket.codigo} foi encerrado${descarte?.rotulo ? `: ${descarte.rotulo}` : ""}.` };
        }
        return null;
    }
    if (evento.tipo === "comentario_externo") {
        const c = evento.dados.comentario;
        // S74.13: o excerto sem as marcas do Markdown.
        const texto = textoDoMarkdown(c?.corpo, 120);
        // Quem foi mencionado vê este aviso como menção (ver `paraQuem`).
        const mencionados = (c?.mencoes ?? []).map((m) => m.id).filter(Boolean);
        return { ...base, tipo: "comentario", titulo: "Nova resposta da equipa", corpo: `${ticket.codigo}: “${texto}”`, ...(mencionados.length ? { mencionados } : {}) };
    }
    if (evento.tipo === "pedido_aceite") {
        // S32, T1: entrada, lembrete e encerramento.
        const fase = evento.dados.fase;
        const titulo = fase === "lembrete" ? "Lembrete: correção à espera do seu aceite" : fase === "encerramento" ? "Último aviso antes do aceite automático" : "Correção à espera do seu aceite";
        const corpo = fase === "encerramento"
            ? `Sem resposta, ${ticket.codigo} é dado como aceite. Aceite ou recuse agora.`
            : `${ticket.codigo} está pronto para validar. Aceite ou recuse.`;
        return { ...base, tipo: "aceite_pendente", titulo, corpo };
    }
    return null;
}
