"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Camada, Icone } from "./ui.js";
const Ctx = createContext(() => { });
export const useRecado = () => useContext(Ctx);
/** A mensagem de um erro do pacote (já em PT-PT) ou a de omissão. */
export const mensagemDoErro = (e, omissao) => (e instanceof Error && e.message ? e.message : omissao);
export function Recados({ children }) {
    const [recado, setRecado] = useState(null);
    const relogio = useRef(null);
    const avisar = useCallback((texto, tom = "ok") => {
        if (relogio.current)
            window.clearTimeout(relogio.current);
        setRecado({ id: Date.now(), texto, tom });
        relogio.current = window.setTimeout(() => setRecado(null), tom === "erro" ? 6000 : 4000);
    }, []);
    useEffect(() => () => {
        if (relogio.current)
            window.clearTimeout(relogio.current);
    }, []);
    const icone = recado?.tom === "erro" || recado?.tom === "aviso" ? "Alert" : recado?.tom === "info" ? "Bell" : "Check circle";
    return (_jsxs(Ctx.Provider, { value: avisar, children: [children, recado && (_jsx(Camada, { children: _jsx("div", { className: "mube:pointer-events-none mube:fixed mube:inset-x-0 mube:bottom-[calc(env(safe-area-inset-bottom)+24px)] mube:z-[2147483004] mube:flex mube:justify-center mube:px-4", children: _jsxs("p", { role: recado.tom === "erro" ? "alert" : "status", className: `mube:pointer-events-auto mube:flex mube:max-w-md mube:items-start mube:gap-2 mube:rounded-2xl mube:px-4 mube:py-2.5 mube:text-body-sm mube:shadow-soft-5 mube:animar-entrar ${recado.tom === "erro" ? "mube:bg-destructive mube:text-destructive-foreground" : "mube:bg-foreground mube:text-background"}`, children: [_jsx(Icone, { nome: icone, className: "mube:mt-0.5" }), _jsx("span", { children: recado.texto })] }, recado.id) }) }))] }));
}
