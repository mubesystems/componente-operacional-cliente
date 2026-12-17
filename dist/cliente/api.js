export class ErroDoSuporte extends Error {
    codigo;
    estado;
    constructor(mensagem, codigo, estado) {
        super(mensagem);
        this.codigo = codigo;
        this.estado = estado;
    }
}
/** O navegador só fala com a parte servidor do software do cliente (nunca com a plataforma). */
export function criarApi(base) {
    const raiz = base.replace(/\/$/, "");
    async function pedir(metodo, caminho, corpo) {
        let r;
        try {
            r = await fetch(`${raiz}/${caminho}`, {
                method: metodo,
                headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
                body: corpo === undefined ? undefined : JSON.stringify(corpo),
                credentials: "same-origin",
                cache: "no-store",
            });
        }
        catch {
            throw new ErroDoSuporte("Sem ligação. Verifique a internet e tente de novo.", "sem_ligacao", 0);
        }
        const dados = (await r.json().catch(() => null));
        if (!r.ok)
            throw new ErroDoSuporte(dados?.erro?.mensagem ?? "Não foi possível concluir. Tente de novo.", dados?.erro?.codigo ?? "erro", r.status);
        return dados;
    }
    /** Envia o ficheiro pela parte servidor, que o passa ao armazenamento. Com progresso. */
    function enviar(ficheiro, nome, aoProgresso, sinal, caminho = "ficheiros") {
        return new Promise((resolver, rejeitar) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", `${raiz}/${caminho}`);
            xhr.setRequestHeader("Content-Type", ficheiro.type || "application/octet-stream");
            xhr.setRequestHeader("X-Nome", encodeURIComponent(nome));
            xhr.upload.onprogress = (e) => e.lengthComputable && aoProgresso?.(e.loaded / e.total);
            xhr.onload = () => {
                const dados = (() => {
                    try {
                        return JSON.parse(xhr.responseText);
                    }
                    catch {
                        return null;
                    }
                })();
                if (xhr.status >= 200 && xhr.status < 300)
                    resolver(dados);
                else
                    rejeitar(new ErroDoSuporte(dados?.erro?.mensagem ?? "O envio falhou.", dados?.erro?.codigo ?? "envio_falhou", xhr.status));
            };
            xhr.onerror = () => rejeitar(new ErroDoSuporte("O envio falhou. Verifique a ligação.", "sem_ligacao", 0));
            xhr.onabort = () => rejeitar(new ErroDoSuporte("Envio cancelado.", "cancelado", 0));
            sinal?.addEventListener("abort", () => xhr.abort());
            xhr.send(ficheiro);
        });
    }
    return {
        sessao: () => pedir("GET", "sessao"),
        tickets: () => pedir("GET", "tickets"),
        ticket: (numero) => pedir("GET", `tickets/${numero}`),
        relatar: (corpo) => pedir("POST", "relatos", corpo),
        sugestoes: () => pedir("GET", "sugestoes"),
        sugestao: (numero) => pedir("GET", `sugestoes/${numero}`),
        sugerir: (corpo) => pedir("POST", "sugestoes", corpo),
        /** O texto de um áudio já enviado (v0.8.0). */
        transcrever: (ficheiro) => pedir("POST", "transcricoes", { ficheiro }),
        comentar: (numero, corpo, respostaA, ficheiros = []) => pedir("POST", `tickets/${numero}/comentarios`, { corpo, respostaA: respostaA ?? undefined, ficheiros }),
        aceitar: (numero) => pedir("POST", `tickets/${numero}/aceite`, {}),
        recusar: (numero, motivo, ficheiros) => pedir("POST", `tickets/${numero}/recusa`, { motivo, ficheiros }),
        drive: () => pedir("GET", "drive"),
        criarPasta: (nome, pastaId) => pedir("POST", "drive/pastas", { nome, pastaId }),
        porNaDrive: (ficheiroId, pastaId) => pedir("POST", "drive/itens", { ficheiroId, pastaId }),
        mudar: (tipo, id, mudanca) => pedir("PATCH", `drive/${tipo === "pasta" ? "pastas" : "itens"}/${id}`, mudanca),
        apagar: (tipo, id) => pedir("DELETE", `drive/${tipo === "pasta" ? "pastas" : "itens"}/${id}`, {}),
        urlDoItem: (id, descarregar = false) => pedir("GET", `drive/itens/${id}/url${descarregar ? "?descarregar=1" : ""}`),
        notificacoes: () => pedir("GET", "notificacoes"),
        marcarLidas: (ids) => pedir("POST", "notificacoes/lidas", { ids }),
        acessos: () => pedir("GET", "acessos"),
        definirAcessos: (acessos, sugestoes) => pedir("PUT", "acessos", { acessos, sugestoes }),
        credenciais: () => pedir("GET", "credenciais"),
        marcarTour: (estado) => pedir("POST", "tour", { estado }),
        enviarCredencial: (corpo) => pedir("POST", "credenciais", corpo),
        editarCredencial: (id, corpo) => pedir("PUT", `credenciais/${id}`, corpo),
        revelarCredencial: (id) => pedir("POST", `credenciais/${id}/revelar`, {}),
        retirarCredencial: (id) => pedir("DELETE", `credenciais/${id}`, {}),
        enviar,
        // Conversas com a Mube (v0.6.0)
        conversas: () => pedir("GET", "conversas"),
        /** v0.7.0: o número por ler, contado na cópia do servidor do software (sem ir à plataforma). */
        porLerConversas: () => pedir("GET", "conversas/por-ler"),
        equipaMube: () => pedir("GET", "equipa-mube"),
        mensagens: (conversaId, antes) => pedir("GET", `conversas/${conversaId}/mensagens${antes ? `?antes=${encodeURIComponent(antes)}` : ""}`),
        escrever: (conversaId, corpo, opcoes = {}) => pedir("POST", `conversas/${conversaId}/mensagens`, {
            corpo,
            respostaA: opcoes.respostaA ?? undefined,
            ficheiros: opcoes.ficheiros ?? [],
            // v0.18.0: quem foi mencionado (só se houver).
            ...(opcoes.mencoes?.length ? { mencoes: opcoes.mencoes } : {}),
        }),
        editarMensagem: (conversaId, mensagemId, corpo) => pedir("PATCH", `conversas/${conversaId}/mensagens/${mensagemId}`, { corpo }),
        apagarMensagem: (conversaId, mensagemId) => pedir("DELETE", `conversas/${conversaId}/mensagens/${mensagemId}`, {}),
        marcarConversaLida: (conversaId, ate) => pedir("POST", `conversas/${conversaId}/lidas`, ate ? { ate } : {}),
        abrirIndividual: (pessoaId) => pedir("POST", "conversas/individual", { pessoaId }),
        // v0.9.0: tickets a partir das mensagens.
        // v0.11.2: `outras` entram no mesmo ticket, no mesmo pedido.
        criarTicket: (conversaId, mensagemId, impacto, titulo, outras = []) => pedir("POST", `conversas/${conversaId}/mensagens/${mensagemId}/ticket`, {
            impacto,
            ...(titulo ? { titulo } : {}),
            ...(outras.length ? { mensagens: outras } : {}),
        }),
        acrescentarATicket: (conversaId, mensagemId, numero) => pedir("PUT", `conversas/${conversaId}/mensagens/${mensagemId}/ticket`, { numero }),
        desligarTicket: (conversaId, mensagemId) => pedir("DELETE", `conversas/${conversaId}/mensagens/${mensagemId}/ticket`, {}),
        ticketsDaConversa: (conversaId) => pedir("GET", `conversas/${conversaId}/tickets`),
        definirPermissao: (conversaId, alvo, criarTickets) => pedir("PUT", `conversas/${conversaId}/permissoes`, { alvo, criar_tickets: criarTickets }),
        enviarParaConversa: (ficheiro, nome, aoProgresso, sinal) => enviar(ficheiro, nome, aoProgresso, sinal, "conversas/ficheiros"),
        // v0.10.0: grupos da gestão, avisos dos tickets, sugestão, destaques e pesquisa.
        gestaoDosGrupos: () => pedir("GET", "conversas/gestao"),
        marcarDecisor: (pessoa, decisor) => pedir("PUT", "conversas/gestao", { pessoa, decisor }),
        criarGrupo: (dados) => pedir("POST", "conversas", dados),
        mudarGrupo: (conversaId, dados) => pedir("PATCH", `conversas/${conversaId}`, dados),
        arquivarGrupo: (conversaId) => pedir("DELETE", `conversas/${conversaId}`, {}),
        aceitarNaConversa: (conversaId, numero) => pedir("POST", `conversas/${conversaId}/tickets/${numero}/aceite`, {}),
        recusarNaConversa: (conversaId, numero, motivo, ficheiros = []) => pedir("POST", `conversas/${conversaId}/tickets/${numero}/recusa`, { motivo, ficheiros }),
        sugestaoDoTicket: (conversaId, mensagens) => pedir("POST", `conversas/${conversaId}/ticket/sugestao`, { mensagens }),
        destacar: (conversaId, mensagemId, tipo, ligado) => pedir("PUT", `conversas/${conversaId}/mensagens/${mensagemId}/destaque`, { tipo, ligado }),
        destaques: (conversaId) => pedir("GET", `conversas/${conversaId}/destaques`),
        decisoes: () => pedir("GET", "conversas/decisoes"),
        // v0.11.0
        entregas: () => pedir("GET", "entregas"),
        reunioes: () => pedir("GET", "reunioes"),
        pesquisar: (q) => pedir("GET", `conversas/pesquisa?q=${encodeURIComponent(q)}`),
    };
}
