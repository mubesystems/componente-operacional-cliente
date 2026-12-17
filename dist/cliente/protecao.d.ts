import { type ComponentType } from "react";
/**
 * Envolve uma peça exportada. `"cartao"`: no lugar dela, o aviso com «Tentar
 * de novo» (peças que ocupam um ecrã). `"nada"`: some sem aviso (o aviso no
 * canto, o contador do menu, o atalho de relatar), para não tapar a página.
 */
export declare function protegido<P extends object>(nome: string, Peca: ComponentType<P>, falha: "cartao" | "nada"): ComponentType<P>;
