"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { TEXTOS as L } from "./chat-textos.js";
import { IMPACTOS_DO_TICKET, imagensDoColar } from "./conversas-regras.js";
import { Ficheiro } from "./ficheiros.js";
import { Botao, Icone, Janela } from "./ui.js";
/**
 * v0.16.0: «Reportar um problema» dentro da conversa (o botão preto do compositor).
 * A descrição e os anexos ficam como uma mensagem da conversa e o ticket nasce
 * dela — o selo, o estado e os avisos aparecem no chat, como num ticket criado
 * a partir das mensagens.
 */
export async function reportarNaConversa(acoes, descricao, anexos, impacto) {
    let mensagem;
    try {
        const ficheiros = await Promise.all(anexos.map((f) => acoes.enviarFicheiro(f, f.name)));
        mensagem = await acoes.enviar(descricao.trim(), { ficheiros: ficheiros.map((f) => f.id) });
    }
    catch (erro) {
        return { ok: false, mensagemEnviada: false, erro };
    }
    try {
        const r = await acoes.criarTicket(mensagem.id, impacto);
        return { ok: true, codigo: r.codigo, repetido: r.repetido };
    }
    catch (erro) {
        return { ok: false, mensagemEnviada: true, erro };
    }
}
export function ReportarNaConversa({ acoes, aoFechar, aoTerminar }) {
    const [descricao, setDescricao] = useState("");
    const [anexos, setAnexos] = useState([]);
    const [impacto, setImpacto] = useState(null);
    const [aEnviar, setAEnviar] = useState(false);
    const ficheirosRef = useRef(null);
    const juntar = (files) => files.length && setAnexos((a) => [...a, ...files]);
    const pronto = descricao.trim().length >= 3 && impacto !== null && !aEnviar;
    const submeter = async () => {
        if (!pronto || !impacto)
            return;
        setAEnviar(true);
        const r = await reportarNaConversa(acoes, descricao, anexos, impacto);
        setAEnviar(false);
        // Sem a mensagem, fica tudo no ecrã para tentar de novo.
        if (!r.ok && !r.mensagemEnviada)
            return aoTerminar(r);
        aoTerminar(r);
        aoFechar();
    };
    const opcao = (escolhida) => `mube:rounded-xl mube:border mube:px-2.5 mube:py-1.5 mube:text-left mube:transition-colors mube:disabled:opacity-60 ${escolhida ? "mube:border-primary mube:bg-primary/10" : "mube:border-border mube:bg-card mube:hover:bg-muted"}`;
    const rotulo = (t) => _jsx("span", { className: "mube:text-label-sm mube:text-foreground", children: t });
    return (_jsxs(Janela, { titulo: L.report_problem, descricao: L.report_hint, aoFechar: () => !aEnviar && aoFechar(), rodape: _jsxs(_Fragment, { children: [_jsx(Botao, { estilo: "secundario", onClick: aoFechar, disabled: aEnviar, children: L.cancel }), _jsx(Botao, { icone: "Ticket", "data-principal": true, aCarregar: aEnviar, disabled: !pronto, onClick: () => void submeter(), children: L.ticket_create_confirm })] }), children: [_jsxs("label", { className: "mube:flex mube:flex-col mube:gap-1.5", children: [rotulo(L.report_description), _jsx("textarea", { "data-foco": true, value: descricao, onChange: (e) => setDescricao(e.target.value), onPaste: (e) => {
                            const imagens = imagensDoColar(e.clipboardData);
                            if (!imagens.length)
                                return;
                            e.preventDefault();
                            juntar(imagens);
                        }, placeholder: L.report_placeholder, rows: 5, maxLength: 10000, disabled: aEnviar, className: "mube:min-h-28 mube:w-full mube:resize-y mube:rounded-xl mube:border mube:border-input mube:bg-card mube:px-3 mube:py-2 mube:text-body-sm mube:text-foreground mube:outline-none mube:focus-visible:shadow-input-focus" })] }), _jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1.5", onDragOver: (e) => e.dataTransfer.types.includes("Files") && e.preventDefault(), onDrop: (e) => {
                    if (aEnviar || !e.dataTransfer.files.length)
                        return;
                    e.preventDefault();
                    juntar(Array.from(e.dataTransfer.files));
                }, children: [rotulo(L.report_files), _jsx("input", { ref: ficheirosRef, type: "file", multiple: true, hidden: true, onChange: (e) => {
                            juntar(Array.from(e.target.files ?? []));
                            e.target.value = "";
                        } }), anexos.length > 0 && (_jsx("ul", { className: "mube:flex mube:flex-wrap mube:gap-2", children: anexos.map((f, i) => (_jsxs("li", { className: "mube:flex mube:max-w-60 mube:items-center mube:gap-2 mube:rounded-xl mube:border mube:border-border mube:bg-card mube:py-1 mube:pr-1 mube:pl-1.5", children: [_jsx(Ficheiro, { nome: f.name, tipoMime: f.type, tamanho: 28 }), _jsx("span", { className: "mube:min-w-0 mube:flex-1 mube:truncate mube:text-body-xs mube:text-foreground", children: f.name }), _jsx("button", { type: "button", disabled: aEnviar, onClick: () => setAnexos((a) => a.filter((_, j) => j !== i)), "aria-label": `${L.remove_file} ${f.name}`, className: "mube:flex mube:size-6 mube:items-center mube:justify-center mube:rounded-full mube:text-muted-foreground mube:hover:bg-muted", children: _jsx(Icone, { nome: "X", tamanho: 12 }) })] }, `${f.name}-${i}`))) })), _jsxs("button", { type: "button", onClick: () => ficheirosRef.current?.click(), disabled: aEnviar, className: "mube:flex mube:items-center mube:justify-center mube:gap-2 mube:rounded-xl mube:border mube:border-dashed mube:border-border mube:bg-muted/40 mube:px-3 mube:py-3 mube:text-body-sm mube:text-muted-foreground mube:hover:bg-muted", children: [_jsx(Icone, { nome: "Attachment", tamanho: 16 }), L.report_add_files] })] }), _jsxs("div", { className: "mube:flex mube:flex-col mube:gap-1.5", children: [rotulo(L.ticket_impact), _jsx("div", { className: "mube:grid mube:grid-cols-2 mube:gap-2", role: "radiogroup", "aria-label": L.ticket_impact, children: IMPACTOS_DO_TICKET.map((i) => (_jsxs("button", { type: "button", role: "radio", "aria-checked": impacto === i.valor, onClick: () => setImpacto(i.valor), disabled: aEnviar, className: opcao(impacto === i.valor), children: [_jsx("span", { className: "mube:block mube:text-label-sm mube:text-foreground", children: i.rotulo }), _jsx("span", { className: "mube:block mube:text-body-xs mube:leading-tight mube:text-muted-foreground", children: i.ajuda })] }, i.valor))) })] })] }));
}
