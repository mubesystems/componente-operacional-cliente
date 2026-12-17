"use client";
import { ConversasMube as Conversas } from "./chat.js";
import { AvisoMube as Aviso, ComponenteMube as Componente, ContadorMube as Contador, PaginaMube as Pagina, RelatarMube as Relatar } from "./componente.js";
import { protegido } from "./protecao.js";
// v0.18.2: cada peça com a sua barreira — se falhar, não leva a página do software com ela.
export const PaginaMube = protegido("PaginaMube", Pagina, "cartao");
export const ConversasMube = protegido("ConversasMube", Conversas, "cartao");
export const ComponenteMube = protegido("ComponenteMube", Componente, "nada");
export const AvisoMube = protegido("AvisoMube", Aviso, "nada");
export const ContadorMube = protegido("ContadorMube", Contador, "nada");
export const RelatarMube = protegido("RelatarMube", Relatar, "nada");
export { abrirRelatoMube, useNovidadesMube } from "./componente.js";
export { recarregarConversasMube, useConversasMube, useMensagensMube, useNaoLidosMube } from "./conversas.js";
export { useEntregasMube, useReunioesMube } from "./projeto.js";
