/**
 * As regras do ecrã das conversas (v0.14.0; antes viviam no ERP da Infinity):
 * o que o chat mostra de cada conversa e mensagem. Puras, sem React, para se
 * testarem sem a rede.
 */
/** O nome da Mube, como aparece no chat (é o parceiro tecnológico, não a marca do ERP). */
export const NOME_DA_MUBE = "Mube";
/**
 * O título no chat. O grupo geral e a individual não trazem título da Mube:
 * o geral é «Mube» e a individual o nome do membro da Mube.
 */
export function tituloDaConversaMube(c) {
    if (c.tipo === "geral")
        return NOME_DA_MUBE;
    if (c.tipo === "individual")
        return c.pessoa_mube?.nome?.trim() || NOME_DA_MUBE;
    return c.titulo?.trim() || "TaskForce";
}
/** A linha por baixo do título (na lista sem mensagens, e no cabeçalho). */
export function subtituloDaConversaMube(c) {
    if (c.tipo === "individual")
        return "Conversa com a equipa da Mube";
    const n = c.participantes.length;
    const pessoas = `${n} ${n === 1 ? "pessoa" : "pessoas"} da equipa`;
    return c.tipo === "geral" ? `Grupo geral com a Mube · ${pessoas}` : `TaskForce da Mube · ${pessoas}`;
}
/** A pré-visualização da última mensagem na lista; null sem mensagens. */
export function previaDaConversaMube(c) {
    const u = c.ultima;
    if (!u)
        return null;
    if (u.apagada)
        return "Mensagem apagada";
    const texto = u.excerto?.trim() || "Anexo";
    // Num grupo diz-se quem escreveu; na individual é sempre um dos dois.
    return c.tipo === "individual" || !u.autor ? texto : `${u.autor}: ${texto}`;
}
/** Mensagens por ler (a plataforma manda `por_ler` a quem pede a lista). */
export const porLerDaConversaMube = (c) => c.por_ler ?? 0;
/** Ainda aceita mensagens. Uma TaskForce arquivada fica só para leitura. */
export const aceitaMensagens = (c) => !c?.arquivada;
/**
 * A mensagem é da pessoa com sessão (só essas se editam e apagam). Na conta de um
 * membro da Mube (v0.15.0, `pessoaDaMube`), são as escritas por ele, com a marca da Mube.
 */
export function eMinha(m, utilizadorId, pessoaDaMube) {
    if (pessoaDaMube)
        return m.autor.tipo === "mube" && m.autor.id === pessoaDaMube;
    return m.autor.tipo === "cliente" && m.autor.id === utilizadorId;
}
/**
 * O Markdown das mensagens com uma quebra simples a contar como quebra (como
 * no Operacional e no componente): fora dos blocos de código, cada `\n` sozinho
 * passa a quebra dura. As linhas em branco (parágrafos) ficam iguais.
 */
export function comQuebrasSimples(md) {
    const linhas = md.replace(/\r\n?/g, "\n").split("\n");
    let emCodigo = false;
    return linhas
        .map((linha, i) => {
        if (/^\s*(```|~~~)/.test(linha)) {
            emCodigo = !emCodigo;
            return linha;
        }
        const seguinte = linhas[i + 1];
        const quebra = !emCodigo && seguinte !== undefined && linha.trim() !== "" && seguinte.trim() !== "";
        return quebra ? `${linha.replace(/\s+$/, "")}  ` : linha;
    })
        .join("\n");
}
/** O código de um erro do pacote (a classe dele traz `codigo`); vazio se não tiver. */
export function codigoDoErro(e) {
    return typeof e === "object" && e !== null && "codigo" in e ? String(e.codigo) : "";
}
// ─── Tickets a partir das mensagens (componente v0.9.0, change `conversas-mube-e-tickets`) ───
/** O impacto que se escolhe ao criar o ticket (o mesmo do «Reportar um problema»). */
export const IMPACTOS_DO_TICKET = [
    { valor: "impede", rotulo: "Impede", ajuda: "Não consigo trabalhar" },
    { valor: "contorno", rotulo: "Tem contorno", ajuda: "Dá para continuar de outra forma" },
    { valor: "incomoda", rotulo: "Incomoda", ajuda: "Funciona, mas atrapalha" },
    { valor: "cosmetico", rotulo: "Cosmético", ajuda: "Só o aspeto" },
];
/** Neutro enquanto corre; verde quando concluído; cinzento quando encerrado (descartado). */
export function tomDoTicket(t) {
    if (t.estado === "concluida")
        return "resolvido";
    if (t.estado === "descartada")
        return "encerrado";
    return "aberto";
}
/** O texto do selo por baixo da mensagem: «INF-26 · Correção». */
export const rotuloDoTicket = (t) => `${t.codigo} · ${t.estado_rotulo}`;
/**
 * Pode criar tickets (ou acrescentar a um) a partir das mensagens desta conversa:
 * a Mube deu-lhe a permissão no grupo e a conversa aceita mensagens. Decide a
 * plataforma (`pode_criar_tickets`, só com o pacote ≥ 0.9.0); sem o campo, não.
 */
export function podeCriarTicketsNaConversa(c) {
    return Boolean(c?.pode_criar_tickets) && aceitaMensagens(c);
}
/** «Desligar do ticket»: nunca a mensagem que o criou (a plataforma confere quem ligou). */
export const podeDesligarDoTicket = (t) => !t.origem;
/**
 * «Quem cria tickets» no cabeçalho: só num grupo (geral ou TaskForce) aberto, e
 * só a quem a plataforma manda a lista (`permissoes`: quem a pode dar a alguém).
 */
export function podeGerirPermissoes(c) {
    return Boolean(c && c.tipo !== "individual" && !c.arquivada && Array.isArray(c.permissoes));
}
/** Quem do grupo tem a permissão, para a lista do cabeçalho (os outros participantes, nunca o próprio). */
export function pessoasDaPermissao(c, utilizadorId) {
    const com = new Map((c.permissoes ?? []).map((p) => [p.id, p]));
    return c.participantes
        .filter((p) => p.id !== utilizadorId)
        .map((p) => ({ id: p.id, nome: p.nome?.trim() || "Utilizador", fotoUrl: p.foto_url ?? null, pode: com.has(p.id), dadaPor: com.get(p.id)?.dada_por ?? null }))
        .sort((a, b) => Number(b.pode) - Number(a.pode) || a.nome.localeCompare(b.nome, "pt"));
}
/** Pode entrar num ticket: não está apagada e ainda não tem ticket (uma mensagem só vai para um). */
export const podeEntrarNoTicket = (m) => !m.apagada && !m.ticket;
/**
 * As mensagens escolhidas para o ticket, pela ordem da conversa (a primeira cria
 * o ticket e dá-lhe o título; as outras acrescentam-se). Fica de fora o que entretanto
 * deixou de poder entrar (apagada, ou já num ticket).
 */
export function mensagensDaSelecao(mensagens, ids) {
    const escolhidas = new Set(ids);
    return mensagens.filter((m) => escolhidas.has(m.id) && podeEntrarNoTicket(m));
}
// ─── Grupos da gestão, avisos dos tickets, fixadas e decisões (componente v0.10.0,
// change `conversas-grupos-avisos-e-decisoes`) ───
/** Um aviso automático da Mube sobre um ticket (desenha-se ao centro, sem autor). */
export const eAvisoDoSistema = (m) => Boolean(m.sistema);
/**
 * «Está resolvido» / «Ainda não está» no aviso: só no aviso «pronto para validar»,
 * com o ticket AINDA à espera do aceite (o estado de agora vem em `ticket`), numa
 * conversa aberta, e a quem relatou ou tem a permissão dos tickets no grupo. A
 * plataforma volta a conferir.
 */
export function podeResponderAoAviso(m, c, utilizadorId) {
    if (!m.sistema || m.sistema.estado !== "aguardando_aceite")
        return false;
    if (m.ticket?.estado !== "aguardando_aceite" || !aceitaMensagens(c))
        return false;
    return m.sistema.relatado_por === utilizadorId || Boolean(c?.pode_criar_tickets);
}
/** O motivo de «Ainda não está» tem de dizer alguma coisa (a plataforma pede-o). */
export const motivoValido = (motivo) => motivo.trim().length >= 3;
/** No máximo 3 fixadas por conversa (a quarta tira a mais antiga). */
export const MAXIMO_DE_FIXADAS = 3;
export const estaFixada = (m) => Boolean(m.destaques?.fixada);
export const eDecisao = (m) => Boolean(m.destaques?.decisao);
/** Fixar ou marcar como decisão: quem escreve na conversa, nunca um aviso nem uma apagada. */
export const podeDestacar = (m, podeEscrever) => podeEscrever && !m.sistema && !m.apagada;
/** As fixadas pela ordem em que se fixaram (a mais recente primeiro), no máximo 3. */
export function fixadasPorOrdem(lista) {
    return lista
        .filter(estaFixada)
        .sort((a, b) => (b.destaques?.fixada?.em ?? "").localeCompare(a.destaques?.fixada?.em ?? ""))
        .slice(0, MAXIMO_DE_FIXADAS);
}
/** Uma linha de texto (sem Markdown) para a faixa das fixadas, a pesquisa e as decisões. */
export function textoCorrido(m, max = 140) {
    if (m.apagada)
        return "Mensagem apagada";
    const t = (m.corpo ?? "")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/[*_~`>#]+/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
    if (!t)
        return m.anexos.length ? "Anexo" : "";
    return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
/** A pesquisa só vai à plataforma com 2 letras ou mais. */
export const pesquisaValida = (q) => q.trim().length >= 2;
/** Mudar o nome, as pessoas ou arquivar: uma TaskForce aberta que a plataforma deixa gerir (`pode_gerir`). */
export const podeGerirOGrupo = (c) => Boolean(c && c.tipo === "taskforce" && !c.arquivada && c.pode_gerir);
/** O nome do grupo: 2 a 80 caracteres. */
export const tituloDoGrupoValido = (t) => {
    const n = t.trim().length;
    return n >= 2 && n <= 80;
};
/** As pessoas escolhidas sem repetições e sempre com quem cria (a plataforma também a junta). */
export function pessoasDoGrupo(escolhidas, utilizadorId) {
    return [...new Set([utilizadorId, ...escolhidas])];
}
export const COLUNAS_DO_QUADRO = [
    { chave: "por_tratar", rotulo: "Por tratar", estados: ["relato", "triagem"] },
    { chave: "em_curso", rotulo: "Em curso", estados: ["contencao", "correcao", "em_validacao"] },
    { chave: "para_validar", rotulo: "Para validar", estados: ["aguardando_aceite"] },
    { chave: "fechados", rotulo: "Fechados", estados: ["concluida", "descartada"] },
];
/**
 * Os tickets pelas quatro fases que interessam a quem pediu. Um estado que o
 * ERP ainda não conheça fica em «Em curso»: nunca desaparece do quadro.
 */
export function quadroDosTickets(tickets) {
    const colunaDe = (estado) => COLUNAS_DO_QUADRO.find((c) => c.estados.includes(estado))?.chave ?? "em_curso";
    return COLUNAS_DO_QUADRO.map((c) => ({
        chave: c.chave,
        rotulo: c.rotulo,
        tickets: tickets
            .filter((t) => colunaDe(t.estado) === c.chave)
            .sort((a, b) => (b.atualizado_em ?? "").localeCompare(a.atualizado_em ?? "") || b.numero - a.numero),
    }));
}
/** «3 em aberto · 5 fechados», para a linha dos tickets na informação do grupo. */
export function resumoDosTickets(tickets) {
    if (tickets.length === 0)
        return "Ainda sem tickets";
    const fechados = tickets.filter((t) => t.estado === "concluida" || t.estado === "descartada").length;
    const abertos = tickets.length - fechados;
    return [abertos > 0 && `${abertos} em aberto`, fechados > 0 && `${fechados} ${fechados === 1 ? "fechado" : "fechados"}`].filter(Boolean).join(" · ");
}
// ─── Arrumação do fio e datas (v0.14.0) ──────────────────────────────────────
/** Mensagens da mesma pessoa com mais do que isto de intervalo abrem grupo novo. */
const JANELA_DO_GRUPO_MS = 5 * 60 * 1000;
const PARTES_LISBOA = new Intl.DateTimeFormat("pt-PT", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Lisbon" });
const HORA_LISBOA = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Lisbon" });
/** O dia em Lisboa, «AAAA-MM-DD». */
export function diaEmLisboa(iso) {
    const p = PARTES_LISBOA.formatToParts(typeof iso === "string" ? new Date(iso) : iso);
    const v = (t) => p.find((x) => x.type === t)?.value ?? "";
    return `${v("year")}-${v("month")}-${v("day")}`;
}
/** «14:05», à hora de Lisboa. */
export const horaDe = (iso) => HORA_LISBOA.format(new Date(iso));
const ontemDe = (agora) => diaEmLisboa(new Date(agora.getTime() - 86_400_000));
/** Na lista, como no WhatsApp: hoje → «14:05»; ontem → «Ontem»; antes → «12/12/26». */
export function horaNaLista(iso, agora = new Date()) {
    if (!iso || Number.isNaN(new Date(iso).getTime()))
        return "";
    const dia = diaEmLisboa(iso);
    if (dia === diaEmLisboa(agora))
        return horaDe(iso);
    if (dia === ontemDe(agora))
        return "Ontem";
    const [a, m, d] = dia.split("-");
    return `${d}/${m}/${a.slice(2)}`;
}
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** O separador do dia: «Hoje», «Ontem», «12 de dezembro» (com o ano, se for outro). */
export function rotuloDoDia(iso, agora = new Date()) {
    const dia = diaEmLisboa(iso);
    if (dia === diaEmLisboa(agora))
        return "Hoje";
    if (dia === ontemDe(agora))
        return "Ontem";
    const [a, m, d] = dia.split("-");
    const texto = `${Number(d)} de ${MESES[Number(m) - 1]}`;
    return a === diaEmLisboa(agora).slice(0, 4) ? texto : `${texto} de ${a}`;
}
/**
 * Por dia (em Lisboa) e, dentro de cada dia, em grupos de mensagens seguidas da
 * mesma pessoa: só a primeira mostra o nome e só a última a fotografia. Os
 * avisos e as apagadas ficam sozinhos. Não muda a ordem nem filtra nada.
 */
export function agruparFio(mensagens) {
    const sozinha = (m) => m.apagada || Boolean(m.sistema);
    const continua = (a, b) => `${a.autor.tipo}:${a.autor.id}` === `${b.autor.tipo}:${b.autor.id}` &&
        !sozinha(a) &&
        !sozinha(b) &&
        diaEmLisboa(a.criada_em) === diaEmLisboa(b.criada_em) &&
        new Date(b.criada_em).getTime() - new Date(a.criada_em).getTime() < JANELA_DO_GRUPO_MS;
    const dias = [];
    mensagens.forEach((m, i) => {
        const dia = diaEmLisboa(m.criada_em);
        let atual = dias[dias.length - 1];
        if (!atual || atual.dia !== dia) {
            atual = { dia, iso: m.criada_em, linhas: [] };
            dias.push(atual);
        }
        const antes = mensagens[i - 1];
        const depois = mensagens[i + 1];
        atual.linhas.push({ m, primeira: !antes || !continua(antes, m), ultima: !depois || !continua(m, depois) });
    });
    return dias;
}
/** Colar só imagens (um print) anexa-as; com texto (Word, Excel, Outlook), cola-se o texto. */
export function imagensDoColar(dados, agora = new Date()) {
    if (!dados)
        return [];
    const tipos = Array.from(dados.types ?? []);
    if (tipos.includes("text/plain") || tipos.includes("text/html"))
        return [];
    const imagens = Array.from(dados.files ?? []).filter((f) => f.type.startsWith("image/"));
    const [a, m, d] = diaEmLisboa(agora).split("-");
    const [h, min] = horaDe(agora.toISOString()).split(":");
    return imagens.map((f, i) => {
        const ext = f.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
        const nome = `imagem-colada-${d}-${m}-${a}-${h}-${min}${imagens.length > 1 ? `-${i + 1}` : ""}.${ext}`;
        return new File([f], nome, { type: f.type });
    });
}
/**
 * v0.15.0: o ícone de um grupo, pelo nome (o geral fica com o logótipo da Mube).
 * Só nomes de ícones que o pacote traz; um nome que não se reconhece fica com as pessoas.
 */
const ICONES_DOS_GRUPOS = [
    [/marketing|redes sociais|comunica|publicidade|anuncio|campanha/, "Megafone"],
    [/recrut|recursos humanos|\brh\b|contrata/, "User check"],
    [/process|juridic|legal|escritura|documenta/, "Juridico"],
    [/financ|fatura|contabil|pagamento|tesouraria/, "Financeiro"],
    [/\bcrm\b|lead|vendas|comercial|cliente/, "Objetivo"],
    [/\bbot\b|robo|assistente|\bia\b|inteligencia artificial|automa/, "Robo"],
    [/imov|angaria|casa/, "Home"],
    [/suporte|tecnic|\bbug|erro/, "Suporte"],
    [/\bsite\b|website|\bweb\b/, "Globo"],
];
export function iconeDoGrupo(c) {
    if (c.tipo !== "taskforce")
        return null;
    const t = (c.titulo ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    return ICONES_DOS_GRUPOS.find(([re]) => re.test(t))?.[1] ?? "Users";
}
const normal = (s) => s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
/**
 * Quem se pode mencionar numa conversa: as pessoas do cliente e os membros da
 * Mube dela, sem quem escreve (`eu`: o id do software, ou o membro da Mube
 * quando a conta é dele). Sem repetidos.
 */
export function pessoasDaConversaParaMencionar(c, eu) {
    if (!c)
        return [];
    const lista = [
        ...(c.participantes ?? []).map((p) => ({ tipo: "cliente", id: p.id, nome: p.nome, foto_url: p.foto_url })),
        ...[...(c.membros_mube ?? []), ...(c.pessoa_mube ? [c.pessoa_mube] : [])].map((p) => ({ tipo: "mube", id: p.id, nome: p.nome, foto_url: p.foto_url })),
    ];
    const vistas = new Set();
    return lista.filter((p) => {
        const chave = `${p.tipo}:${p.id}`;
        if (vistas.has(chave) || !p.nome)
            return false;
        vistas.add(chave);
        return !(p.tipo === "cliente" ? p.id === eu.utilizadorId : p.id === eu.pessoaDaMube);
    });
}
/**
 * A menção a ser escrita: o `@` antes do cursor, no início ou depois de um
 * espaço, e o que já se escreveu a seguir (até 40 caracteres, sem mudar de
 * linha). Null quando não há nenhuma.
 */
export function mencaoEmCurso(texto, cursor) {
    const antes = texto.slice(0, Math.max(0, cursor));
    const i = antes.lastIndexOf("@");
    if (i < 0 || (i > 0 && !/\s/.test(antes[i - 1])))
        return null;
    const termo = antes.slice(i + 1);
    if (termo.length > 40 || /[\n@]/.test(termo) || /^\s/.test(termo))
        return null;
    return { inicio: i, termo };
}
/** As pessoas que casam com o que se escreveu depois do `@` (sem acentos): primeiro quem tem uma palavra a começar assim. */
export function pessoasParaMencionar(pessoas, termo, limite = 6) {
    const t = normal(termo.trim());
    const primeiro = [];
    const depois = [];
    for (const p of pessoas) {
        const n = normal(p.nome);
        if (!t || n.startsWith(t) || n.split(/\s+/).some((w) => w.startsWith(t)))
            primeiro.push(p);
        else if (n.includes(t))
            depois.push(p);
    }
    return [...primeiro, ...depois].slice(0, limite);
}
/** Troca o `@termo` em curso por `@Nome ` e diz onde fica o cursor. */
export function inserirMencao(texto, inicio, cursor, nome) {
    const resto = texto.slice(cursor).replace(/^\s/, "");
    return { texto: `${texto.slice(0, inicio)}@${nome} ${resto}`, cursor: inicio + nome.length + 2 };
}
/** As menções escolhidas cujo `@Nome` ficou no texto (as apagadas não vão). Só `tipo` e `id`. */
export function mencoesNoTexto(texto, escolhidas) {
    const vistas = new Set();
    return escolhidas
        .filter((p) => texto.includes(`@${p.nome}`))
        .filter((p) => !vistas.has(`${p.tipo}:${p.id}`) && Boolean(vistas.add(`${p.tipo}:${p.id}`)))
        .map((p) => ({ tipo: p.tipo, id: p.id }));
}
