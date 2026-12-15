"use client";
/**
 * v0.11.0: as entregas e as reuniões do projeto, para o software desenhar nos
 * ecrãs dele. Só hooks. Leem ao montar e ao voltar à janela (no máximo de
 * minuto a minuto); mudam pouco, por isso não há relógio.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { criarApi, ErroDoSuporte } from "./api.js";
const ESPERA_MS = 60_000;
function useLeitura(base, ler) {
    const api = useMemo(() => criarApi(base), [base]);
    const [estado, setEstado] = useState({ dados: [], aCarregar: true, erro: null, codigo: null });
    const ultima = useRef(0);
    const vez = useRef(0);
    const recarregar = useCallback(async () => {
        const esta = ++vez.current;
        ultima.current = Date.now();
        try {
            const dados = await ler(api);
            if (esta === vez.current)
                setEstado({ dados, aCarregar: false, erro: null, codigo: null });
        }
        catch (e) {
            if (esta !== vez.current)
                return;
            // O que já estava no ecrã fica: uma falha de rede não apaga a lista.
            setEstado((a) => ({ ...a, aCarregar: false, erro: e instanceof Error ? e.message : "Não foi possível carregar.", codigo: e instanceof ErroDoSuporte ? e.codigo : null }));
        }
    }, [api, ler]);
    useEffect(() => {
        const pedidos = vez;
        const aoVoltar = () => {
            if (document.visibilityState === "visible" && Date.now() - ultima.current > ESPERA_MS)
                void recarregar();
        };
        void Promise.resolve().then(recarregar);
        document.addEventListener("visibilitychange", aoVoltar);
        return () => {
            // Uma resposta que chegue depois de sair já não conta.
            pedidos.current++;
            document.removeEventListener("visibilitychange", aoVoltar);
        };
    }, [recarregar]);
    return { ...estado, recarregar };
}
const lerEntregas = async (api) => (await api.entregas()).entregas;
const lerReunioes = async (api) => (await api.reunioes()).reunioes;
/** As entregas publicadas pela Mube. `codigo: "sem_permissao"` a quem o software não as abre. */
export function useEntregasMube({ base = "/api/mube" } = {}) {
    const { dados, ...resto } = useLeitura(base, lerEntregas);
    return { entregas: dados, ...resto };
}
/** As reuniões da equipa com a Mube, por data: do último ano aos próximos 120 dias. `codigo: "sem_permissao"` a quem o software não as abre. */
export function useReunioesMube({ base = "/api/mube" } = {}) {
    const { dados, ...resto } = useLeitura(base, lerReunioes);
    return { reunioes: dados, ...resto };
}
