"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MarcaMube } from "./marca-mube.js";
import { Avatar, Icone } from "./ui.js";
/**
 * O que distingue a Mube no chat do software: é uma empresa de fora (o parceiro
 * tecnológico), por isso leva sempre o logótipo dela e a etiqueta «Mube» — nunca
 * a marca do software.
 */
/** A etiqueta «Mube» ao lado de um nome. */
export function EtiquetaMube() {
    return (_jsxs("span", { className: "mube:inline-flex mube:shrink-0 mube:items-center mube:gap-1 mube:rounded-full mube:border mube:border-border mube:bg-muted mube:px-1.5 mube:py-px mube:text-[9px] mube:leading-none mube:font-semibold mube:tracking-wide mube:text-muted-foreground mube:uppercase", title: "Mube \u2014 empresa externa, o parceiro tecnol\u00F3gico do software", children: [_jsx(MarcaMube, { className: "mube:size-2.5" }), "Mube"] }));
}
/**
 * O avatar de um grupo com a Mube. O geral leva o logótipo; uma TaskForce, o ícone do
 * assunto (v0.15.0: Marketing, Recrutamento, …) com o logótipo da Mube no canto.
 */
export function AvatarDoGrupo({ tamanho = 40, icone = null }) {
    if (!icone) {
        return (_jsx("span", { "aria-hidden": true, style: { width: tamanho, height: tamanho }, className: "mube:flex mube:shrink-0 mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground mube:text-background", children: _jsx(MarcaMube, { className: "mube:size-1/2" }) }));
    }
    const selo = Math.max(14, Math.round(tamanho * 0.4));
    return (_jsxs("span", { "aria-hidden": true, className: "mube:relative mube:block mube:shrink-0", style: { width: tamanho, height: tamanho }, children: [_jsx("span", { className: "mube:flex mube:size-full mube:items-center mube:justify-center mube:rounded-full mube:bg-primary/10 mube:text-primary", children: _jsx(Icone, { nome: icone, tamanho: Math.round(tamanho * 0.48) }) }), _jsx("span", { style: { width: selo, height: selo }, className: "mube:absolute mube:-right-0.5 mube:-bottom-0.5 mube:flex mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground mube:text-background mube:ring-2 mube:ring-card", children: _jsx(MarcaMube, { className: "mube:size-[60%]" }) })] }));
}
/** Uma pessoa da Mube: a fotografia (ou as iniciais) com o logótipo no canto, para nunca se confundir com um colega. */
export function AvatarDaMube({ nome, foto, tamanho = 40 }) {
    const selo = Math.max(14, Math.round(tamanho * 0.4));
    return (_jsxs("span", { className: "mube:relative mube:block mube:shrink-0", style: { width: tamanho, height: tamanho }, children: [_jsx(Avatar, { nome: nome, foto: foto, tamanho: tamanho }), _jsx("span", { "aria-hidden": true, style: { width: selo, height: selo }, className: "mube:absolute mube:-right-0.5 mube:-bottom-0.5 mube:flex mube:items-center mube:justify-center mube:rounded-full mube:bg-foreground mube:text-background mube:ring-2 mube:ring-card", children: _jsx(MarcaMube, { className: "mube:size-[60%]" }) })] }));
}
