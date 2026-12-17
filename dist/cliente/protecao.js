"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Component, Fragment } from "react";
import { useEscuro } from "./componente.js";
import { ErroAoCarregar } from "./ui.js";
/**
 * v0.18.2: uma peça do componente que falha não pode levar a página do
 * software com ela. Cada peça exportada passa por aqui: um erro ao desenhar
 * fica nesta peça (com «Tentar de novo», que a monta outra vez do zero) e o
 * resto do software continua. O erro vai à consola com o nome da peça.
 */
class Barreira extends Component {
    state = { falhou: false, vez: 0 };
    static getDerivedStateFromError() {
        return { falhou: true };
    }
    componentDidCatch(erro, info) {
        console.error(`[mube] ${this.props.nome} falhou ao desenhar:`, erro, info.componentStack);
    }
    tentar = () => this.setState((s) => ({ falhou: false, vez: s.vez + 1 }));
    render() {
        if (this.state.falhou)
            return this.props.alternativa(this.tentar);
        return _jsx(Fragment, { children: this.props.children }, this.state.vez);
    }
}
/** O que fica no lugar de uma peça grande (a página, as conversas, a janela) que falhou. */
function PecaQueFalhou({ tema, className = "", tentar }) {
    const escuro = useEscuro(tema ?? "auto");
    return (_jsx("div", { className: `mube-c ${escuro ? "mube-escuro" : ""} ${className}`, style: { colorScheme: escuro ? "dark" : "light", height: className ? undefined : "100%" }, children: _jsx("div", { className: "mube:flex mube:h-full mube:min-h-60 mube:items-center mube:justify-center mube:bg-background mube:p-6 mube:text-foreground", children: _jsx(ErroAoCarregar, { texto: "Esta parte do suporte teve um problema. O resto do software continua a funcionar.", aoTentar: tentar }) }) }));
}
/**
 * Envolve uma peça exportada. `"cartao"`: no lugar dela, o aviso com «Tentar
 * de novo» (peças que ocupam um ecrã). `"nada"`: some sem aviso (o aviso no
 * canto, o contador do menu, o atalho de relatar), para não tapar a página.
 */
export function protegido(nome, Peca, falha) {
    function Protegida(props) {
        const visual = props;
        return (_jsx(Barreira, { nome: nome, alternativa: (tentar) => (falha === "cartao" ? _jsx(PecaQueFalhou, { tema: visual.tema, className: visual.className, tentar: tentar }) : null), children: _jsx(Peca, { ...props }) }));
    }
    Protegida.displayName = nome;
    return Protegida;
}
