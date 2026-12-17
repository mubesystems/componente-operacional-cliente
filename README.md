# Componente da Mube (`@mubesystems/componente-operacional`)

O suporte da Mube dentro do software do cliente (Figma: Embed 5.1 a 5.6):
reportar um problema com texto, áudio e ficheiros; acompanhar os tickets;
conversar com a equipa; aceitar ou recusar a correção; a Drive do projeto; as
credenciais que a Mube pedir (domínios, acessos, chaves); e a central de
notificações.

Duas partes:

- **Interface** (`@mubesystems/componente-operacional`): a página `<PaginaMube />` (ocupa a área toda), o `useNovidadesMube()` ou o `<ContadorMube />` para o item do menu e o `<AvisoMube />`, que só aparece com novidades e se pode fechar. React 19, CSS próprio.
- **Servidor** (`@mubesystems/componente-operacional/servidor`): um Route Handler do Next.js que guarda a chave, fala com a plataforma, recebe o webhook e mantém a cópia do estado no Supabase do cliente.

O navegador nunca vê a chave do projeto: fala só com o servidor do próprio software.

> **Guia completo para os projetos:** [`GUIA.md`](GUIA.md): instalação, a base de dados, o webhook, a API, como atualizar e o que fazer quando algo falha.

## Instalação (Next.js App Router)

### 1. O pacote

Está no repositório público [`mubesystems/componente-operacional-cliente`](https://github.com/mubesystems/componente-operacional-cliente), já construído, com uma tag por versão. Instala-se direto do GitHub, **sem tokens** nem `.npmrc`:

```bash
pnpm add github:mubesystems/componente-operacional-cliente#v0.8.2
```

Usa a última versão das [tags do repositório](https://github.com/mubesystems/componente-operacional-cliente/tags) (a `v0.1.0` não funciona fora de um bundler). Para atualizar, troca a tag pela versão nova. Quando a versão nova traz colunas novas, corre outra vez o SQL do passo 3.

### 2. Variáveis de ambiente (só no servidor)

```env
MUBE_URL=https://operacional.mubesystems.com
MUBE_CLIENTE_ID=…   # Operacional → Clientes → o cliente
MUBE_PROJETO_ID=…   # Operacional → projeto → Configurações
MUBE_CHAVE=mk_live_…   # Operacional → projeto → Configurações → Chaves de API
```

### 3. As tabelas da cópia

Correr no SQL Editor do Supabase do cliente o ficheiro
`node_modules/@mubesystems/componente-operacional/dist/sql/componente-mube.sql`.
Cria `mube_tickets`, `mube_eventos`, `mube_notificacoes`,
`mube_notificacoes_lidas`, `mube_liberados`, `mube_estado`, `mube_tour` e (para as
conversas, desde a 0.6) `mube_conversas`, `mube_conversa_participantes`,
`mube_mensagens` e `mube_conversa_leituras`, com RLS ligada e
sem políticas (só a service role lê e escreve).

### 4. A rota do servidor

`app/api/mube/[...caminho]/route.ts`:

```ts
import { createClient } from "@supabase/supabase-js"
import { armazemSupabase, criarRotasMube } from "@mubesystems/componente-operacional/servidor"
import { quemEstaComSessao } from "@/lib/auth" // a sessão do software do cliente

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
  armazem: armazemSupabase(supabase),
  // Quem está com sessão. `gestor`: quem gere o software e escolhe os acessos ao suporte.
  utilizador: async () => {
    const u = await quemEstaComSessao()
    if (!u) return null
    return { id: u.id, nome: u.nome, email: u.email, fotoUrl: u.avatar, gestor: u.eAdmin }
  },
  // A equipa do software, de onde o gestor escolhe quem tem acesso.
  equipa: async () => (await listarUtilizadores()).map((u) => ({ id: u.id, nome: u.nome, email: u.email, fotoUrl: u.avatar })),
})
```

No Operacional, o **URL do webhook** do projeto é `https://<software do cliente>/api/mube/webhook`.

### 5. Quem tem acesso ao suporte

O gestor (`gestor: true`) vê no componente o separador **Acessos**, com a
equipa do software, e liga ou desliga quem pode reportar, acompanhar,
aceitar as correções e receber os avisos (S14, S18), e, para quem tem esse
acesso, quem vê a **Drive** e quem envia as **Credenciais** (S63). Dar o suporte
dá também a Drive (tira-se a seguir), mas não as credenciais, que se ligam à mão.
A escolha fica em `mube_liberados` (colunas `drive` e `credenciais`) e segue para a plataforma
ao guardar; se a plataforma não responder, nada muda. Quem não tem acesso vê
"Sem acesso ao suporte"; quem não tem a Drive não vê o separador Drive, e a
rota recusa-lhe a Drive (`403 sem_drive`); o mesmo com as Credenciais
(`403 sem_credenciais`). O gestor sem acesso vê só o
separador Acessos (pode dar acesso a si próprio).

Ao atualizar o pacote, corra outra vez o SQL do passo 3: acrescenta as colunas
novas sem mexer no resto (`mube_liberados.drive`: quem já tinha acesso fica com
a Drive; `mube_notificacoes.mencionados`: quem a equipa mencionou num
comentário, que vê esse aviso como menção; `mube_liberados.credenciais`: ninguém
fica com as credenciais até o gestor as ligar).

Se o software já decide isto de outra forma, devolva `liberado` (e `drive`, `credenciais`) em
`utilizador()` (sobrepõem-se à escolha) e sincronize com a plataforma:

```ts
import { sincronizarLiberados } from "@mubesystems/componente-operacional/servidor"
await sincronizarLiberados([{ id: "…", nome: "Marina Costa", email: "marina@cliente.pt", drive: false }])
```

### 6. O componente

O suporte é uma página do software, com o atalho no menu; o aviso flutuante só
aparece com novidades (ver o passo 3.5 do [`GUIA.md`](GUIA.md)):

```tsx
import { abrirRelatoMube, AvisoMube, ContadorMube, PaginaMube, RelatarMube, useNovidadesMube } from "@mubesystems/componente-operacional"
import "@mubesystems/componente-operacional/estilos.css"

// app/(painel)/suporte/page.tsx: ocupa a área toda, sem moldura
<PaginaMube />

// no menu (componente cliente)
const { acesso, porLer } = useNovidadesMube()
// ou só o número ao lado do item: <ContadorMube />

// no layout com sessão
<AvisoMube href="/suporte" />
// reportar um problema em qualquer página: ⌥⇧R / Alt+Shift+R, ou abrirRelatoMube() num botão
<RelatarMube href="/suporte" />
```

Opções comuns: `base` (por omissão `/api/mube`), `rotulo` (`"Suporte"`) e `tema`
(`"auto"` segue a classe `dark` do `<html>`; ou `"claro"`/`"escuro"`). O antigo
`<ComponenteMube />` (o botão com a janela por cima) continua a funcionar.

A página traz o convite ao **tour guiado** (S65), com uma animação Remotion
(`remotion` e `@remotion/player` vêm como dependências do pacote). Quem o fez
ou dispensou fica em `mube_tour` (reaplicar o SQL ao atualizar).

A letra é a Plus Jakarta Sans se o software a tiver carregada; senão, a do
sistema. Para outra: `--mube-fonte` no CSS do software.

### 7. As conversas com a Mube (opcional, desde a 0.6)

O grupo geral (os decisores), as TaskForces e as conversas individuais com a
equipa da Mube, **dentro do chat do próprio software**. Desligadas por omissão:
`conversas: true` (com a `equipa`) em `criarRotasMube`, e reaplicar o SQL. O
pacote dá só hooks sem ecrã — `useConversasMube()`, `useMensagensMube(id)`,
`useNaoLidosMube()` e `recarregarConversasMube()` para o sinal de tempo real
(`aoMudarConversas` no servidor). Os membros da Mube vão no fim da lista da
equipa; o geral e as TaskForces nos grupos. Estar numa conversa não dá acesso
ao suporte. Atenção: a cópia guarda também as individuais de outras pessoas
(quem lê a base diretamente vê-as). Desde a 0.7, o `useNaoLidosMube()` conta na
cópia (precisa do webhook configurado), sem ir à Mube. Ver o §3.8 do
[`GUIA.md`](GUIA.md).

Desde a 0.18, o chat menciona com `@` (as pessoas do cliente e da Mube da
conversa) e o servidor chama `aoMensagemNova` uma vez por mensagem nova, com
quem avisar e quem foi mencionado, para o software criar os seus avisos.

Desde a 0.9, quem tem a permissão do grupo (dada pela Mube, e passada de uns aos
outros como num grupo do WhatsApp) cria um ticket a partir de uma mensagem, ou
acrescenta-a a um; o estado do ticket chega na própria mensagem
(`mensagem.ticket`), para o software o mostrar e pôr a verde quando concluído.

Desde a 0.10, a gestão do software (`gestor`) cria e gere os seus grupos com a
Mube e escolhe os decisores do grupo geral; quando um ticket fica pronto para
validar, concluído ou encerrado, aparece um aviso na conversa, e quem o relatou
(ou tem a permissão do grupo) responde «Está resolvido» / «Ainda não está» ali
mesmo; ao criar um ticket, a IA sugere título, impacto e tickets parecidos; as
mensagens fixam-se (até 3) e marcam-se como decisão; e há pesquisa nas
conversas. `retencaoDias` limita quanto tempo a cópia guarda as mensagens.

Desde a 0.11, `grupos` no `utilizador()` separa quem cria grupos de quem gere os
acessos, e há dois hooks novos: `useEntregasMube()` (as entregas publicadas pela
Mube, com a data e o que ela escolheu mostrar) e `useReunioesMube()` (as reuniões
da equipa com a Mube), por omissão só para o `gestor`.

Desde a 0.14, o ecrã vem pronto: `<ConversasMube />` (lista, conversa, tickets,
avisos, fixadas, pesquisa, informação do grupo e grupos da gestão), igual em
todos os softwares; os hooks continuam para quem queira o seu desenho. E a
Mube sabe quais das contas da `equipa()` são dela: o pacote deixa-as fora de
Acessos e do suporte, sem nada a configurar no software.

### 8. Sugestões, relatos abertos e avisar quem reportou (opcional, desde a 0.7)

As sugestões têm secção própria no Suporte (desde a 0.8), para quem tiver a
permissão de Sugestões em Acessos. `<RelatarMube sugestoes />` (e
`<PaginaMube sugestoes />`) deixa escolher entre «Erro» e «Sugestão». No
servidor, desde a 0.13 qualquer pessoa com sessão reporta, sugere e
acompanha os seus pedidos por omissão (o gestor dá em Acessos «Ver todos», a
Drive e as Credenciais; o modo anterior pede `relatosAbertos: false` e
`proprios: false`). `aoMudarTicket` e `aoMudarSugestao` são chamados nas
mudanças de estado, para o software avisar quem reportou, e `aoFalhar` leva as
falhas do pacote ao registo de erros do software. Ver o §3.9 do
[`GUIA.md`](GUIA.md).

## Como funciona

- **Ficheiros:** o navegador envia ao servidor do software, que os passa em stream ao armazenamento por URL assinada. Não é preciso CORS no bucket.
- **Estado:** a plataforma avisa por webhook (assinado com a chave; eventos repetidos ignorados), e o servidor atualiza a cópia. O componente lê da cópia: os tickets aparecem mesmo com a plataforma em baixo (com o aviso de que podem estar atrasados).
- **Aceite e recusa** são pedidos: o estado só muda quando a plataforma confirma.
- **Isolamento:** classes com o prefixo `mube:` e variáveis presas a `.mube-c`. O CSS do software não muda o componente, e o do componente não toca no software.

Referência da API da plataforma: `apps/operacional/docs/v1/api-do-componente.md`.

## Desenvolvimento

O código vive em `apps/operacional/componente` (fora do workspace do pnpm,
para não mexer nos Dockerfiles das outras apps) e usa as ferramentas do
Operacional.

```bash
cd apps/operacional/componente
pnpm construir      # tokens e ícones do Operacional → dist/ (JS, .d.ts, estilos.css, sql)
pnpm test           # constrói e corre os testes da parte servidor (node:test, contra dist/)
```

Em `pnpm dev:operacional`, `http://localhost:3004/exemplo-componente` mostra o
componente numa página de exemplo, ligado ao "Projeto de Teste" (só em
desenvolvimento; a cópia fica em memória).

Publicar uma versão nova no repositório público (sem tokens; usa o git da
máquina): `pnpm publicar <versão>` (ver a §8b do `CLAUDE.md` do Operacional).
