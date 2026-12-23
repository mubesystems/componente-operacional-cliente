# Ligar um projeto ao Operacional da Mube

> Guia para qualquer projeto da Mube (Next.js com App Router e Supabase) que vá ter o **suporte da Mube** dentro do software: reportar problemas, acompanhar os tickets, conversar com a equipa, aceitar ou recusar correções, a Drive do projeto, as credenciais que a Mube pedir e as notificações.
>
> Pacote: `@mubesystems/componente-operacional`, publicado em [github.com/mubesystems/componente-operacional-cliente](https://github.com/mubesystems/componente-operacional-cliente) (uma tag por versão). Instala-se sem tokens.

---

## 1. Como funciona

```
Navegador ──────────► Servidor do software do projeto ──────────► Operacional da Mube
<PaginaMube />          app/api/mube/[...caminho]                   operacional.mubesystems.com
(botão "Suporte")       guarda a chave, sabe quem está                o ticket vive aqui
                        com sessão, envia os ficheiros                (estado, triagem, equipa)
                                │      ▲
                                │      └──── webhook assinado ◄──── a cada mudança
                                ▼
                        Supabase do projeto: tabelas mube_*
                        (cópia só de leitura dos tickets, avisos, acessos)
```

Regras que explicam tudo o resto:

- **O ticket vive no Operacional.** O projeto guarda só uma **cópia de leitura**, para mostrar os tickets mesmo quando a plataforma está em baixo.
- **Quem muda o estado é sempre a plataforma.** Aceitar ou recusar uma correção é um **pedido**; o estado só muda quando a plataforma confirma e avisa por webhook.
- **A chave do projeto nunca vai ao navegador.** O componente fala só com o servidor do próprio projeto; é esse servidor que fala com a plataforma.
- **Cada pessoa vê os seus pedidos** (desde a 0.13, por omissão): qualquer pessoa com sessão reporta e acompanha os tickets e as sugestões que fez. No separador **Acessos** do componente, o gestor escolhe quem vê os de **todos**, quem vê a **Drive** e quem envia as **Credenciais**.
- **A cópia acerta-se sozinha.** Além dos webhooks, a lista dos tickets pergunta à plataforma o que mudou, no máximo de 30 em 30 minutos e só quando alguém a abre.
- **O cliente nunca vê o que é interno** da Mube: comentários internos, ficheiros ocultos na Drive, o responsável.

---

## 2. Antes de começar

| Precisa de | Onde |
|---|---|
| Next.js com **App Router** e **React 19** | o projeto |
| Supabase do projeto, com a **service role key** no servidor | o projeto |
| O **cliente** e o **projeto** criados no Operacional | Operacional → Clientes / Projetos |
| O **ID do cliente**, o **ID do projeto** e uma **chave de API** (`mk_live_…`) | Operacional → projeto → Configurações → Chaves de API |

A chave mostra-se **uma vez** ao ser criada. Guarda-a já nas variáveis do projeto.

---

## 3. Instalação, passo a passo

### 3.1 O pacote

```bash
pnpm add github:mubesystems/componente-operacional-cliente#v0.18.0
```

Usa sempre a **última tag** do repositório ([lista de versões](https://github.com/mubesystems/componente-operacional-cliente/tags)). Não é preciso `.npmrc` nem token.

### 3.2 Variáveis de ambiente (só no servidor)

```env
MUBE_URL=https://operacional.mubesystems.com
MUBE_CLIENTE_ID=…        # uuid do cliente no Operacional
MUBE_PROJETO_ID=…        # uuid do projeto no Operacional
MUBE_CHAVE=mk_live_…     # chave de API do projeto

# Já costumam existir no projeto:
NEXT_PUBLIC_SUPABASE_URL=…
SUPABASE_SERVICE_ROLE_KEY=…
```

Nunca com o prefixo `NEXT_PUBLIC_`: a chave não pode ir ao navegador. Em produção (Coolify, Vercel), as mesmas variáveis no runtime.

### 3.3 As tabelas (Supabase do projeto)

Correr no **SQL Editor** do Supabase do projeto o ficheiro do pacote:

```
node_modules/@mubesystems/componente-operacional/dist/sql/componente-mube.sql
```

É **reaplicável** (só `create … if not exists` e `add column if not exists`): corre-se de novo a cada atualização do pacote, sem mexer nos dados. A estrutura está na §5.

### 3.4 A rota do servidor

Criar `app/api/mube/[...caminho]/route.ts`:

```ts
import { createClient } from "@supabase/supabase-js"
import { armazemSupabase, criarRotasMube } from "@mubesystems/componente-operacional/servidor"
import { quemEstaComSessao, listarUtilizadores } from "@/lib/auth" // as funções do próprio projeto

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
  // Onde fica a cópia: as tabelas mube_* do Supabase do projeto.
  armazem: armazemSupabase(supabase),

  // Quem está com sessão no software (null sem sessão).
  // gestor: quem gere o software e escolhe, em Acessos, quem usa o suporte.
  utilizador: async (request) => {
    const u = await quemEstaComSessao(request)
    if (!u) return null
    return { id: u.id, nome: u.nome, email: u.email, fotoUrl: u.avatar, gestor: u.eAdmin }
  },

  // A equipa do software: de onde o gestor escolhe quem tem acesso.
  equipa: async () => (await listarUtilizadores()).map((u) => ({ id: u.id, nome: u.nome, email: u.email, fotoUrl: u.avatar })),

  // As falhas do pacote no registo de erros do software (0.13). Sem a opção, vão para o console.
  aoFalhar: (erro, { onde, nivel }) => (nivel === "aviso" ? Sentry.logger.warn(`mube: ${onde}`) : Sentry.captureException(erro, { tags: { mube: onde } })),
})
```

| Campo de `utilizador()` | Obrigatório | Para quê |
|---|---|---|
| `id` | sim | o id do utilizador **no software do projeto** (é o que vai para a plataforma) |
| `nome`, `email`, `fotoUrl` | não | aparecem para a Mube e nos cartões |
| `gestor` | não | vê o separador **Acessos** |
| `liberado`, `drive`, `credenciais` | não | se o projeto já decide quem tem acesso por outra regra, sobrepõem-se a Acessos (ver §7) |
| `notificacoes` | não | desde a 0.20: `false` tira o separador **Notificações** a essa pessoa (e o número dos avisos por ler); sem o campo, vê-o. Para quem já é avisado dos seus tickets pelo software (`aoMudarTicket`) |

### 3.5 O componente: uma página, um item no menu e o aviso

O suporte é **uma página** do software, com o atalho **no menu** como os outros itens. Um aviso flutuante só aparece quando há **novidades** (uma resposta da equipa, uma mudança de estado, um pedido de aceite ou de credencial) e leva às Notificações.

**1. A página** (ex.: `app/(painel)/suporte/page.tsx`):

```tsx
import { PaginaMube } from "@mubesystems/componente-operacional"

export default function Suporte() {
  // Ocupa a área de conteúdo toda (o menu do software fica ao lado). Se o layout
  // não der altura ao contentor, dá-se aqui: className="h-[calc(100dvh-4rem)]".
  return <PaginaMube />
}
```

Se o layout do projeto põe margens ou um `max-width` à volta das páginas, a do suporte deve ficar sem eles (como uma página de chat), para o componente encostar às bordas.

**2. O item do menu**, no componente do menu do projeto (é um componente cliente):

```tsx
"use client"
import { useNovidadesMube } from "@mubesystems/componente-operacional"

const { acesso, porLer } = useNovidadesMube()
// Só aparece a quem tem acesso ao suporte (ou gere os acessos); `porLer` dá o número ao lado.
{acesso && <ItemDoMenu href="/suporte" rotulo="Suporte" contagem={porLer} />}
```

Para o número ao lado do item sem o fazer à mão, há o `<ContadorMube />` (some sem novidades):

```tsx
import { ContadorMube } from "@mubesystems/componente-operacional"

<Link href="/suporte">Suporte <ContadorMube /></Link>
// Com o estilo do menu do projeto, só o número: <ContadorMube className="ml-auto rounded-full bg-primary px-1.5 text-xs text-primary-foreground" />
```

**3. O aviso, o "Reportar um problema" e o CSS**, no layout da área com sessão:

```tsx
import { AvisoMube, RelatarMube } from "@mubesystems/componente-operacional"
import "@mubesystems/componente-operacional/estilos.css"

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <AvisoMube href="/suporte" />
      <RelatarMube href="/suporte" />
    </>
  )
}
```

**4. Reportar um problema a partir de qualquer página.** Com o `<RelatarMube />` no layout, quem tem acesso ao suporte abre o relato por cima da página em que está, com **⌥⇧R** (Mac) ou **Alt+Shift+R** (Windows), sem ir à página do suporte. Ao enviar, fica onde estava: a confirmação mostra o código, "Fechar" volta ao trabalho e "Ver o ticket" leva a `/suporte?ticket=N`. O rascunho fica neste navegador até ser enviado, o mesmo da página do suporte. Para o abrir também de um botão ou de um item do menu do projeto:

```tsx
"use client"
import { abrirRelatoMube } from "@mubesystems/componente-operacional"

<button onClick={() => abrirRelatoMube()} title="⌥⇧R">Reportar um problema</button>
<button onClick={() => abrirRelatoMube("sugestao")}>Sugerir uma ideia</button>
```

| Peça | Opções | Para quê |
|---|---|---|
| `PaginaMube` | `base`, `rotulo`, `tema`, `moldura`, `className`, `sugestoes` | a página inteira: Tickets, Sugestões, Drive, Credenciais, Notificações, Acessos. Ocupa a área e a altura do contentor, sem moldura, com o espaço da barra do iPhone em baixo; `className` para dar a altura; `moldura` põe a borda e os cantos (um cartão, no mínimo 640 px). Os painéis (detalhe do ticket, novo relato, credenciais, ficheiros) abrem no fim da página, por cima de tudo, sem precisar de z-index no projeto. Aceita `?secao=notificacoes` (ou `tickets`, `drive`, `credenciais`, `acessos`) e `?ticket=12` no endereço |
| `useNovidadesMube` | `base` | `{ acesso, porLer, ultimo, aCarregar }` para o item do menu |
| `ContadorMube` | `base`, `className` | o número por ler para o item do menu (99+ acima de 99); sem novidades ou sem acesso, nada. Sem `className`, a pílula do componente; com `className`, só o número, com o estilo do projeto |
| `RelatarMube` | `base`, `href`, `atalho`, `tema`, `navegar`, `sugestoes` | o "Reportar um problema" em qualquer página (passo 4). `atalho` muda a combinação (ex.: `"mod+shift+k"`, com `mod` = ⌘ no Mac e Ctrl no Windows) ou desliga-a com `false`; `navegar` é como abrir a página do suporte no "Ver o ticket" (ex.: `router.push`; por omissão, `location.assign`); `sugestoes` deixa escolher entre «Erro» e «Sugestão» (§3.9). Só abre a quem tem acesso ao suporte (ou a todos, com `relatosAbertos`, §3.9) |
| `abrirRelatoMube(tipo?)` | `"sugestao"` | abre o `RelatarMube` montado na página (para um botão ou item de menu do projeto); com `"sugestao"`, abre já em «Sugestão» (precisa de `sugestoes` no `RelatarMube`) |
| `AvisoMube` | `base`, `href`, `rotulo`, `tema`, `posicao` | o aviso no canto, só com novidades; não aparece na própria página. O X fecha-o até o navegador fechar. A altura vem de `--mube-aviso-baixo` (por omissão `1.25rem`): no CSS do projeto, ex.: `:root { --mube-aviso-baixo: calc(env(safe-area-inset-bottom) + 5rem) }` para ficar por cima de uma barra de navegação |

**Quem vê cada aviso:** os de um ticket vão a quem o relatou, a quem lá comentou do lado do cliente e a quem a equipa mencionou; o gestor dos acessos vê todos; os que não são de um ticket (ex.: um pedido de credencial) vão a todos com acesso. Só há aviso do que interessa ao cliente: relato recebido, resposta da equipa, pedido de aceite, ticket concluído e encerrado (não das etapas internas).

`base` é o caminho da rota da §3.4 (por omissão `"/api/mube"`); `tema` é `"auto"` (segue a classe `dark` do `<html>`), `"claro"` ou `"escuro"`.

Na primeira visita, a página mostra no canto inferior direito o convite ao **tour guiado**: uma volta por cada secção, com exemplos, sem tocar em dados reais. Concluído ou dispensado, fica em `mube_tour` e o convite não volta; "Rever o tour" fica no fundo do menu. O pacote instala com ele o Remotion (a animação do convite).

O `<ComponenteMube />` da versão 0.1 (o botão "Suporte" que abria uma janela por cima de tudo) continua a funcionar, mas a forma recomendada é esta.

O CSS é isolado (prefixo `mube:` e variáveis presas a `.mube-c`): não muda nada no projeto e o CSS do projeto não o muda. A letra é a Plus Jakarta Sans se o projeto a carregar; outra, com `--mube-fonte`.

### 3.6 Deixar o webhook passar

O webhook chega **sem sessão** (vem da plataforma). Se o projeto tem `middleware.ts` / `proxy.ts` que obriga a login, **exclui** o caminho:

```ts
// no matcher do middleware, ou no início da função:
if (request.nextUrl.pathname.startsWith("/api/mube/webhook")) return NextResponse.next()
```

Sem isto, o login redireciona o webhook e a cópia nunca se atualiza. As outras rotas `/api/mube/*` precisam da sessão normal do projeto.

Se o projeto tiver **CSP**, permitir em `img-src`, `media-src` e `frame-src` o domínio do armazenamento da Mube (`*.r2.cloudflarestorage.com`): as imagens, os áudios e os PDFs abrem por URL assinada.

### 3.7 No Operacional

1. Projeto → Configurações → **URL do webhook**: `https://<domínio do projeto>/api/mube/webhook`.
2. Abrir o software como **gestor**, menu → **Suporte** → **Acessos**: escolher quem tem acesso ao suporte e, desses, quem vê a Drive e quem envia as credenciais. Guardar.

### 3.8 As conversas com a Mube (opcional, desde a 0.6)

A Mube passa a conversar com as pessoas do cliente **dentro do chat do próprio software**, em vez do WhatsApp. Três tipos de conversa, todos decididos no Operacional (o software só mostra):

- o **grupo geral**, com os decisores do cliente (a Mube marca quem é decisor);
- as **TaskForces**, grupos que a Mube cria para testar a aplicação num momento concreto;
- as **individuais**, entre uma pessoa do cliente (que a Mube marcou para isso) e um membro da Mube.

Quem conversa tem de estar na **equipa** do software, não tem de estar liberado no suporte: estar numa conversa **não dá** acesso aos tickets, à Drive nem às credenciais.

**1. Ligar a opção** na rota do servidor (§3.4). Precisa da `equipa`:

```ts
export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
  armazem: armazemSupabase(supabase),
  utilizador: async () => { /* … como antes … */ },
  equipa: async () => (await listarUtilizadoresAtivos()).map((u) => ({ id: u.id, nome: u.nome, email: u.email, fotoUrl: u.avatar })),
  conversas: true,
  // O sinal de tempo real (opcional, ver 3 abaixo).
  aoMudarConversas: async (conversaId, utilizadoresIds) => { /* … */ },
})
```

Sem `conversas: true`, o pacote faz exatamente o mesmo que a 0.5 e o projeto não aparece na central de conversas do Operacional. Com a opção, o servidor declara as conversas à Mube (`PUT /api/v1/capacidades`) e envia a equipa no primeiro pedido e depois de hora a hora (se a plataforma estiver em baixo, tenta outra vez passado um minuto, sem atrasar ninguém). Quando a equipa muda (alguém entra ou sai), chamar também `sincronizarEquipaMube(pessoas)` do `…/servidor`. Para desligar mais tarde, `conversas: false`: a Mube fica com o histórico só para leitura.

**2. Mostrar as conversas no chat do software.** Não há página nova: o pacote dá só **hooks, sem ecrã**, e cada software desenha-as no seu chat.

```tsx
"use client"
import { useConversasMube, useMensagensMube, useNaoLidosMube } from "@mubesystems/componente-operacional"

// Na lista do chat
const { ativo, grupos, membrosMube, individualCom, abrirIndividual, conversaIndividual } = useConversasMube()
// - `grupos`: o geral e as TaskForces → na lista de grupos do chat (o geral não tem título: dá-lhe o do software, ex. "Mube");
// - `membrosMube`: no FIM da lista da equipa (só aparecem a quem a Mube marcou para conversa individual);
// - tocar num membro: `individualCom(m.id) ?? await abrirIndividual(m.id)` dá a conversa a abrir.

// Na conversa aberta
const { mensagens, enviar, enviarFicheiro, editar, apagar, marcarLida, haMais, carregarAnteriores, defasado } = useMensagensMube(conversaId)
// enviar(corpo) — o corpo é Markdown; com ficheiros: const f = await enviarFicheiro(blob, nome); await enviar("", { ficheiros: [f.id] })
// marcarLida() ao abrir e quando chegam mensagens com a conversa à vista.

// No menu
const { naoLidos } = useNaoLidosMube()
```

Cada pessoa vê só as conversas em que participa (o servidor confere pela sessão; a plataforma confere de novo ao enviar). Com a plataforma em baixo, as conversas leem-se da cópia (`defasado: true`: mostrar que podem estar atrasadas) e enviar falha com uma mensagem clara. As mensagens das conversas **não** entram nas notificações do suporte (`useNovidadesMube` não muda): os avisos de mensagem nova são do próprio chat do software.

**O contador do menu (`useNaoLidosMube`) depende do webhook.** Desde a 0.7 conta na **cópia** do Supabase do projeto (`mube_mensagens`, `mube_conversa_participantes` e `mube_conversa_leituras`), pela rota do servidor, sem perguntar nada à Mube: de minuto a minuto, ao voltar à janela e com o sinal de tempo real (passo 3). Como se monta em todas as páginas, até à 0.6 cada pessoa pedia a lista à plataforma de 15 em 15 segundos em qualquer página. A cópia só se mantém em dia com o **webhook configurado** (§3.6 e §3.7), que traz cada mensagem nova; sem ele, o número fica parado. Só a lista e a conversa aberta (`useConversasMube`, `useMensagensMube`) falam com a plataforma, e com elas montadas o contador segue a lista. Se a cópia falhar (o SQL por reaplicar), o servidor pergunta à plataforma, como antes.

**3. Tempo real (opcional).** Sem nada, a lista e a conversa aberta voltam a ler de 15 em 15 segundos e ao voltar ao separador (o contador do menu, de minuto a minuto). Para ser imediato, o servidor chama `aoMudarConversas(conversaId, utilizadoresIds)` depois de guardar cada mensagem ou mudança, com os ids (do software) de quem vê a conversa. O software manda o **seu** sinal a essas pessoas, sem dados, e no navegador chama `recarregarConversasMube(conversaId)`. Por exemplo, com o Realtime do Supabase do software (broadcast, sem abrir as tabelas `mube_*` ao navegador):

```ts
// no servidor (criarRotasMube)
aoMudarConversas: async (conversaId, ids) => {
  await Promise.all(ids.map((id) => supabase.channel(`mube:${id}`).send({ type: "broadcast", event: "conversa", payload: { conversaId } })))
},
```

```tsx
// no navegador, uma vez no layout com sessão
"use client"
import { recarregarConversasMube } from "@mubesystems/componente-operacional"
useEffect(() => {
  const canal = supabase.channel(`mube:${utilizadorId}`).on("broadcast", { event: "conversa" }, ({ payload }) => recarregarConversasMube(payload.conversaId)).subscribe()
  return () => void supabase.removeChannel(canal)
}, [utilizadorId])
```

O sinal só diz "mudou": os hooks voltam a ler pela rota do servidor, que é quem decide o que cada pessoa vê. Se o canal for público, um id adivinhado só dá a saber que alguma conversa mudou.

**4. O SQL:** voltar a correr o `componente-mube.sql` (§3.3). Cria `mube_conversas`, `mube_conversa_participantes`, `mube_mensagens` e `mube_conversa_leituras` sem mexer no resto.

> **Atenção à cópia:** o Supabase do projeto guarda **todas** as conversas do projeto com a Mube, também as individuais de outras pessoas. O componente só mostra a cada pessoa as suas, mas quem tem acesso direto à base de dados (o SQL Editor, a service role) consegue lê-las, como já hoje com os tickets.

#### Tickets a partir das mensagens (desde a 0.9)

Com as conversas ligadas, o pacote declara também `tickets_das_conversas` e a plataforma passa a dizer, em cada conversa, se quem pede pode criar tickets a partir das mensagens (`pode_criar_tickets`). Desde 17/12/2026 quem participa num grupo (geral ou TaskForce) cria tickets sem precisar de permissão, e a conta de um membro da Mube no software também. Na individual só a Mube cria.

#### Menções e avisos (desde a 0.18)

- **`@` no chat:** ao escrever `@` (no início ou depois de um espaço), abre-se a lista das pessoas da conversa — as do cliente e os membros da Mube. Setas e Enter (ou Tab) escolhem; Escape fecha. A mensagem leva `mencoes` e a menção aparece destacada (mais forte para quem foi mencionado). Um membro da Mube mencionado é avisado no Operacional.
- **`aoMensagemNova` (avisos como num chat de equipa):** o servidor chama-o uma vez por mensagem nova, com `{ conversa, mensagem, destinatarios, mencionados }` (ids do software). `destinatarios`: as pessoas do cliente da conversa, menos quem escreveu, e as contas da Mube cujo membro foi mencionado. `mencionados`: destas, quem foi mencionado. Um webhook repetido não volta a chamá-lo; um erro vai para o `aoFalhar` e não falha o webhook (espera até 5 s).

```ts
aoMensagemNova: async ({ conversa, mensagem, destinatarios, mencionados }) => {
  const onde = conversa.tipo === "taskforce" ? conversa.titulo : "Grupo geral"
  for (const id of destinatarios) {
    await notificar(id, {
      titulo: mencionados.includes(id) ? `${mensagem.autor.nome} mencionou-o em ${onde}` : `${mensagem.autor.nome} · ${onde}`,
      corpo: mensagem.corpo?.slice(0, 140) ?? "Enviou um ficheiro",
      link: `/suporte?vista=conversas&conversa=${conversa.id}`,
    })
  }
},
```

O que o software desenha (o pacote só dá os hooks):

- **No menu da mensagem**, com `pode_criar_tickets`: «Criar ticket» com o impacto (`criarTicket(mensagemId, impacto)`, devolve o código, ex.: «INF-26») e «Acrescentar a um ticket» (`ticketsDaConversa()` → `acrescentarATicket(mensagemId, numero)`). Com ticket, «Desligar do ticket» (`desligarTicket`), nunca na mensagem que o criou (`ticket.origem`).
- **Por baixo do balão**, `mensagem.ticket`: «INF-26 · Correção» (`codigo` + `estado_rotulo`). Concluído (`estado: "concluida"`) → verde; descartado → «Encerrado», neutro. O estado muda sozinho: chega um evento `mensagem` com `acao: "ticket"`, a cópia guarda-o e o `aoMudarConversas` avisa.
- **No cabeçalho do grupo**, só quando a conversa traz `permissoes` (a plataforma manda-as só a quem pode dar a permissão a alguém): a lista dos participantes com a caixa «cria tickets» → `useConversasMube().definirPermissao(conversaId, alvo, true|false)`.

Sem SQL novo: a cópia guarda a mensagem inteira em `dados`. `pode_criar_tickets` e `permissoes` são de quem pede e não vão para a cópia.

#### Grupos da gestão, avisos dos tickets, fixadas e decisões (desde a 0.10)

Com as conversas ligadas, o pacote declara também `grupos_do_cliente`, `avisos_de_tickets` e `destaques`. O `utilizador()` passa a contar com o `gestor` (o mesmo que vê o separador «Acessos»): a plataforma confia nele como confia no `id`, e só o usa para gerir os grupos.

O que o software desenha:

- **Grupos da gestão.** Com `useConversasMube().podeCriarGrupos`: «Novo grupo com a Mube» → `gestaoDosGrupos()` (a equipa do projeto, com `decisor`, e os membros da Mube) → `criarGrupo({ titulo, clientes, mube? })` (`clientes` são ids do software; quem cria entra sempre; sem `mube`, entram os do projeto). Numa TaskForce com `pode_gerir`: `mudarGrupo(id, { titulo?, clientes?, mube? })` e `arquivarGrupo(id)`. O grupo geral é dos decisores: `marcarDecisor(pessoa, true|false)`. A conversa traz `criada_pelo_cliente`. A Mube é avisada de cada mudança. As individuais continuam a ser abertas pela Mube.
- **Avisos dos tickets.** Quando um ticket ligado à conversa fica pronto para validar, concluído ou encerrado, entra uma mensagem com `sistema` (`{ tipo: "ticket", estado, relatado_por }`) e o `ticket` com o estado de agora. Desenha-se sem autor, ao centro. Com `ticket.estado === "aguardando_aceite"` e quem pede ser `sistema.relatado_por` ou ter `pode_criar_tickets`: «Está resolvido» (`aceitarTicket(numero)`) e «Ainda não está» (`recusarTicket(numero, motivo, ficheiros?)`, motivo obrigatório). Não é preciso estar liberado para o suporte. Um aviso antigo deixa de pedir validação quando o ticket muda.
- **Sugestão da IA ao criar o ticket.** `sugerirTicket([mensagemIds])` → `{ titulo, impacto, resumo, semelhantes }` (ou `null`: o formulário segue como antes). Os `semelhantes` são tickets em aberto que parecem o mesmo («Parece o INF-22» → `acrescentarATicket(mensagemId, 22)`). O título aceite vai em `criarTicket(mensagemId, impacto, titulo)`.
- **Fixadas e decisões.** `destacar(mensagemId, "fixada" | "decisao", true|false)`; até 3 fixadas por conversa (a quarta tira a mais antiga). A mensagem traz `destaques: { fixada, decisao }` (com quem marcou); a faixa das fixadas lê-se com `destaques()` (podem ser mais antigas do que as carregadas). A lista «Decisões» de todas as conversas da pessoa: `useConversasMube().decisoes()`. Um aviso do sistema não se destaca.
- **Pesquisa.** `useConversasMube().pesquisar(q)` (≥ 2 letras; até 30 mensagens, as mais recentes primeiro), nas conversas em que a pessoa está.

**Retenção da cópia (opcional).** `retencaoDias: 180` em `criarRotasMube` apaga da cópia (`mube_conversa_mensagens`) as mensagens com mais de 180 dias, de hora a hora. A plataforma continua a tê-las.

Sem SQL novo. `pode_gerir` é de quem pede e não vai para a cópia.

#### O ecrã pronto: `ConversasMube` (desde a 0.14)

Até à 0.13 o pacote dava só os hooks e cada software desenhava o seu chat. Desde a 0.14 há o ecrã inteiro, igual em todos os softwares: a lista (grupos e membros da Mube, com pesquisa), a conversa (respostas, anexos, colar imagens, notas de voz, emojis, editar e apagar), os tickets a partir das mensagens, os avisos com «Está resolvido» / «Ainda não está», as fixadas e decisões, a pesquisa nas conversas, a informação do grupo (pessoas e quadro dos tickets) e os grupos da gestão. No telemóvel, a lista e a conversa alternam.

Desde a 0.17, por cima da pesquisa há «Como funcionam os tickets»: cinco ecrãs curtos que ensinam a reportar um problema, a fazer de uma mensagem um ticket, a acompanhar e a fechar. Não é preciso ligar nada; o «Novo» ao lado sai depois de a pessoa o abrir (fica guardado no navegador dela).

```tsx
"use client"
import { ConversasMube } from "@mubesystems/componente-operacional"
import "@mubesystems/componente-operacional/estilos.css"

export default function Conversas() {
  const router = useRouter()
  return (
    <ConversasMube
      className="h-full"            // o ecrã ocupa a altura do pai
      tema="auto"                    // segue a classe `dark` do <html>
      // Desde a 0.19, um ticket abre numa folha por cima das conversas (só a quem vê os tickets de todos).
      // Para abrir na página do suporte: ticketNaFolha={false} aoAbrirTicket={(n) => router.push(`/suporte?ticket=${n}`)}
      aoAbrirConversa={(id) => {}}   // opcional: id ao abrir, null ao voltar (ex.: esconder o menu do software no telemóvel)
      novoGrupoDaEquipa={() => {}}   // opcional: «Novo grupo» › «Só da equipa», para o chat do próprio software
    />
  )
}
```

As rotas são as do §3.4 (`base="/api/mube"` por omissão). O sinal de tempo real (`recarregarConversasMube`) continua a valer. Os hooks continuam exportados, para quem queira o seu próprio desenho.

### 3.9 Sugestões, relatos abertos e avisar quem reportou (opcional)

**1. Sugestões (desde a 0.8).** As sugestões têm secção própria no Suporte: um quadro com as colunas Recebida, Vamos fazer, Feita e Não avançou, e cada uma abre numa folha lateral com a resposta da Mube. Não são tickets. Quem gere o software escolhe em **Acessos** quem vê a secção: é uma permissão à parte do suporte. Quem a tem vê e acompanha as sugestões de toda a equipa e pode enviar novas.

Corre o SQL novo (`mube_acessos_sugestoes`). Para deixar escolher «Sugestão» no «Reportar um problema»:

```tsx
<RelatarMube href="/suporte" sugestoes />
<PaginaMube sugestoes />
```

**2. Relatos abertos e cada um com os seus (por omissão desde a 0.13).** **Qualquer pessoa com sessão** no software reporta e envia sugestões, com os ficheiros, e acompanha os tickets e as sugestões que fez. Ver os de todos é o «Ver todos» em Acessos. Para o modo anterior (só os liberados reportam e veem tudo), passar `relatosAbertos: false` e `proprios: false`.

**3. Avisar quem reportou: `aoMudarTicket` e `aoMudarSugestao`.** `aoMudarTicket` é chamado em cada mudança de estado de um ticket, com `{ ticket, estado, estadoAnterior, relatadoPor }`. `aoMudarSugestao` é chamado quando a Mube decide uma sugestão ou ela fica feita, com `{ sugestao, estado, estadoAnterior, resposta, sugeridoPor }`.

```ts
export const { GET, POST, PUT, PATCH, DELETE } = criarRotasMube({
  armazem: armazemSupabase(supabase),
  utilizador: async () => { /* … como antes … */ },
  aoMudarTicket: async ({ ticket, estado, relatadoPor }) => {
    if (!relatadoPor || (estado !== "concluida" && estado !== "descartada")) return
    await criarNotificacaoDoSoftware(relatadoPor.id, {
      titulo: estado === "concluida" ? `O problema que reportou foi resolvido (${ticket.codigo})` : `O problema que reportou foi encerrado (${ticket.codigo})`,
      corpo: ticket.titulo ?? null,
    })
  },
  aoMudarSugestao: async ({ sugestao, estado, resposta, sugeridoPor }) => {
    if (!sugeridoPor) return
    await criarNotificacaoDoSoftware(sugeridoPor.id, { titulo: `A sua sugestão (${sugestao.codigo}): ${estado}`, corpo: resposta })
  },
})
```

Um erro num gancho vai para o `aoFalhar` (§9; sem ele, para o log, `[mube] aoMudarTicket`) e **não falha o webhook**: a resposta à Mube é 200 e o evento não volta a ser tratado. O webhook espera até 5 s; o que demorar mais deve ir para uma fila.

**Gravar áudio.** Enquanto se grava, o formulário mostra o tempo e a onda da voz. No fim, o texto transcrito entra na descrição, a pessoa pode corrigi-lo, e o áudio vai junto. Vale para as sugestões e para os relatos. Se a transcrição falhar, o áudio segue na mesma.

---

## 4. O que cada um faz

| Quem | O quê |
|---|---|
| **Qualquer pessoa com sessão** | reporta um problema ou uma sugestão (texto, áudio gravado, ficheiros, impacto) e acompanha os seus: vê-os em kanban, comenta, aceita ou recusa a correção e recebe os avisos deles |
| **Com «Ver todos»** (Acessos) | o mesmo, com os tickets e as sugestões de toda a equipa |
| **Com a Drive / as Credenciais** (Acessos) | usa a Drive do projeto / envia as credenciais pedidas |
| **Gestor** | tudo isso, mais o separador Acessos |
| **Mube (Operacional)** | triagem, prioridade, prazo, estados, comentários (internos ou para o cliente), menções a pessoas do cliente, Drive com controlo do que o cliente vê, pedidos de credenciais |

Fluxo de uma correção, como o cliente o vê:

```
Relato → Triagem → Contenção → Correção → Em validação → Aguardando aceite → Concluída
                                                                           → Encerrado
```

- Em **Aguardando aceite**, o cliente aceita ou recusa. **Recusar** pede o motivo (e pode levar ficheiros) e devolve o ticket a Relato.
- **Aceite tácito:** a plataforma avisa uma vez por dia; ao fim de **3 avisos entregues sem resposta**, o ticket fecha como aceite. Avisos que não chegam (webhook em baixo) não contam.

---

## 5. A base de dados do projeto

Criada pelo SQL da §3.3. Todas as tabelas têm **RLS ligada e sem políticas**: nem o `anon` nem o `authenticated` leem; só a service role, através da rota do servidor.

| Tabela | Uma linha é | Colunas |
|---|---|---|
| `mube_tickets` | um ticket, como a plataforma o devolve | `numero` (PK, o número do ticket: COR-012 → 12), `estado`, `dados` (jsonb com o ticket inteiro), `atualizado_em` |
| `mube_eventos` | um evento de webhook já tratado (a plataforma pode repetir) | `id` (PK, o id do evento), `recebido_em` |
| `mube_notificacoes` | um aviso da central do componente | `id` (PK), `tipo`, `ticket_numero`, `titulo`, `corpo`, `criado_em`, `mencionados` (text[]: para estas pessoas o aviso é uma menção) |
| `mube_notificacoes_lidas` | quem já leu que aviso | `notificacao_id` → `mube_notificacoes`, `utilizador_id`, `lida_em` |
| `mube_liberados` | quem o gestor liberou para o suporte | `utilizador_id` (PK, o id do software), `liberado_em`, `drive` (vê a Drive; por omissão `true`), `credenciais` (envia as credenciais; por omissão `false`) |
| `mube_tour` | quem já fez (ou dispensou) o tour guiado | `utilizador_id` (PK), `estado` (`concluido` ou `dispensado`), `em`. Só daqui: o tour nunca vai à plataforma |
| `mube_estado` | um valor de controlo (ex.: já se fez a primeira sincronização) | `chave` (PK), `valor` (jsonb) |

### O que vem em `mube_tickets.dados`

| Campo | O que é |
|---|---|
| `id`, `numero`, `codigo` | identificadores (`codigo` = `COR-012`) |
| `titulo`, `estado`, `estado_rotulo` | o título e o estado, com o rótulo pronto |
| `tipo` | `erro` ou `sugestao` (desde a 0.7; sem o campo, um erro) |
| `prioridade` | `{ valor, rotulo }` (urgente, alta, média, baixa), definida pela Mube |
| `prazo` | data, quando a Mube o define |
| `reaberturas` | quantas vezes foi recusado |
| `relatado_por` | `{ id, nome, foto_url }` (o id é o do software do projeto) |
| `contagens` | `{ comentarios, anexos }` que o cliente vê |
| `relatos` | o relato original: `texto`, `impacto` (`impede`, `contorno`, `incomoda`, `cosmetico`; `null` numa sugestão sem impacto), `anexos` |
| `comentarios` | só os **externos**: `autor`, `corpo`, `anexos`, `mencoes`, `editado`, `apagado` |
| `linha_do_tempo` | `[{ estado, em }]` |
| `descarte` | `{ rotulo, motivo }` neutro, quando encerrado |
| `aceite`, `aceite_tacito` | como foi aceite e, em Aguardando aceite, o contador dos avisos |
| `criado_em`, `atualizado_em` | datas |

Os URLs dos anexos **não** ficam guardados (caducam numa hora): o componente pede-os à plataforma quando abre o ticket.

### E a Drive?

**Não tem tabelas no projeto.** Os ficheiros e as pastas vivem só na plataforma da Mube; o componente lê a Drive ao vivo (`GET /api/v1/drive`) e cada ficheiro por um URL temporário, e as alterações do cliente (criar pasta, enviar, mover, mudar o nome, eliminar) vão diretamente para a plataforma. Da Drive, o projeto só guarda **quem a pode ver** (`mube_liberados.drive`).

### E as credenciais?

**Também não têm tabelas no projeto, nem passam por elas.** A Mube pede um acesso (um domínio, a Cloudflare, uma chave de API…) e quem tem as Credenciais em Acessos preenche-o no componente; também se pode enviar por iniciativa própria. O valor segue direto para a plataforma, onde fica **cifrado**; quem o enviou (e quem tem as Credenciais) pode vê-lo a pedido, editá-lo ou retirá-lo, e cada leitura fica registada para a Mube. Nunca passa pelo Supabase do projeto. Do lado do projeto fica apenas **quem as pode enviar** (`mube_liberados.credenciais`) e o aviso do pedido na central (`mube_notificacoes`, tipo `credencial`).

### Ler a cópia no próprio ERP (opcional)

Para relatórios ou "os meus tickets" fora do componente, uma vista tipada evita mexer no JSON:

```sql
create or replace view public.mube_tickets_v as
select numero,
       dados->>'codigo' as codigo, dados->>'titulo' as titulo,
       estado, dados->>'estado_rotulo' as estado_rotulo,
       dados->'prioridade'->>'valor' as prioridade, (dados->>'prazo')::date as prazo,
       dados->'relatado_por'->>'id' as relatado_por,
       (dados->'contagens'->>'comentarios')::int as comentarios,
       (dados->'contagens'->>'anexos')::int as anexos,
       (dados->>'criado_em')::timestamptz as criado_em, atualizado_em
from public.mube_tickets;
```

A cópia é **só de leitura**: nunca escrever nas `mube_*` a partir do projeto (o webhook reescreve-as).

---

## 6. O webhook

A plataforma faz `POST https://<domínio do projeto>/api/mube/webhook` a cada mudança. A rota do pacote já trata tudo; isto é a referência.

**Cabeçalhos**

```
Content-Type: application/json
X-Mube-Evento: <uuid do evento>       # o pacote ignora repetidos (mube_eventos)
X-Mube-Sequencia: <n>                 # ordem dentro do projeto
X-Mube-Tentativa: <1…3>
X-Mube-Assinatura: sha256=<HMAC-SHA256 do corpo em bruto, com a chave do projeto>
```

**Corpo**

```json
{ "id": "…", "sequencia": 42, "tipo": "estado", "projeto_id": "…", "ocorrido_em": "2026-10-06T14:23:53Z", "dados": { } }
```

| `tipo` | `dados` | O que o pacote faz |
|---|---|---|
| `estado` | `ticket`, `estado`, `estado_rotulo`, `estado_anterior`, `relatado_por` (`{ id }` com o id do software, ou `null`) e, no encerramento, `descarte` | atualiza o ticket na cópia, cria o aviso e chama o `aoMudarTicket` (§3.9) |
| `comentario_externo` | `ticket`, `comentario: { id, corpo, autor, criado_em, anexos, mencoes }` | atualiza o ticket e cria o aviso (como **menção** para os mencionados) |
| `pedido_aceite` | `ticket`, `fase` (`entrada`, `lembrete`, `encerramento`), `envio`, `envios_necessarios` | cria o aviso "à espera do seu aceite" |
| `notificacao` | `notificacao: { tipo, titulo, corpo }` (sem ticket; ex.: `tipo: "credencial"` quando a Mube pede uma credencial) | cria o aviso; o de credencial só aparece a quem tem as Credenciais e abre essa secção |

**Entrega:** a resposta tem de ser **2xx em até 10 s**. Senão, a plataforma tenta mais duas vezes (1 min e 5 min depois) e alerta a equipa da Mube. Em Aguardando aceite, só os avisos entregues contam para o aceite tácito.

**Assinatura** (o pacote confere-a; só é preciso se se escrever um webhook à mão):

```ts
import { createHmac, timingSafeEqual } from "node:crypto"
const esperada = `sha256=${createHmac("sha256", process.env.MUBE_CHAVE!).update(corpoEmBruto).digest("hex")}`
const valida = assinatura.length === esperada.length && timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))
```

---

## 7. A API da plataforma (referência)

O pacote chama-a pelo servidor do projeto; não é preciso usá-la à mão. Útil para integrações próprias.

**Credencial**, em todos os pedidos:

```
Authorization: Bearer mk_live_…
X-Mube-Cliente: <MUBE_CLIENTE_ID>
X-Mube-Projeto: <MUBE_PROJETO_ID>
```

Os pedidos que escrevem levam quem age no corpo: `"utilizador": { "id": "<id no software>", "nome": "…", "email": "…", "fotoUrl": "…" }`. Erros: sempre `{ "erro": { "codigo": "…", "mensagem": "…" } }`.

| Método e caminho | Para quê |
|---|---|
| `PUT /api/v1/liberados` | a lista **completa** de liberados: `{ utilizadores: [{ id, nome?, email?, fotoUrl?, drive?, credenciais? }] }`; quem não vier deixa de estar liberado |
| `POST /api/v1/ficheiros` → `PUT url_de_envio` → `POST /api/v1/ficheiros/{id}/confirmar` | enviar um ficheiro (qualquer tipo, sem limite) e obter o `id`; com `finalidade: "relato"`, qualquer pessoa (não só os liberados) |
| `POST /api/v1/relatos` | relatar (qualquer pessoa do software): `{ utilizador, tipo?: "erro" \| "sugestao", texto?, impacto (nos erros), ficheiros?, chaveIdempotencia? }` |
| `GET /api/v1/tickets` · `GET /api/v1/tickets/{numero}` | a lista (50 por página, `?antes=`, `?utilizador=`) e o detalhe |
| `POST /api/v1/tickets/{numero}/comentarios` | comentar: `{ utilizador, corpo, respostaA?, ficheiros? }` |
| `POST /api/v1/tickets/{numero}/aceite` · `/recusa` | aceitar `{ utilizador }`; recusar `{ utilizador, motivo, ficheiros? }` |
| `GET /api/v1/drive` | a Drive como o cliente a vê |
| `POST /api/v1/drive/pastas` · `PATCH`/`DELETE /api/v1/drive/pastas/{id}` | pastas do cliente |
| `POST /api/v1/drive/itens` · `PATCH`/`DELETE /api/v1/drive/itens/{id}` · `GET …/{id}/url` | ficheiros da Drive |
| `GET /api/v1/credenciais` | os pedidos da Mube por responder e o que o cliente já enviou (só nomes; o valor vê-se em `/revelar`) |
| `POST /api/v1/credenciais` | enviar: `{ utilizador, modelo, nome?, url?, campos: { utilizador?, senha?, notas?, registador?, texto? }, pedidoId? }` |
| `POST /api/v1/credenciais/{id}/revelar` | ver o que o cliente enviou (decifrado; fica registado) |
| `PUT`/`DELETE /api/v1/credenciais/{id}` | editar `{ utilizador, nome?, url?, campos }` ou retirar `{ utilizador }` o que o cliente enviou |

Se o projeto já decide quem tem acesso por outra regra, devolve `liberado` (e `drive`) em `utilizador()` e mantém a plataforma a par:

```ts
import { sincronizarLiberados } from "@mubesystems/componente-operacional/servidor"
await sincronizarLiberados([{ id: "…", nome: "Marina Costa", email: "marina@cliente.pt", drive: false }])
```

---

## 8. Atualizar

1. Ver a última versão nas [tags do repositório](https://github.com/mubesystems/componente-operacional-cliente/tags).
2. `pnpm add github:mubesystems/componente-operacional-cliente#v<versão>`.
3. Se a versão trouxer SQL novo (a Mube diz), **voltar a correr** o `componente-mube.sql` (§3.3). Correr sempre também não faz mal.
4. Deploy.

### Da 0.20.2 para a 0.20.3

- **Sem SQL novo** nem mudanças no software: basta trocar a tag e fazer deploy.
- **Só acertos de aspeto**, no telemóvel, no iPad e no computador:
  - um endereço ou um nome comprido parte a linha em vez de sair do cartão;
  - os separadores de baixo já não se sobrepõem num telemóvel estreito;
  - nos Acessos, no telemóvel, o nome tem a linha toda e os interruptores ficam por baixo;
  - no chat, o nome dos ficheiros lê-se nas mensagens próprias, a lista já não desliza para o lado e a barra de escrever respeita a barra de início do iPad;
  - o primeiro passo do tour já não sai pelo cimo do ecrã.

### Da 0.20.1 para a 0.20.2

- **Sem SQL novo** nem mudanças no software: basta trocar a tag e fazer deploy.
- **No telemóvel**, o detalhe do ticket, da sugestão e da credencial abre numa folha de baixo que respeita a ilha, a barra de início e o teclado; o ticket e a conversa passam a separadores em cima.
- Para o navegador dar essas margens, o `viewport` do software precisa de `viewportFit: "cover"` (já é preciso para a app instalada ocupar o ecrã todo).

### Da 0.17.0 para a 0.18.0

- **Sem SQL novo.** Pede o Operacional com a mesma versão (a mensagem aceita e devolve `mencoes`; a tabela `mensagem_mencoes_cliente`).
- **Menções com `@` no chat:** automáticas no `ConversasMube`.
- **Abrir uma conversa por fora:** `<ConversasMube conversaInicial={id} mensagemInicial={mensagemId} />` (ex.: o link de um aviso).
- **`aoMensagemNova` (opcional):** para o software avisar as pessoas de cada mensagem nova (§3.8, «Menções e avisos»). Sem ele, nada muda.

### Da 0.16.0 para a 0.17.0

- **Sem SQL novo** nem mudanças no software: «Como funcionam os tickets» aparece por cima da pesquisa das conversas (§3.8).

### Da 0.15.0 para a 0.16.0

- **Sem SQL novo** nem mudanças no software: tudo no `ConversasMube`.
- **Reportar um problema na conversa:** o botão preto à esquerda da caixa de escrita abre uma folha com a descrição, os anexos e o impacto. Ao criar, a descrição (com os anexos) vai como mensagem da conversa e o ticket nasce dela — o selo, o estado e os avisos aparecem no chat. Só aparece a quem pode criar tickets na conversa.
- **Ticket a partir de uma mensagem, num toque:** um ícone pequeno ao lado de cada balão (no computador ao passar o rato; no telemóvel sempre à vista) abre a escolha das mensagens com essa já marcada — como o «Criar ticket…» do menu.
- No telemóvel, os balões de texto ficam um pouco mais estreitos, para as ações ao lado caberem no ecrã.
- **Tickets:** quem participa num grupo cria tickets das mensagens sem permissão (a opção «Deixar criar tickets» do Operacional desaparece).

### Da 0.14.1 para a 0.15.0

- **Sem SQL novo.** Pede o Operacional com a mesma versão (o `PUT /equipa` passa a dizer de que membro da Mube é cada conta).
- **A conta de um membro da Mube entra nos grupos como ele:** uma conta do software marcada como da Mube (pelo e-mail ou no Operacional) já não fica de fora das conversas. Vê o grupo geral e as TaskForces em que esse membro está, e escreve com o nome e a marca da Mube — nunca aparece duas vezes. Os tickets, a gestão dos grupos e as conversas individuais continuam no Operacional. Nada a mudar no software: a sessão traz `pessoaDaMube` e o `ConversasMube` trata do resto.
- **Ícones dos grupos:** cada TaskForce leva o ícone do assunto pelo nome (Marketing, Recrutamento, Processual, Financeiro, CRM, Bot, Imóveis, Suporte, Site), com o logótipo da Mube no canto; o geral fica com o logótipo.

### Da 0.14.0 para a 0.14.1

- **Correção:** um ticket criado a partir de várias mensagens ficava só com a primeira. Sem SQL novo.

### Da 0.13.0 para a 0.14.0

- **Sem SQL novo.**
- **`ConversasMube`:** o ecrã das conversas com a Mube, pronto (§3.8). Um software que tinha o seu próprio chat pode trocá-lo por este e apagar o seu.
- **As contas da Mube no software:** a `equipa()` continua a mandar toda a gente; a Mube sabe quais dessas contas são dela (pelo e-mail, ou marcadas no Operacional — uma vez, vale em todos os projetos) e o pacote deixa-as fora de Acessos, das conversas como pessoas da equipa e do suporte. Um software que escondia as contas da Mube na `equipa()` (por e-mail ou por uma lista própria) pode deixar de o fazer.
- **`GravadorDeAudio` com `autoIniciar`:** começa a gravar logo que aparece.

### Da 0.12.0 para a 0.13.0

- **SQL novo** (uma linha): o SQL grava a sua versão em `mube_estado`. Reaplicar o `componente-mube.sql` (§3.3).
- **O modo de hoje passa a ser o de omissão:** `relatosAbertos` e `proprios` vêm ligados. Cada pessoa com sessão reporta e acompanha os seus pedidos; o gestor dá em Acessos «Ver todos», a Drive e as Credenciais. Para manter o modo anterior, passar `relatosAbertos: false` e `proprios: false`. **Quem atualiza de uma versão anterior sem estas opções muda de modo:** quem tinha o suporte e não é gestor passa a ver só os seus pedidos, até o gestor lhe dar «Ver todos».
- **Comentar, aceitar ou recusar o próprio ticket já não pede código do software:** a primeira vez, o pacote junta a pessoa à lista de liberados (sem Drive nem credenciais). Um software que fazia isto à mão (antes de reencaminhar o pedido) pode deixar de o fazer.
- **A cópia acerta-se sozinha:** quando alguém abre a lista e a última sincronização tem mais de 30 minutos, o pacote pede à plataforma os tickets alterados desde então (`GET /api/v1/tickets?desde=`), sem atrasar a lista. Junto com isto, a plataforma tenta cada webhook dos tickets durante cerca de 4 h 25 min (6 tentativas), em vez de 6 minutos.
- **`aoFalhar(erro, { onde, nivel })`:** as falhas do pacote (a cópia que não grava, um gancho que rebentou, o SQL atrasado) vão para o registo de erros do software. Sem a opção, continuam no `console.error`. Ex.: `aoFalhar: (erro, { onde, nivel }) => nivel === "aviso" ? Sentry.logger.warn(onde) : Sentry.captureException(erro, { tags: { mube: onde } })`.
- **O SQL atrasado avisa:** uma vez por processo, o pacote confere a versão gravada pelo SQL; abaixo da que precisa, avisa pelo `aoFalhar` (`onde: "sql"`).

### Da 0.11.1 para a 0.12.0

- **Sem SQL novo.**
- **`proprios: true`** em `criarRotasMube` (pede `relatosAbertos`; desligado por omissão): cada pessoa com sessão vê e acompanha os seus pedidos — os tickets que reportou (ou a que juntou um relato) e as sugestões que fez. Ver os de toda a equipa, tickets e sugestões juntos, é o «Ver todos» em Acessos (guardado onde ficava a permissão de Sugestões; `todos` no `utilizador()` sobrepõe-se); o gestor vê sempre tudo. `liberado` passa a querer dizer só que a pessoa escreve na plataforma (comentar, aceitar, recusar) — o software liberta-a antes de escrever — e a Drive e as credenciais escolhem-se uma a uma. A sessão traz `tickets` e `todos`. Um ticket ou uma sugestão de outra pessoa responde `404`.
- **Acessos:** cada coluna tem «Todos» / «Nenhum», só para quem está na lista (com uma procura, só os encontrados). Com `proprios`, as colunas são «Ver todos», «Drive» e «Credenciais». Saiu o «Dar a todos» do topo; o texto explica cada coluna; «Descartar» repõe também as Sugestões.
- **Tickets das conversas:** `criarTicket` aceita várias mensagens (a mais antiga cria o ticket e as outras juntam-se no mesmo pedido); com uma só, como antes.

### Da 0.11.0 para a 0.11.1

- **Sem SQL novo.**
- No telemóvel, os tickets aparecem no quadro por fases (passa-se para o lado), e não em lista.

### Da 0.10.0 para a 0.11.0

- **Sem SQL novo.**
- **Entregas** (`useEntregasMube`, `GET entregas`): as entregas que a Mube publicou, com a data e o que a Mube escolheu mostrar em cada uma (nome, descrição, progresso, tickets e tarefas; o resto vem a `null`). Vê-as quem tem `entregas: true` no `utilizador()`; sem o campo, só o `gestor`.
- **Reuniões** (`useReunioesMube`, `GET reunioes`): todas as reuniões com a Mube em que esteve alguém da equipa (pelo email da conta, por isso a `equipa` tem de o trazer). Vê-as quem tem `reunioes: true` no `utilizador()`; sem o campo, só o `gestor`.
- **`grupos` no `utilizador()`**: quem cria e gere os grupos com a Mube, à parte do `gestor`. Sem o campo, vale o `gestor`. Escolher quem está no grupo geral continua só do `gestor`.
- **`ticketsDaConversa`** traz também `prioridade`, `prazo`, `criado_em` e `atualizado_em`, para desenhar o quadro dos tickets de um grupo.
- **`useNaoLidosMube()`** devolve também `conversas`: em quantas conversas a pessoa está, para o software decidir se mostra a entrada no menu.
- Se o software tem uma barreira própria antes da rota, deixar passar `GET entregas` e `GET reunioes`: quem decide é o pacote.
- Sem o Operacional atualizado, as duas rotas respondem `404`.

### Da 0.9.0 para a 0.10.0

- **Sem SQL novo.**
- Passar `gestor` no `utilizador()` (se ainda não passa: é o mesmo do separador «Acessos»).
- **Grupos da gestão, avisos dos tickets, sugestão da IA, fixadas, decisões e pesquisa** (só com `conversas: true`). Ver «Grupos da gestão, avisos dos tickets, fixadas e decisões» no §3.8.
- **Rotas novas no servidor** (todas `conversas/*`): `POST conversas`, `PATCH|DELETE conversas/<id>`, `GET|PUT conversas/gestao`, `GET conversas/pesquisa`, `GET conversas/decisoes`, `GET conversas/<id>/destaques`, `PUT conversas/<id>/mensagens/<m>/destaque`, `POST conversas/<id>/tickets/<n>/aceite|recusa` e `POST conversas/<id>/ticket/sugestao`.
- Opcional: `retencaoDias` para a cópia das mensagens.
- Sem o Operacional atualizado, nada muda: a plataforma não manda `pode_gerir`, avisos nem destaques.

### Da 0.8.2 para a 0.9.0

- **Sem SQL novo.**
- **Tickets a partir das mensagens das conversas** (só com `conversas: true`): `criarTicket`, `acrescentarATicket`, `desligarTicket` e `ticketsDaConversa` no `useMensagensMube`; `definirPermissao` no `useConversasMube`; `MensagemMube.ticket`, `ConversaMube.pode_criar_tickets` e `ConversaMube.permissoes`. Ver «Tickets a partir das mensagens» no §3.8.
- **Rotas novas no servidor** (todas `conversas/*`): `POST|PUT|DELETE conversas/<id>/mensagens/<m>/ticket`, `GET conversas/<id>/tickets` e `PUT conversas/<id>/permissoes`. Se o software tem uma barreira própria antes da rota, deixar passá-las como as outras das conversas.
- Sem o Operacional atualizado, nada muda: a plataforma não manda `pode_criar_tickets` e os botões não aparecem.

### Da 0.8.1 para a 0.8.2

- **Sem SQL novo.**
- **A página vai junto:** o `RelatarMube` acrescenta ao texto do relato ou da sugestão a página onde a pessoa estava, sem a query. O formulário diz isso à pessoa.
- **O botão responde sempre:** um clique antes de a sessão chegar abre o formulário quando ela chega; se não chegar em 3 s, ou se a conta não tiver acesso, aparece um aviso.
- **O atalho ⌥⇧R** não abre com uma janela modal do software aberta, porque o formulário ficaria sem cliques nem foco.
- **«Ver o ticket» e «Ver a sugestão»** abrem também com `navegar={router.push}`, na própria página do suporte ou vindo de outra.
- **Formulário:** o foco abre na descrição, não se fecha a meio do envio, e fechar a gravar larga o microfone.

### Da 0.8.0 para a 0.8.1

- **Sem SQL novo.**
- **`abrirRelatoMube("sugestao")`** abre o formulário já em «Sugestão». Os atalhos do software devem abrir este formulário, com o `<RelatarMube sugestoes />` montado no layout, em vez de terem um formulário próprio.

### Da 0.7 para a 0.8

- **SQL novo:** corre `sql/componente-mube.sql` outra vez (cria `mube_acessos_sugestoes`). Sem ele, ninguém tem a permissão, e o resto funciona.
- **Sugestões:** saíram dos tickets. Dá a permissão em Acessos a quem deve ver a secção (§3.9).
- **`aoMudarTicket`:** deixa de receber `tipo`, porque um ticket é sempre um erro. Para as sugestões, usa `aoMudarSugestao`.
- **`TipoDeTicket`** saiu dos tipos do pacote.

### Da 0.6 para a 0.7

- **Sem SQL novo** (o tipo do ticket fica no `dados` de `mube_tickets`).
- **Sugestões, relatos abertos e `aoMudarTicket`** (opcionais, desligados por omissão): §3.9. Sem as opções, nada muda.
- **O contador do menu das conversas** (`useNaoLidosMube`) passa a contar na cópia, de minuto a minuto, sem ir à Mube: confirmar que o webhook está configurado (§3.7), senão o número não se atualiza. A forma de o usar não muda.

### Da 0.5 para a 0.6

- **SQL novo** (só usado com as conversas): voltar a correr o `componente-mube.sql`.
- **Conversas com a Mube** (opcional, desligadas por omissão): §3.8. Sem `conversas: true`, nada muda.

### Da 0.4 para a 0.5

- **Sem SQL novo.**
- **Reportar um problema em qualquer página:** pôr o `<RelatarMube href="/suporte" />` no layout com sessão, ao lado do `<AvisoMube />` (§3.5, passo 4). Opcional: um botão "Reportar um problema" no menu com `abrirRelatoMube()`.

### Da 0.2 / 0.3 para a 0.4

- **Sem SQL novo.**
- **`PaginaMube` sem moldura por omissão**, a ocupar a área toda: quem tinha `moldura={false}` pode tirá-lo; quem quer o cartão passa `moldura`.
- **Tirar os remendos de CSS**, se os houver: o z-index dos painéis (agora abrem no fim da página) e o `animation-fill-mode` do `animar-aparecer` (já vem certo).
- **A altura do aviso** passa a ser a variável `--mube-aviso-baixo` (§3.5). Um seletor de CSS sobre o `<a>` fixo do aviso deixa de funcionar: o aviso tem agora o botão de fechar ao lado do link.
- **`<ContadorMube />`** para o número no item do menu, se se quiser trocar o feito à mão.
- **Menos avisos:** cada pessoa só vê os dos seus tickets (o gestor vê todos) e as etapas internas deixam de avisar. Os avisos antigos também se arrumam.

### Da 0.1 para a 0.2

- **SQL novo:** reaplicar o `componente-mube.sql` (acrescenta `mube_liberados.credenciais` e a tabela `mube_tour`). Sem isto continua a funcionar, mas sem as Credenciais e com o convite ao tour sempre à vista.
- **O suporte passa a ser uma página** (§3.5): trocar o `<ComponenteMube />` do layout pelo `<AvisoMube href="/suporte" />`, criar a página com o `<PaginaMube />` e pôr o item "Suporte" no menu com `useNovidadesMube()`. O `<ComponenteMube />` antigo continua a funcionar, se se quiser adiar.
- **Credenciais:** o gestor liga, em Acessos, quem as pode enviar (por omissão ninguém).
- **Dependências:** o pacote passa a instalar o `remotion` e o `@remotion/player` (a animação do convite e do tour).

---

## 9. Quando algo não funciona

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| O botão Suporte não aparece | sem sessão (`utilizador()` devolve `null`) | confirmar a sessão do projeto na rota |
| "Sem acesso ao suporte" | o software usa o modo anterior (`proprios: false`) e a pessoa não está liberada (`nao_liberado`) | o gestor liberta-a em Acessos |
| Erro `sql` no registo de erros (`aoFalhar`) | o SQL do pacote não foi reaplicado depois de atualizar | correr o `componente-mube.sql` (§3.3) |
| O separador Acessos não aparece | `gestor` não vem `true` | devolver `gestor: true` para quem gere |
| Acessos dá `equipa_por_configurar` | falta a opção `equipa` na rota | acrescentá-la (§3.4) |
| `mube_por_configurar` | falta uma variável `MUBE_*` | ver §3.2 e fazer redeploy |
| `401 credencial_invalida` | chave errada, revogada, ou IDs trocados | gerar a chave de novo no Operacional e confirmar os IDs |
| `plataforma_indisponivel` | o Operacional não respondeu | os tickets continuam a aparecer pela cópia; tentar de novo |
| Os tickets não mudam de estado | o webhook não chega | URL do webhook no Operacional (§3.7) e o middleware (§3.6); no Operacional, o histórico do ticket mostra cada envio e o erro |
| Webhook responde `401 assinatura_invalida` | a `MUBE_CHAVE` do projeto não é a do Operacional | usar a chave ativa do projeto |
| Drive dá `sem_drive` | a pessoa não tem a Drive em Acessos | o gestor liga-a |
| Credenciais dão `sem_credenciais` ou o separador não aparece | a pessoa não tem as Credenciais em Acessos | o gestor liga-as (por omissão ninguém as tem) |
| Imagens ou áudio não abrem | CSP do projeto | §3.6 |

---

## 10. Lista para conferir

- [ ] Pacote instalado com a última tag
- [ ] `MUBE_URL`, `MUBE_CLIENTE_ID`, `MUBE_PROJETO_ID`, `MUBE_CHAVE` no servidor (local e produção)
- [ ] SQL corrido no Supabase do projeto
- [ ] Rota `app/api/mube/[...caminho]/route.ts` com `utilizador` e `equipa`
- [ ] A página com o `<PaginaMube />` (sem margens do layout à volta), o item "Suporte" no menu (`useNovidadesMube` ou `<ContadorMube />`) e o `<AvisoMube />` com o CSS no layout com sessão
- [ ] `/api/mube/webhook` fora do login no middleware
- [ ] URL do webhook guardado no Operacional
- [ ] `aoFalhar` ligado ao registo de erros do software (ex.: Sentry)
- [ ] Acessos escolhidos pelo gestor («Ver todos», Drive, Credenciais)
- [ ] Teste: um relato com um ficheiro, um comentário da Mube a chegar ao componente, um aceite
- [ ] Com as conversas (§3.8): `conversas: true` e `equipa` na rota, SQL reaplicado, o grupo geral e os membros da Mube no chat, uma mensagem da central a chegar e a resposta a voltar
- [ ] Uma pessoa sem «Ver todos» reporta, vê só o seu ticket e comenta-o.
- [ ] Com a permissão de Sugestões em Acessos: a pessoa vê a secção, envia uma sugestão, e ela aparece em Sugestões no Operacional.
