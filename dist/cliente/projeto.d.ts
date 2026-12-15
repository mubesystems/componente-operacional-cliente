import type { EntregaMube, ReuniaoMube } from "../tipos.js";
/** As entregas publicadas pela Mube. `codigo: "sem_permissao"` a quem o software não as abre. */
export declare function useEntregasMube({ base }?: {
    base?: string;
}): {
    recarregar: () => Promise<void>;
    aCarregar: boolean;
    erro: string | null;
    codigo: string | null;
    entregas: EntregaMube[];
};
/** As reuniões da equipa com a Mube, por data: do último ano aos próximos 120 dias. `codigo: "sem_permissao"` a quem o software não as abre. */
export declare function useReunioesMube({ base }?: {
    base?: string;
}): {
    recarregar: () => Promise<void>;
    aCarregar: boolean;
    erro: string | null;
    codigo: string | null;
    reunioes: ReuniaoMube[];
};
