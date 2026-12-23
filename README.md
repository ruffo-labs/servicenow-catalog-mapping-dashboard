# Catalog Mapping — visualizador da análise

Página para apresentar a análise de itens de catálogo do ServiceNow a partir do
JSON exportado. Sem build e sem dependência externa — o único código de servidor é
um `server.js` de ~130 linhas que usa só o Node, para poder listar as pastas de
arquivos e guardar os importados.

São **dois arquivos e duas pastas**: o mapeamento do catálogo de hoje (o AS IS,
em `file/`) e, opcionalmente, o catálogo que vai ser construído (o TO BE, em
`file-to-be/`). O primeiro se basta; o segundo só faz sentido em cima do
primeiro, e é por isso que a seção TO BE só existe depois que o AS IS é carregado.

**Estado: V1 fechada (setembro/2026).** As catorze abas estão de pé sobre os dois
arquivos reais — o mapeamento de 248 itens e o TO BE de 306 —, sem erro de
console e com o desempenho medido em *Como testar*. O que ficou de fora está em
*O que ficou em aberto*, e nada lá é bloqueio: são escolhas que dependem de
alguém decidir, não de código faltando.

## Migração para React + TypeScript (em andamento, novembro/2026)

O app foi feito para uma pessoa só; vai passar a atender várias (cada uma vê os
seus arquivos, com compartilhamento depois). Decisões já tomadas: **Vite + React +
TypeScript**, uma rota por aba, e **o duplo clique (`file://`) deixa de ser
requisito** — o servidor agora é parte do produto.

O app novo mora em `web/`. O legado (`index.html`, `app.js`, `styles.css`,
`server.js` na raiz) **continua de pé e é a régua**: nada dele sai antes de a
última aba ser portada.

**Feito — passo 1, a lógica sem DOM** em `web/src/core/` (13 módulos, fatiados do
`app.js` sem reescrever): `utils`, `state` (o `S`, ainda singleton), `ingest`,
`complexidade`, `entorno`, `volconv`, `ofertas`, `condicoes`, `xlsx`, `planilhas`,
`tobe`, `criar`, `comparar`. Cada módulo ainda tem `// @ts-nocheck`: o porte foi
literal de propósito; **tipar um módulo por vez** é o trabalho seguinte, e é aí
que o `tsc` passa a valer.

Diferenças em relação ao legado, todas na borda:
- `ingest()` e `ingestToBe()` **lançam `ErroDeArquivo`** em vez de chamar `toast()`
  e devolver `false`; quem chama mostra a mensagem. Não tocam mais no DOM.
- `CONV[...].ico` virou texto (`'check'`/`'warn'`), não SVG: ícone é da UI.
- Ficaram no legado, para virar componente: tudo que devolve HTML (`*Card`,
  `*Page`, `offStat`, `condHtml`, `barChart`…), eventos, navegação e a biblioteca
  de arquivos.

**A régua:** `npm run baseline` (em `web/`) roda o `app.js` legado num jsdom e grava
hashes e contagens dos três clientes (Natura, Afya, Assaí) em
`web/tests/baseline/baseline.json`; `npm test` roda os módulos novos e exige o
mesmo resultado — totais, nota de complexidade de cada item, as três planilhas
(AS IS, TO CREATE, comparativo) e o arquivo para criar. O `gerado_em` fica fora
do hash. Os JSON dos clientes continuam em `file*/` na raiz; sem eles o teste é
pulado. Se mexer em regra de negócio de propósito, regenere o baseline **e diga
por quê** no commit.

**Feito — passo 2, o esqueleto React** em `web/src/`:
- `store.ts` — ponte entre o `S` do core e o React: `abrir(balde, texto, nome)` chama
  `ingest`/`ingestToBe` e avisa; `useCatalogo()` re-renderiza quem usa. O core segue
  mutando `S` como no legado; este é o único ponto a trocar quando houver estado de
  verdade. `S` sai exportado como `any` até o core ser tipado.
- `views.ts` — `ABAS` e `GRUPOS` (o `VIEWS`/`GRUPOS` do legado), agora com **uma rota
  por aba**: `/visao-geral`, `/catalogo/{itens,variable-sets,service-offering,flows,user-criteria}`,
  `/entorno/{sla,notificacoes,reports,portais}`, `/estrutural/{tabelas,volume,conversacional}`,
  `/tobe/{visao-geral,catalogo}`, `/tocreate`. Aba nova = uma entrada em `ABAS` + o id no grupo.
- `Layout.tsx` — cabeçalho e navegação em dois níveis; a aba corrente **é a rota**
  (não existe `S.view`). Clicar na seção volta à última aba visitada nela. Sem arquivo
  carregado, qualquer rota redireciona para `/` — como o legado, F5 volta à escolha.
- `pages/Escolha.tsx` — lista da pasta, importar e arrastar; serve ao mapeamento (`/`) e
  ao TO BE (embutida nas abas dele). Arquivo recusado mostra a mensagem do
  `ErroDeArquivo` e não troca o que já estava carregado.
- `api.ts` — as rotas `/api/files`, `/api/tobe` e `/api/tocreate` (só escrita) do `server.js` atual.

Conferido no navegador com o Natura: escolha → visão geral, contadores certos (248
itens, 150 variable sets, 267 flows), navegação entre seções e volta à última aba,
TO BE recusando arquivo errado, TO BE de 306 itens liberando o TO CREATE, sem erro de
console. `tsc` e `npm test` limpos.

**Rodar o app novo:** `npm install` (uma vez) e `npm run dev`, ambos em `web/`. O
script `scripts/dev.mjs` sobe o `../server/index.js` (porta 8080: login e arquivos por
dono) e o Vite (http://localhost:5173, com proxy de `/api` para a 8080); Ctrl+C derruba
os dois. `npm run dev:web` sobe só o Vite. Na primeira vez, crie a conta na tela de
login. O app legado: `node server.js` (ver "Backend").

**Passo 3, abas portadas — todas.** Para acrescentar uma aba: uma entrada em `ABAS`/`GRUPOS`
(`views.ts`) e o componente em `PORTADAS` no `App.tsx`:
- **Visão geral** — `pages/Overview.tsx` + `pages/overview/TileDetail.tsx`. Conferida
  contra o legado com o Natura: o texto da tela sai **idêntico** (mesmo hash, 2.310
  caracteres). Exportar catálogo (.xlsx) já funciona.

- **Itens de catálogo** — `pages/Itens.tsx` + `pages/itens/ItemCard.tsx`: filtros,
  busca, ordenação, paginação e o card com as 11 seções (complexidade, mapeamento,
  variáveis em forma de formulário ou tabela, variable sets, UI policies, client
  scripts, service offerings, flows, restrições, volume/conversacional, entorno).
  Conferida contra o legado com o Natura: lista da página, barra de filtros, paginador
  e **um card inteiro expandido (17 seções, 30 sub-cards, 33.812 caracteres) saem
  idênticos** (mesmo hash). Conferidos também filtro por complexidade (73 Alta), página
  2 com 24 por página, busca com a dica "encontrado em", troca formulário↔tabela e
  `/catalogo/itens/:id` abrindo o item na página dele.

- **TO CREATE** — `pages/ToCreate.tsx`: a visão geral do que vai ser criado (itens novos e
  reescritos, variáveis, variable sets citados, frases, flows), as regras que montaram o
  arquivo e a lista do que ficou de fora; sem TO BE, mostra a dependência. *Exportar para
  Excel* usa `fonteCriar()`. Conferido contra o legado: Natura (14.904 caracteres), Assaí
  (3.481) e a tela vazia — mesmos hashes.
- **As sete listas simples** — Variable Sets (`pages/VariableSets.tsx`), Flows
  (`Flows.tsx`), User Criteria (`UserCriteria.tsx`), Service Offering (`Ofertas.tsx`),
  e SLA/OLA, Notificações e Reports (`EntornoListas.tsx`). Todas sobre
  `ui/ListaCards.tsx`: a aba entrega a lista já filtrada e ordenada, a barra de
  seletores e o card (`CardSimples` é a moldura comum). Conferidas contra o legado com
  **Assaí e Natura**: a página 1 de cada aba, o contador, o paginador e o primeiro card
  inteiro expandido saem idênticos (mesmos hashes); no Natura também um card do meio da
  lista e o filtro "só as que excluem item" das notificações (23). Filtros de oferta
  conferidos: 229 não operacionais, 2 sem SLA e com aprovação, 51 OLA ativos.

  Diferenças deliberadas em relação ao legado: o "Expandir tudo" da aba Service Offering
  agora abre as **ofertas** da lista filtrada — no legado abria os ids dos itens, ou
  seja, não abria nada; e o id de uma oferta sem `sys_id` (`nome:…`) vai codificado na
  URL (`rotaReg` usa `encodeURIComponent`).

- **O grupo Estrutural** — Tabelas (`pages/Tabelas.tsx`), Volume (`Volume.tsx`) e
  Conversacional (`Conversacional.tsx`). Conferidas contra o legado com o **Natura**
  (Tabelas fechada e com as 5 linhas abertas; Volume com 248 linhas e com janela 90 dias +
  ordem por nome + só medidos = 219; Conversacional página 1 com o banner, um card
  expandido, e o recorte bloqueados + com formulário = 65) e com o **Afya**, que não traz o
  bloco conversacional — aí a aba mostra "Sem dado neste arquivo" e **mantém a barra de
  filtros**, igual ao legado. Todos os hashes batem.

  Volume é tabela, não card, e a janela (`volWin`) vem da URL: o `volK()` do core ainda
  existe mas lê o `S.volWin` legado e **não é usado pelo app novo**; a página calcula a
  chave da janela a partir do filtro. Tabelas não tem barra de filtros (como no legado).
  `ListaCards` ganhou a prop `semDados`, para a aba que depende de um bloco ausente.

- **Portais** — `pages/Portais.tsx`. Página, não lista (dois registros): os portais e a
  cobertura por catálogo. Conferida contra o legado nos **três clientes** — Natura
  (2 portais, com o alerta de catálogos fora de portal), Assaí (4 portais) e Afya (0
  portais, só o aviso) —, texto idêntico (mesmos hashes).

- **TO BE** — visão geral (`pages/TobeVisaoGeral.tsx`) e de-para (`TobeDepara.tsx` +
  `pages/tobe/pecas.tsx`, o card). `pages/Tobe.tsx` decide: sem o segundo arquivo
  carregado, as duas abas mostram a escolha (`Escolha` embutida). A barra do arquivo
  traz *Gerar arquivo para criar* (modal `ui/DialogCriar.tsx`, `gerarParaCriar()` em
  `ui/download.ts`: grava em `file-to-create/` e, se falhar, baixa), *Exportar
  comparativo (.xlsx)* e *Trocar arquivo* (`limparTobe()` na store). Os contadores de
  desfecho e de ação da visão geral são `<Link>` para
  `/tobe/catalogo?tbStatus=…` / `?tbAcao=…`; filtros do de-para: `tbStatus`, `tbAcao`,
  `tbCx`, `tbSort` (padrão `vol`).

  Conferido contra o legado: **Natura** (visão geral idêntica, 2.527 caracteres; lista
  da página 1, o recorte "dividido" — 31 —, "análise humana" — 74 — e o filtro
  criar + mais complexos no TO BE — 31 —; cards expandidos) e **Assaí** (visão geral
  com o bloco de Service Offering, 3.757 caracteres; lista; um card expandido de
  97.983 caracteres, com oferta cravada) — todos com os mesmos hashes. A única
  diferença que apareceu era um espaço entre os selos da faixa *Vira*, já corrigido.
  Conferidos também o modal (abre, desmarcar uma chave e cancelar, reabrir com tudo
  ligado) e *Trocar arquivo*. **Não exercitados**: gravar de fato o arquivo em
  `file-to-create/` e clicar em *Exportar comparativo* (a geração em si é coberta pelo
  `npm test`; faltou só o clique na tela).

  Diferença conhecida: o contador da visão geral não fica "pressionado" quando o mesmo
  filtro já está ativo no de-para (no legado ficava, porque o filtro era estado global).

Filtros, busca e página **moram na URL** (`?cat=…&cx=Alta&sort=cx&per=24&p=2&q=…`,
nomes iguais aos campos do `S` legado): uma visão filtrada vira link. `useFiltros()`
em `ui/lista.tsx` é o padrão para as próximas abas de lista; mudar um filtro volta à
página 1. A busca é o campo do cabeçalho (`Layout.tsx`, só nas abas de `COM_BUSCA`),
com `/` para focar e `Esc` para limpar. As abas de lista aceitam `…/:id` (o registro
já aberto); `rotaReg(aba, id)` monta o link.

Estado de expansão: o card aberto é `useState` da página; `Section` e `SubCard`
(`ui/blocks.tsx`) guardam o próprio estado e recebem o corpo como **função**, só
chamada quando abertos — abrir um card não monta o que está fechado dentro dele, e
fechar o card desmonta tudo (é assim que "tudo começa fechado" sai de graça).

Peças compartilhadas em `web/src/ui/`: `blocks.tsx` (`Kv`, `Note`, `SysId`, `SubCard`,
`Section`, `Badge`, `CodeBox`), `form.tsx` (o formulário, a tabela de variáveis e
`vsetDoLink`), `listas.tsx` (policies, scripts, flows, user criteria e variable sets),
`env.tsx`, `ofertas.tsx`, `volconv.tsx`, `complexidade.tsx`, `Cond.tsx` (condição em
chips), `lista.tsx`, `cores.ts`, `copiar.ts`, `icons.tsx` (os SVG do `ICON` do legado),
`BarChart.tsx`, `pills.tsx` (`ItemPills` leva ao card do item), `toast.tsx`
(`toast()` de qualquer lugar + `<Toast/>` no App) e `download.ts` (`baixar`,
`exportarExcel`). Estado de tela que era do `S` (`S.tile`, `S.barOpen`) virou
`useState` local do componente — por isso fecha ao sair da aba; os dados continuam
no `S` do core.

Convenções do porte: o que era `data-act="goto"` virou `<Link>`; o card de um item
tem rota própria, `/catalogo/itens/:id` (`rotaItem()` em `views.ts`), e a aba Itens
é quem vai abri-lo. Os contadores do entorno/estrutural são `<Link>` para a aba.

**Estado: o app novo tem as 17 telas do legado** — visão geral, as 12 abas do AS IS, TO BE
(2 abas) e TO CREATE —, todas conferidas contra o legado por hash do texto, com as ressalvas
registradas em cada item. Não há mais nada do legado que o app novo não faça, exceto o que
está em *Pendências da migração*.

**Pendências da migração**
- **Conferência visual:** as comparações foram por texto e estrutura (hash do `innerText`).
  O screenshot do painel do navegador não funcionou nas sessões da migração; um olhar
  humano nas telas ainda não aconteceu.
- **Cobertura por cliente:** Natura e Assaí foram conferidos nas abas de lista, Estrutural,
  TO BE e TO CREATE (Assaí não passou por Tabelas, Volume e Conversacional); o Afya só em
  Estrutural (incluindo o caso sem o bloco de conversacional) e Portais.
- **Cliques não exercitados:** *Exportar para Excel* do TO CREATE, *Exportar comparativo*
  e a gravação real do arquivo para criar em `file-to-create/` (a geração é coberta pelo
  `npm test`; faltou o clique na tela).
- **Tipos:** os 13 módulos de `src/core` ainda têm `// @ts-nocheck` e `S` sai como `any`.
- **Testes de tela:** só o `core` tem teste automatizado.
- **Legado:** `index.html`, `app.js` e `styles.css` na raiz continuam de pé como régua. Só
  devem sair depois de alguém olhar o app novo.

### Backend (`server/index.js`)

Substitui o `server.js` para o app novo. Só Node (>= 22): SQLite embutido
(`node:sqlite`), scrypt e sessão por cookie.

- **Usuário:** e-mail + senha (mín. 8), cookie `sid` HttpOnly/SameSite=Lax, sessão de 30
  dias, 10 falhas de senha por e-mail+IP em 15 min travam o login. Cadastro aberto; com
  `CONVITE=<código>` no ambiente, o cadastro exige o código.
- **Dono:** os JSON ficam em `data/arquivos/<id>.json`, o banco (`data/catalogo.db`) diz de
  quem é e com quem foi compartilhado. `data/` fica fora do git — é dado de cliente.
  O primeiro cadastro herda `file/`, `file-to-be/` e `file-to-create/` (importa uma vez).
- **Compartilhar:** o dono dá acesso de **leitura** por e-mail (botão na lista de
  arquivos); o outro vê o arquivo marcado "de fulano". Só o dono apaga, compartilha ou
  revoga. Arquivo alheio sem acesso responde 404, igual a id que não existe.
- **Rotas:** `/api/auth/{registrar,entrar,sair}`, `/api/eu`, `GET /api/{files,tobe,tocreate}`
  (lista), `PUT /api/{files,tobe,tocreate}/<nome>` (o balde vem da rota), `GET|DELETE
  /api/arquivos/<id>`, `/api/arquivos/<id>/compartilhos`. Arquivo se abre por **id**, não
  por nome (nomes repetem entre donos).
- **Produção:** `npm run build` em `web/`, depois `node server/index.js` na raiz serve
  `web/dist` (com fallback de rota do React). Atrás de HTTPS, `COOKIE_SECURE=1`.
- O `server.js` da raiz e o app legado deixam de ser servidos pelo `npm run dev`; para
  rodar o legado, `node server.js` em outra porta (`PORT=8081`).

**Pendente do backend:** rodar atrás de HTTPS/proxy de verdade, recuperar senha, papel de
admin, teste automatizado da API (hoje só testada com curl e no navegador).

> **Retomando o projeto?** Leia, nesta ordem: *Arquivos*, *Como o app funciona por
> dentro* e *Decisões e por quê*. A última seção é a mais importante — várias
> escolhas parecem erradas até você saber o motivo, e "consertá-las" quebra coisa
> que funciona.
>
> Antes de mexer nas abas de uma seção específica, leia em *Particularidades do
> dado*:
>
> - **Entorno** (SLA/OLA, Notificações, Reports, Portais) → *O vínculo com o item
>   vem em dois níveis* e *Citar não é incluir*.
> - **Estrutural** (Tabelas, Volume, Conversacional) → *Volume zero não é volume
>   não medido*, *"Apto" não quer dizer "pronto"*, *Bloco ausente é diferente de
>   bloco vazio* e *A tabela de task não diz de qual caso ela é*.
> - **TO BE** (Visão geral, Informações do Catálogo) → *Item mantido não é
>   trabalho a fazer* e *O de-para se apoia no arquivo AS IS carregado*.
>
> E antes de mexer na nota de complexidade, leia *Complexidade: duas notas* até o
> fim, inclusive *Por que a calibragem mudou*. Os pesos de hoje são resultado de
> medição, não de intuição, e há um método descrito para refazer a medição.
>
> São as regras que o desenho dessas abas segue. Ignorá-las produz uma tela que
> afirma o contrário do que o dado diz — que é pior do que não mostrar nada.

---

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | só a marcação: cabeçalho, busca e os contêineres vazios que o JS preenche (~85 linhas) |
| `styles.css` | todo o visual — tokens de cor no `:root`, componentes, impressão |
| `app.js` | tudo que é comportamento, num IIFE só, dividido por seções comentadas (~5.220 linhas) |
| `server.js` | servidor local mínimo, sem dependência: serve a pasta, lista as três pastas de JSON e grava o que for importado ou gerado |
| `file/` | os JSON do **mapeamento** (AS IS). Não entra no git (`.gitignore`) — são dezenas de MB de dado do cliente |
| `file-to-be/` | os JSON do **catálogo novo** (TO BE). Também fora do git, e separada de propósito: ver *Decisões* |
| `file-to-create/` | o que a tela **gera**: o catálogo pronto para criação: o que vai ser criado sem id próprio, com os ids citados trocados por `{nome}`. Só de escrita — nada é lido daqui |

`index.html`, `styles.css` e `app.js` precisam ficar **na mesma pasta**.

## Como usar

```bash
node server.js
```

e abra `http://localhost:8080`. A tela de abertura lista os JSON que estão em
`file/` — é só clicar num deles. Importando um arquivo novo (botão ou arrastando),
ele é carregado **e guardado em `file/`** para as próximas vezes. O servidor não
sobrescreve: se o nome já existe, vira `mapa (2).json`. A pasta vai acumulando e a
limpeza é manual, de propósito.

Dá para abrir o `index.html` por duplo clique também. Aí a lista da pasta não
aparece — o navegador não deixa uma página local ler diretório — mas o botão de
importar e o arrastar continuam funcionando, e a própria tela explica isso.

**A página sempre abre na escolha do arquivo**, inclusive ao dar F5. Nada fica
guardado no navegador.

### O segundo arquivo (TO BE)

Depois que o mapeamento carrega, aparece a seção **TO BE** na barra, em cor
própria. Ela começa vazia, com a lista de `file-to-be/` e o botão de importar —
o mesmo comportamento da tela de abertura, só que para a outra pasta. Trocar o
arquivo do mapeamento descarta o TO BE junto: o de-para é ancorado nos `sys_id`
do AS IS e manter os dois fora de sincronia produziria ligação errada em silêncio.

Tudo é processado no próprio navegador; o servidor só serve arquivo estático e
grava na pasta. O dado não sai da máquina.

---

## Como o app funciona por dentro

### O ciclo de render

Não há framework nem DOM incremental. O modelo é simples e vale entender antes de
mexer:

1. Todo o estado vive no objeto **`S`**, no topo do `app.js`.
2. Qualquer interação muda um campo de `S` e chama **`render()`**.
3. `render()` reconstrói o `innerHTML` da lista inteira a partir de `S`.

O DOM é **derivado**, nunca fonte de verdade. Não guarde estado em classe CSS nem
em atributo — o próximo render apaga. Em compensação, não existe dessincronização:
o que está na tela é sempre função de `S`.

Isso é viável porque só a página corrente é renderizada (12 a 96 cards) e o corpo
expandido só é gerado para os cards abertos. No export de 248 itens, doze das
catorze abas montam em até 20 ms; as duas que desenham tudo de uma vez custam
mais — o de-para do TO BE, ~30 ms, e a tabela de Volume com as 248 linhas, ~73 ms.
Folga suficiente para o modelo continuar simples.

### Campos de `S`

| Campo | Para que serve |
|---|---|
| `raw`, `srcName` | JSON original e nome do arquivo carregado |
| `items`, `vsets`, `crits` | as listas de topo que descrevem o item por dentro |
| `flows` | flows únicos, montados por `buildFlows()` a partir dos itens |
| `itemById`, `vsetById`, `critById`, `varById` | índices por `sys_id`, usados para resolver referências |
| `vsetUsage`, `critUsage` | `sys_id` → itens que usam aquele variable set / user criteria |
| `totals` | números da visão geral, calculados uma vez no carregamento |
| `view` | aba corrente: `overview`, `itens`, `vsets`, `flows`, `crit`, `sla`, `notif`, `rep`, `portal`, `tables`, `vol`, `conv`, `tobeOv`, `tobeCat` |
| `tile`, `barOpen` | o que está expandido na visão geral |
| `lastView` | última aba visitada em cada seção, para o clique na seção voltar nela |
| `q`, `catalog`, `cat`, `cx`, `restr`, `sort` | busca e filtros da aba de itens |
| `vsSort`, `vsType` | ordenação e tipo na aba de variable sets |
| `flowTable`, `flowExec`, `flowLink`, `flowSort` | filtros e ordenação da aba de flows |
| `page`, `per` | paginação |
| `open`, `openSec`, `openSub` | o que está expandido: cards, seções e sub-cards |
| `notifs`, `slas`, `reports`, `portals` | as quatro listas do entorno |
| `scope` | o bloco `related_scope` do export: catálogos, tabelas, escopos |
| `tableItems` | tabela de caso → itens que gravam nela |
| `taskTables`, `taskOrfas` | tabela de caso → tabelas de task do mesmo escopo, e as que não casaram com nenhuma |
| `env` | `sys_id` do item → o entorno dele, já separado em citação e tabela |
| `slaKind`, `slaTable`, `slaActive`, `slaLink`, `slaSort` | filtros da aba SLA/OLA |
| `nTable`, `nActive`, `nGen`, `nLink`, `nSort` | filtros da aba Notificações |
| `rTable`, `rType`, `rLink`, `rSort` | filtros da aba Reports |
| `volWin`, `volSort`, `volMed` | janela, ordenação e recorte da aba Volume |
| `convVer`, `convCode`, `convForm`, `convSort` | filtros da aba Conversacional |
| `tobe` | o segundo arquivo já indexado (`itens`, `novos`, `meta`, `T`). `null` = ainda não carregado |
| `tbLib` | lista de `file-to-be/`: `undefined` = não buscada, `'lendo'` = buscando, `null` = sem servidor, `[]` = pasta vazia |
| `tbStatus`, `tbAcao`, `tbCx`, `tbSort` | filtros e ordenação do de-para. Os contadores da visão geral do TO BE escrevem nos dois primeiros |

### O cache `_` em cada item

No carregamento, `prepItem()` pendura um objeto **`_`** em cada item com tudo que
é caro de recalcular: contagens (`_.n`), catálogos (`_.catalogs`), a nota de
complexidade do item e do processo (`_.cx` e `_.cxp`), volume e conversacional
já traduzidos (`_.vol` e `_.conv`,
via `prepVolConv()`), e o **`_.blob`** — o texto concatenado e em minúsculas que
a busca varre.

O mesmo padrão vale para as outras listas: `prepVset()`, `prepSla()`,
`prepNotif()`, `prepReport()` e `prepPortal()`. Todos rodam dentro de
`buildRelated()`, que também monta `S.tableItems` e `S.env`.

Se você adicionar um campo derivado, calcule ali, não no render: o render roda a
cada clique, o `prep` roda uma vez por arquivo carregado.

### Eventos

Dois pontos de escuta, ambos por delegação — nada de listener por card:

- **`document`** captura cliques em `[data-act]`. Ações: `toggle-item`,
  `toggle-sec`, `toggle-sub`, `tile`, `bar`, `grupo`, `tab`, `goto`, `goto-rec`,
  `page`, `copy`, e as do TO BE: `tb-st`, `tb-ac`, `tb-open`, `tb-import`,
  `tb-clear`. `grupo` troca de seção e `tab` de aba — ambas passam por
  `irPara()`, inclusive os contadores clicáveis da visão geral.

  `tb-st` e `tb-ac` alternam o recorte (clicar de novo limpa) e, se você estiver
  na visão geral, levam junto para o de-para. Eles escrevem nos **mesmos campos**
  de `S` que os seletores da barra de filtros do de-para, então o clique na visão
  geral aparece no seletor e vice-versa — não há dois estados de filtro.

  `goto` e `goto-rec` são o mesmo `gotoRecord(view, id)`: levam a qualquer
  registro em qualquer aba, já aberto e na página certa, **limpando os filtros da
  aba de destino** — sem isso o registro poderia estar fora da lista corrente e o
  clique não levaria a lugar nenhum.
- **`#filters`** captura `change` e `click` em `[data-f]`. Nomes batem com os
  campos de `S` (`catalog`, `cat`, `cx`, `restr`, `sort`, `vsSort`, `vsType`,
  `flowTable`, `flowExec`, `flowSort`, `slaKind`, `slaTable`, `slaActive`,
  `slaLink`, `slaSort`, `nTable`, `nActive`, `nGen`, `nLink`, `nSort`, `rTable`,
  `rType`, `rLink`, `rSort`, `volWin`, `volSort`, `volMed`, `convVer`, `convCode`,
  `convForm`, `convSort`, `per`), então o handler faz `S[f] = valor`.
  A exceção é `expandAll`.

Ao criar um filtro, use o mesmo nome no `data-f` e em `S` e ele já funciona.

### Navegação em dois níveis

Catorze abas numa fileira só não se lê, então a barra tem dois níveis: cinco
**seções** em cima e, embaixo, as abas da seção corrente.

| Seção | Abas |
|---|---|
| Visão geral | — (não tem segundo nível) |
| Informações do Catálogo | Itens de catálogo · Variable Sets · Flows · User Criteria |
| Entorno | SLA / OLA · Notificações · Reports · Portais |
| Estrutural | Tabelas · Volume · Conversacional |
| TO BE | Visão geral · Informações do Catálogo |

`S.view` continua sendo **a folha** — a seção é derivada dela por `grupoDe()`, e
não um estado separado que pudesse dessincronizar. Clicar numa seção volta para a
última aba aberta nela (`S.lastView`), o que evita perder o lugar ao circular
entre seções.

**Para acrescentar uma aba:** uma entrada em `VIEWS` (rótulo e função do
contador) e o nome dela na seção certa em `GRUPOS`. Botão, contador e roteamento
saem de graça. Não há mais `<button class="tab">` no `index.html`: os dois níveis
são montados por `buildTabs()`.

Uma seção pode ter `cls`, que vira classe no botão: é assim que o TO BE fica em
outra cor sem caso especial no render.

`buildTabs()` roda **uma vez por arquivo carregado**, não a cada render —
recriar os botões tiraria o foco de quem navega por teclado. Depois disso só
`syncTabs()` mexe no estado de seleção.

### Chaves de expansão

`openSec` e `openSub` guardam strings, e a convenção importa:

- seção: `<id do card>:<chave da seção>` — ex. `0892…cb68:uip`
- sub-card: `<id do card>|<tipo>:<sys_id>` — ex. `0892…cb68|uip:49ad…bed`
- dentro de um variable set, o escopo encadeia: `<id do card>|<id do vset>:vs-vars`

**Toda chave começa pelo id do card que a contém.** É isso que permite
`collapseInside(cardId)` descartar, com um `startsWith`, tudo que está dentro de
um card ao reabri-lo. Se você criar um bloco expansível novo, mantenha o prefixo —
senão ele escapa do "começa sempre fechado" e, pior, passa a ser compartilhado
entre cards (era o bug antigo: abrir uma seção de um variable set a abria em todos
os itens que usavam aquele conjunto).

### `fsig` — a barra de filtros

A barra não é reconstruída a cada render, só quando algum controle muda de valor.
`fsig` é a assinatura dos filtros; se não mudou, o render só atualiza o contador.
Sem isso, abrir um card recriava os `<select>` e você perdia o foco e o dropdown
aberto.

**Ao adicionar um filtro, inclua o campo em `fsig`** — senão o seletor não
redesenha quando o valor muda por código.

### Seções do `app.js`, na ordem

utilidades · estado · carregamento e indexação · **complexidade** · **entorno dos
itens** · **volume e conversacional** · **service offering** · condições do
ServiceNow · visão geral ·
detalhamento da visão geral · **exportação para Excel** · filtros · blocos
reutilizáveis · card do item ·
cards das outras abas · cards do entorno · **TO BE** · **arquivo para criar** ·
**TO CREATE** · **navegação** · listagem e
paginação · eventos · biblioteca de arquivos.

O bloco do entorno dentro do card (`envSection()`, `ENV_KIND`) mora no fim de
*blocos reutilizáveis*, logo antes do card do item, porque é ele quem consome.

A seção **TO BE** vem depois dos cards e antes da navegação porque depende de
quase tudo que veio antes — `complexity()`, `cxSection()`, `vsetsList()`,
`policiesList()`, `scriptsList()` — e é consumida só pelo roteamento.

`viewData(view)` reúne, para cada aba, o filtro, a ordenação e a função que desenha
o card. Fica fora do `render()` porque "ir para este registro" precisa saber em que
página ele cai **antes** de a página ser desenhada.

---

## O que a tela mostra

**Aba Visão geral** — total de itens, categorias, tabelas de caso, execuções de flow
observadas, e os contadores por tipo de componente (variáveis, variable sets, UI
policies, client scripts, flows, restrições de acesso). Mais dois gráficos: itens
por categoria e os variable sets mais reaproveitados entre itens.

Embaixo, mais dois grupos de contadores, espelhando as seções da barra: o
**entorno** (SLA/OLA, notificações, reports, portais) e o **estrutural** (tabelas,
volume, bloqueados na VA). Estes não abrem detalhe embaixo: levam direto para a
aba correspondente, que já é o detalhamento.

Tudo aqui é explorável e só informativo:

- **Clicar num contador** abre embaixo a lista do que compõe aquele número —
  quais variable sets existem e em que itens aparecem, quais policies e scripts
  cada item tem, quais flows são disparados por quais itens, quais critérios
  bloqueiam quais itens.
- **Clicar numa barra** dos gráficos mostra os itens daquela categoria ou os que
  usam aquele variable set.
- Os nomes de item que aparecem nessas listas são clicáveis: levam direto para o
  card do item já aberto, na aba Itens — virando de página se preciso.

**Aba Itens de catálogo** — um card por item, em duas colunas. Cada card mostra o
service catalog, a categoria, as **duas notas de complexidade** (do item e do
processo) e os contadores. O service catalog vem
em destaque azul com ícone de grade e a categoria em cinza com ícone de etiqueta,
para não se confundirem quando o item pertence a vários catálogos.

Clicando, o card expande na largura toda. **Tudo por dentro começa fechado** e só
abre no clique — inclusive ao reabrir um card que você já tinha explorado antes.
As seções são:

- **Complexidade** — o medidor, o gatilho que disparou e a tabela de pontos por
  sinal, separando o que é do item do que vem de variable set.
- **Mapeamento e identificação** — tabela destino, tipo de redirecionamento,
  sys_id, e a explicação do script de mapeamento do record producer.
- **Variáveis do formulário** — o formulário como a pessoa o vê, com a tabela a um
  clique (*Formulário | Tabela*). Ver "O formulário" abaixo.
- **Variable Sets** — cada conjunto expande mostrando suas próprias variáveis,
  policies e scripts. Indica quando o set é compartilhado com outros itens.
- **UI Policies** — condição traduzida para linguagem legível (nomes de variáveis
  no lugar dos sys_ids) e a tabela de ações (visível / obrigatório / read-only /
  limpar).
- **Client Scripts** — tipo, variável associada e o que o script faz.
- **Flows acionados** — gatilho, condição traduzida, contagem de execuções e, quando
  o mesmo gatilho atende mais de um item, quais são os outros.
- **Restrições de acesso** — os user criteria que bloqueiam o item.
- **Volume e conversacional** — posição por volume, as três janelas de medição, o
  veredito para a Virtual Agent e o que bloqueia. O detalhe completo fica na aba
  *Conversacional*.
- **Entorno do item** — os SLAs, notificações e reports que alcançam o item,
  **separados em dois grupos**: os que o nomeiam na condição e os que valem para a
  tabela de caso inteira. Cada linha leva para o registro na aba dele, e o caminho
  de volta também funciona. Veja *Particularidades do dado* — somar os dois grupos
  daria um número que não quer dizer nada.

**Aba Variable Sets** — os conjuntos vistos de fora do item: onde cada um é usado
e o que contém. Útil para ver reaproveitamento. Filtros de tipo (multi-linha /
linha única / os dois) e de ordenação.

Conjuntos **multi-linha** (`one_to_many`, o bloco que o usuário repete várias
vezes no formulário) levam uma marca laranja com ícone de linhas, tanto aqui
quanto dentro do card do item. Linha única é o caso comum e fica sem marca, para
o destaque só aparecer quando significa algo.

**Aba Flows** — os flows vistos de fora do item. O export lista o mesmo flow uma
vez por item que o dispara; aqui cada flow aparece **uma vez só**, dizendo quais
itens o acionam. No export de setembro/2026 são 267 flows distintos para 691
vínculos, e 19 deles atendem mais de um item.

Cada card mostra gatilho (tipo e tabela), status, quantos itens disparam, a
contagem de execuções e **como o gatilho encontra o item**: *nomeia o item*, se a
condição traz o `sys_id` dele, ou *gatilho na tabela*, se dispara para a tabela
inteira. Essa diferença muda a leitura de "disparado por 44 itens": no segundo
caso os 44 aparecem por gravarem na mesma tabela, não por serem alvo do flow.
São 18 dos 267 no export de setembro.

Expandindo: a condição do gatilho traduzida e uma tabela com **a medição de cada
item** — contagem, escopo e data da última execução.

Filtros de tabela de gatilho, execução (com / sem), vínculo do gatilho, e
ordenação por itens atendidos, execuções ou nome.

Sobre as execuções, veja *Particularidades do dado* — o mesmo flow pode chegar com
números diferentes conforme o item, e a tela mostra isso em vez de escolher um.

**Aba User Criteria** — cada critério e quais itens ele restringe.

---

As quatro abas seguintes são o **entorno**: o que existe em volta dos itens, na
tabela de caso em que eles gravam. Ficam depois de um separador na barra de abas,
porque respondem outra pergunta — não "como este item é feito", e sim "o que
acontece quando alguém o usa".

**Aba SLA / OLA** — os dois na mesma lista, com filtro de tipo (o padrão da aba
Variable Sets, reaproveitado). O card fechado mostra tipo, duração, alvo
(resolução/resposta), a tabela e quantos itens são nomeados. Expandindo: calendário,
fuso, regras de cancelamento e retomada, e as seis condições traduzidas em chips —
início, pausa, retomada, parada, cancelamento e reinício.

SLA é o acordo com quem abriu o chamado; OLA é interno entre times. Os dois usam a
mesma cor, distinguidos por contorno *versus* preenchimento, porque o rótulo já diz
qual é qual.

**Aba Notificações** — filtros de tabela, forma de geração (`engine` / `event` /
`triggered`), ativa e vínculo. O card mostra assunto, quando dispara (ao criar / ao
atualizar / por evento) e os destinatários. Expandindo: a condição traduzida, os
itens nomeados e, quando existe, a explicação da condição avançada em script.

**Aba Reports** — filtros de tabela, tipo de visualização e vínculo. Card com
título, dono, tipo e com quantas pessoas está compartilhado; expandindo, o filtro
traduzido, as colunas e a lista de compartilhamento.

**Aba Portais** — são dois registros, então esta aba não é lista paginada: é uma
página. Mostra cada portal (tema, páginas, autenticação) com os catálogos mapeados
e, em destaque, **a cobertura** — qual catálogo está em qual portal e qual não está
em nenhum. Um catálogo fora de portal não é alcançável pelo usuário, e isso é o tipo
de coisa que não aparece olhando item por item.

---

As três abas da seção **Estrutural** respondem o que o item representa — destino,
demanda e prontidão — e não como ele é feito. Duas delas vivem em cima de blocos
que o export passou a trazer dentro de cada item: `volume` e `conversational`.
Ambos são só leitura: nada aqui recalcula nada, só traduz e cruza.

**Aba Tabelas** — para onde os itens gravam e quais são. Uma linha por tabela
destino, com a contagem e a barra de proporção; clicando, a lista de itens
daquela tabela, cada um clicável, e as **tabelas de task do mesmo escopo**, com o
nome na instância e a cadeia de herança.

Embaixo, a área **Tabelas relacionadas** repete só as tabelas de task, agrupadas
por tabela de caso — é a lista para quem quer olhar o mapa de task sem passar
pelos itens. O que roda nessas tabelas (SLA, notificação, report) continua nas
abas do entorno: aqui é o mapa, não o comportamento.

**Aba Volume** — quantos chamados cada item gerou. Esta aba é **tabela e não
card**, porque o produto dela é comparar. Colunas: posição, item, a janela
escolhida, o acumulado, o share, a complexidade e o veredito de conversacional.

As duas últimas colunas estão ali de propósito: volume sozinho não decide o que
atacar. Muito volume com muita complexidade é o que dói; muito volume com pouca é
ganho rápido; muito volume e bloqueado na VA é a fila do desvio.

A janela padrão é **12 meses** — o acumulado histórico premia item antigo e os 90
dias oscilam demais para decidir prioridade. As três estão no seletor, e a
ordenação muda pouco entre elas (7 a 8 dos 10 maiores são os mesmos).

**Aba Conversacional** — o veredito de cada item para a Virtual Agent, com os
bloqueadores e avisos que o export traz. No topo, a distribuição por veredito
cruzada com **a fatia de volume de cada faixa** — que é onde a coisa fica
interessante. Filtros de veredito, de código de bloqueador/aviso, de formulário
vazio e de ordenação.

Cada card lista os bloqueadores e avisos em tabela, com o código traduzido, o
detalhe e **em qual variável** — o campo `onde` bate com o `name` da variável do
item ou do variable set. Códigos sem `onde` (`sem_conversational_label`,
`ui_policy_on_load`, `muitas_perguntas`, `client_script_sem_va`) são agregados do
item inteiro, não de uma variável.

Os dois também aparecem dentro do card do item, na seção *Volume e
conversacional*, e o volume virou opção de ordenação na aba Itens — "qual atacar"
é pergunta sobre item, e é lá que ela costuma nascer.

### Gerar o arquivo para criação

Na barra do TO BE, o botão **Gerar arquivo para criar** abre um modal com quatro
chaves (abaixo) e, ao **Confirmar**, escreve
`file-to-create/criar-<arquivo>-<data>.json`: o catálogo novo separado para ser
criado, no **mesmo formato de entrada** que o mapeamento usa. **Cancelar** (ou
Esc) só fecha o modal. Sem servidor o arquivo vem como download — a mesma regra do
resto da tela, ninguém fica sem. O modal é um `<dialog>` nativo em
`index.html` (`#dlgCriar`); as escolhas chegam a `paraCriar(op)` como
`{ manterVset, manterOfertas, manterDisponivel, manterNaoDisponivel }`.

**As quatro chaves do modal.** **Todas vêm ligadas, e o modal volta a ligá-las toda vez que abre.** Cada uma decide se uma família de registros é tratada
como *já existe* (mantém o sys_id e as referências) ou como o resto (limpa):

| Chave | Padrão | Ligada | Desligada |
|---|---|---|---|
| **Manter Variable Set** | ligada | `variable_sets` sai intacto, com todo sys_id; o link do item aponta para o sys_id do set (`variable_set.__text`); o id de um set ou de uma variável dele, numa condição ou numa ação, **fica como id**; no bloco das ofertas, a variável que apresenta a oferta e vive num set também | limpo como o resto: sem sys_id, `{nome}` no lugar do id citado |
| **Manter Service Offerings** | ligada | `reference_choices`, `oferta_fixa`, `service_offering`, `sla` e `support_group` mantêm todo sys_id | limpas como o resto: sai o sys_id e o `__text` de cada referência do bloco (inclusive SLA e grupo da oferta), e o id da oferta numa condição vira `{nome da oferta}` |
| **Manter Catalog Available For** | ligada | `catalog_available_for` sai como veio: sys_id do vínculo e todas as referências (`user_criteria`, `sc_cat_item`) | sai limpo: sem sys_id e sem o `__text` das referências; o `_display_value` fica |
| **Manter Catalog Not Available For** | ligada | idem, para `catalog_not_available_for` | idem |

O que as chaves usaram vai em `metadata.opcoes`, e `metadata.regras` descreve a
combinação escolhida. O **sys_id do próprio link** item↔set segue em branco nas
duas posições: o item é novo, o vínculo também. Já nas listas de *available* /
*not available*, ligada a chave o vínculo vem **inteiro**, como veio — inclusive o
`sc_cat_item`, que no TO BE aponta para o item de origem. A seção **TO CREATE** e a
planilha dela usam sempre os padrões (tudo ligado).

**O `origem_sys_id` não é chave: vem sempre com o sys_id de verdade.** É a ponte do
item novo para o de hoje. No item, é o sys_id do item de origem — forçado pelo item
do TO BE que o originou (nos 3 arquivos vistos já era igual: 171, 205 e 306 itens) —
e, em cada variável, o da variável de hoje. Não é limpo nem vira `{nome}`, em
nenhuma combinação das chaves.

Não é o arquivo do TO BE renomeado. O TO BE descreve *o que fazer com cada item
de hoje*; este descreve *os itens a criar*. Duas regras o definem:

**Fica de fora o que está em análise humana.** Quem vai para revisão ainda não é
item. E os `novos_itens` com `acao_item: "manter"` são barrados de novo, por
garantia: copiar um "manter" criaria um duplicado do item que já está no ar. No
arquivo do Natura as duas regras pegam exatamente a mesma gente — os 74 itens em
`analise_humana` são os 74 `manter` —, mas a segunda guarda fica.

**O que vai ser criado não carrega id de ninguém — mas lembra do que apontava.**
O registro ainda não existe, então o **próprio** `sys_id` sai em branco: do item,
das variáveis, das UI policies e das ações delas, dos client scripts e dos links
de variable set. O mesmo para o `__text` de toda referência. (E nos arquivos
vistos o id nem era real: nenhum dos 122 `sys_id` do TO BE da Afya existia no
mapeamento dela.)

Onde havia o id de **outra** coisa que também vai ser recriada, o id é trocado
**pelo nome entre chaves**, e quem for criar resolve o nome para o id novo:

| Onde | Antes | Depois |
|---|---|---|
| `catalog_conditions` da UI policy | `IO:ade38c9f…=1` | `IO:{v_tipo}=1` |
| `catalog_variable` da ação de UI policy | `IO:ade38c9f…` | `IO:{v_descricao}` |
| `cat_variable` do client script | `IO:3bae284f…` | `IO:{vs_employee}` |
| `reference_qual`, `pendencia_humana`, `conversoes[].como` | o id citado | `{nome}` |

O prefixo `IO:` fica: ele diz que o que vem depois é uma variável. A troca vale
para **qualquer texto do item** que cite um id conhecido (`trocaIds()`), e o nome
sai de `nomesDoMapeamento()` — itens, variáveis, variable sets e as variáveis
deles, UI policies, client scripts e flows — com o item novo mandando no que é
dele: o item de origem passa a ser o **item novo** que o cita, e a variável
carrega o nome de **agora** (o TO BE pode tê-la renomeado). O `origem_sys_id` fica de
fora da troca: vem sempre com o id de verdade (ver abaixo).

**O que já existe fica como está.** As service offerings — o bloco
`reference_choices`, `oferta_fixa`, `service_offering`, `sla` e
`support_group` — são as mesmas, não são recriadas, e mantêm **todo** `sys_id`.
Os flows de `flows_relacionados` também: o registro existe e é copiado **sem
mexer em nada** — nem o `sys_id`, nem o `trigger_condition`, que continua citando
o id do item de hoje (o campo `ajuste` do flow já diz o que corrigir). Um id que o mapeamento não
reconhece como coisa a recriar (grupo, usuário, tabela, a própria oferta citada
numa condição) fica onde está: trocar por nome seria inventar. (Isso descreve os
padrões; as chaves do modal, acima, mudam o que conta como "já existe" para os
variable sets e para as ofertas.)

**A configuração do formulário vai como veio.** O `order` de cada variável, os tipos
que dão forma (contêiner 19/24/20, pausa 12), o `layout` dos contêineres e dos
variable sets e o `order` e o `layout` de cada link de variable set não passam por
nenhuma limpeza — nem o código dos scripts (`script.source`). Conferido no Assaí de
27/outubro: 1.561 variáveis, 133 inícios de contêiner, 92 divisões, 136 finais, 1 pausa,
790 links de set e 45 sets, tudo idêntico ao TO BE; nenhum `source` foi alterado.

O `_display_value` das referências **fica**. É o que ainda liga o registro a
alguma coisa — "Sistemas e Aplicações" acha a categoria, o id não acharia nada —
e é assim que o próprio gerador do TO BE já entrega a `category`. Cada item ganha
também um `origem_name` com o nome do item de hoje de onde saiu.

O arquivo leva junto os **variable sets citados**, trazidos do mapeamento para
não depender dele. O id do TO BE nem sempre bate com o do AS IS, então a busca
cai para o título — no par da Afya é o título que resolve, porque nenhum id bate.

**O nome do set no link é reescrito com o do set que existe**, e isso é
deliberado. O TO BE propõe nomes novos ("Informações pessoais" para o que está no
mapeamento como "My personal information"), e como o `__text` vai a zero, o nome
passa a ser a única forma de achar o set — tem de ser o nome real, não a
proposta, que continua no arquivo do TO BE. A resolução acontece **durante a
geração, enquanto o `sys_id` ainda existe**; depois não haveria por onde. Sem
isso, 50 dos 363 links do Natura não reencontravam o set.
O `metadata` guarda as duas fontes, as regras aplicadas e a **lista do que ficou
de fora com o motivo de cada um**, que é a parte que alguém vai querer ler antes
de rodar a criação.

Duas consequências, que são do pedido e não defeitos:

- **O arquivo gerado não serve para carregar nesta tela.** Ele abre e os itens
  aparecem, mas como todos têm o mesmo `sys_id` vazio, abrir um card abre
  todos — a tela indexa por id. Ele é para o script que cria os itens, não para
  o visualizador.
- **As ofertas ainda apontam para os itens de hoje.** Dentro de
  `reference_choices[].options[]`, `u_catalog_item` e `u_catalog_items` guardam o
  `sys_id` do item **antigo** — é a estrutura da oferta, e ela não é mexida. Quem
  criar os itens novos precisa religá-las.

A oferta cravada é sempre uma das opções do próprio item — conferido: 341 de
341 no arquivo do Assaí. Se um dia não for, é sinal de que `oferta_fixa` e
`reference_choices` foram gerados de fontes diferentes.

#### reference_choices sobrevive ao TO CREATE

Todo id dentro de `reference_choices` — e o `oferta_fixa` — aponta para um
registro que **já existe**: a oferta, o grupo de suporte, o SLA. Zerá-los deixava
`oferta_fixa` apontando para o nada, que foi o que aconteceu nos **341 itens**
antes de a exceção existir. A função `comIds()` copia o bloco sem mexer nos ids.

Dentro do bloco só uma parte é **do formulário novo**: a lista `variables[]`, com
as variáveis que apresentam a oferta. Nela o `sys_id` vira `{nome}`, o `__text`
do variable set sai e o `reference_qual` segue a regra das condições
(`ofertasDoItem()`).

#### A sétima cor

A escala categórica do `:root` foi validada para **seis** componentes
(variável, variable set, UI policy, client script, flow, restrição). A oferta é
a sétima e ficou **fora** dela de propósito, separada por luminosidade
(`--c-offer`), pela mesma razão que a justifica existir: ela descreve o
atendimento, não o formulário. Se a escala crescer de novo, revalide o conjunto
inteiro em vez de repetir este remendo.

### O formulário e o código dos scripts

**Código dos scripts.** O export de 27/outubro traz o código em `script.source`,
ao lado do `script_understanding`. Ele aparece numa caixa própria (`codeBox()`)
com o botão **Copiar**, em: client scripts (do item e do variable set), UI
policies (*script se verdadeiro* / *se falso*) e no script do record producer.
O botão lê o texto do próprio `<pre>`, e não de um atributo — um script chega a
10 mil caracteres e não vale duplicá-lo no HTML. Sem `navigator.clipboard` (abrir
o `index.html` do disco não é contexto seguro, e a API também pode recusar), cai
para um `textarea` escondido + `execCommand`. Arquivo sem `source` não mostra a
caixa.

**O formulário.** As variáveis de um item não são uma lista, são um formulário, e o
`order` controla tudo. A seção *Variáveis do formulário* o desenha
(`fmParse()` → árvore, `fmDispor()` → HTML), com a tabela antiga a um clique
(`S.varView`, vale para todos os cards):

| Tipo | Código | O que vira |
|---|---|---|
| Início do Contêiner | 19 | caixa tracejada |
| Divisão do contêiner | 24 | começa a coluna da direita |
| Final do contêiner | 20 | fecha a caixa |
| Pausa | 12 | linha com o rótulo *quebra* |
| Rótulo / Rich Text | 11 / 32 | texto em itálico, sem campo |

Num contêiner, o que vem **antes da divisão fica à esquerda** e o que vem depois,
à direita. Sem divisão, vale o `layout` do próprio contêiner. Contêineres
aninham. Um contêiner que ficou aberto engole o resto, e uma divisão ou um final
sem início são ignorados — foi o que o arquivo do Assaí trouxe em 1 item.

O **variable set** entra no formulário **na posição do `order` do link**, com a
cabeça colorida (a cor de variable set) e o layout dele:

- `normal` — um embaixo do outro;
- `2across` — alterna esquerda e direita pela ordem (grade de 2 colunas);
- `2down` — a primeira metade à esquerda, a segunda à direita.

**No TO BE** vale o mesmo desenho, em *Variáveis do formulário* de cada item novo, com a
tabela (a do TO BE, com o rótulo conversacional) a um clique. O que muda: cada campo
traz uma linha **VA** com o rótulo conversacional que a Virtual Agent pergunta, e as
marcas *nova*, *fora da VA*, *valor fixo* e *regex*. O **layout do variable set vem do
link** do item novo (`catalog_variable_sets[].layout`) e manda sobre o do set — o TO BE
pode trocá-lo item a item —, e o set se acha pelo id ou, quando o id não bate, pelo
título (só no TO BE: no mapeamento um título repetido ligaria o set errado). O código
dos client scripts e das UI policies aparece na mesma caixa com **Copiar**.

Dentro do cartão do variable set (aba *Variable Sets* e a lista do item) o mesmo
desenho vale para as variáveis dele. Os campos são **esboços**, não o widget real:
caixa, lista, data, anexo, as opções de uma múltipla escolha, o asterisco de
obrigatório e os marcadores de oculto / read-only / inativo — o suficiente para
ver a estrutura, que é o que se pediu. Itens e variable sets do Natura e da Afya,
que não trazem contêiner, aparecem empilhados.

### Planilha do comparativo (TO BE)

Segundo botão na barra do TO BE, ao lado de *Gerar arquivo para criar*:
**Exportar comparativo (.xlsx)**, via `fonteComparar()`. Não é a planilha de quem
vai criar — é a de quem explica o de-para. Por isso entram **todos** os itens
de hoje, inclusive os que ficam como estão e os em análise humana.

O que a pergunta pedia, nesta ordem de importância:

- **Aba *De-Para Itens*** — uma linha por item que vai ser: item que era,
  situação no TO BE, motivo, item que vai ser, o que acontece, subcategoria e
  categoria dos dois lados, e variáveis / service offerings / complexidade
  antes e depois.
- **Aba *De-Para Service Offering*** — uma linha por par: a oferta que era e a
  que virou (com SLA e grupo dos dois lados), o item de cada uma, a *Situação*
  e *O que mudou*. Situação: **Mantida**, **Alterada** (nome, SLA, grupo ou
  custom), **Nova** (está no TO BE e não em hoje), **Fora do TO BE** (está em
  hoje e o TO BE não cobre) e **Em análise humana**.
- **Aba *Itens*** — o layout da visão geral, com a banda *De → Para* na frente
  (*Item que era*, *O que acontece*, *Item que vai ser*), *Subcategoria* antes
  de *Categoria*, a banda *Service Offering* com **que era / que vai ser /
  Situação / SLA / Grupo** (com *Service* antes de tudo) — uma linha por oferta, como no resto — e a banda
  **Custom** depois de *Flows*. O resto das abas (Variable Sets, UI Policies,
  Ações, Client Scripts, Flows) é o mesmo do TO CREATE, sobre o formulário novo.

**Service** é o `parent` da offering (o serviço de negócio acima dela). Está nas duas
abas — *Service que era* / *Service que vai ser* no De-Para, uma coluna *Service* na
aba Itens — e trocar de service conta como **Alterada**, com "service" em *O que mudou*.

**O par é por `sys_id`, e por nome quando o levantamento veio sem id** — sempre
dentro do mesmo item de origem (`cmpPares()`). No TO BE da Afya as ofertas
repetem o id e todos os campos da oferta de hoje: 483 mantidas, 28 novas e 125
fora do TO BE.

**Subcategoria.** O item novo traz a categoria só pelo nome (`ABAX`); a cadeia
acima dela está em `categorias_novas[]` na raiz do arquivo, casada por
`origem_item.sys_id` + nome. O mapeamento da Afya traz `category.parent` aninhado.
A coluna *Subcategoria* mostra essa cadeia de cima para baixo
(`Sistemas e Aplicações > Pedido - Quero solicitar algo`) e *Categoria* a
própria categoria do item. Em arquivo sem hierarquia (Natura, Assaí) a
subcategoria sai vazia.

**Obrigatório / Visível / Apenas Leitura** vêm do atributo da própria variável
(`mandatory`, `hidden` invertido, `read_only`) e, quando uma UI policy age sobre
o campo, o que ela manda entra na mesma célula: `Não (regra: Sim)`. As três
colunas de condição (*Campo*, *Query*, *Valores*) saíram **só desta planilha** —
a da visão geral e a do TO CREATE continuam como estavam.

**Custom.** O bloco `reference_choices[].options[].custom` (Afya, 21/outubro) vira
uma coluna por chave, na ordem em que aparecem, sempre na linha da oferta; lista
vira texto separado por vírgula. As chaves vêm do arquivo, não de uma lista fixa
no código — uma chave nova num levantamento futuro ganha coluna sozinha.

Também mudou: a aba **TO BE** deixou de mostrar o número ao lado do nome — era a
contagem de subabas (2), que não dizia nada. As outras abas com subabas
mantêm o número.

### Seção TO CREATE

A quinta seção da barra, ao lado do TO BE e em cor própria. **Não lê arquivo
nenhum**: é o mesmo objeto que o botão *Gerar arquivo para criar* grava, montado
sob demanda e guardado no TO BE carregado — trocar o arquivo do TO BE joga o
cache fora junto. Sem TO BE, a aba diz isso e manda carregá-lo.

Tem a visão geral do que vai ser criado — quantos itens nascem do
desmembramento, quantos são o item de hoje reescrito, variáveis a montar,
rótulos conversacionais, frases de exemplo, flows a conferir — as regras que
montaram o arquivo, e a lista do que ficou de fora com o motivo. E um botão que
baixa a planilha.

**A planilha é a mesma da visão geral**, pelo mesmo `xlAbas()`, com uma aba a
mais no fim: **Análise Humana**, uma linha por item que foi para revisão, com o
motivo que o TO BE deu e o tamanho que o item tem hoje (variáveis, policies,
scripts, as duas complexidades e o volume de 12 meses). É a aba que alguém lê
antes de rodar a criação.

Para a mesma função servir aos dois catálogos, `xlAbas(F)` passou a receber uma
**fonte** em vez de ler o estado direto:

| Campo | Mapeamento | TO CREATE |
|---|---|---|
| `itens` / `vsets` | `S.items` / `S.vsets` | os do arquivo gerado |
| `vset(link)` | pelo `sys_id` | pelo nome — os ids foram a zero |
| `flows(item)` | `triggered_flow_designers` + `triggered_workflows` | `flows_relacionados` |
| `usos(set)` | em quantos itens de hoje aparece | em quantos itens a criar |
| `abas` | nenhuma | *Análise Humana* |

No caminho, `xlFormItem()` deixou de ler o cache `_` do item: os itens do TO
CREATE vêm de outro arquivo e nunca passaram por `prepItem()`. O que ele
precisava — service catalog e categoria — sai direto do registro, e dá no mesmo.

### Aba Service Offering (Informações do Catálogo)

Cada item traz um bloco **`reference_choices`**: a variável de referência que o
formulário apresenta, o qualifier que a filtra e **a lista de ofertas que ela
devolve** — cada uma com o registro inteiro: grupo de suporte, SLA, regra de
aprovação, critério de acesso, status operacional, canais.

A aba fica em *Informações do Catálogo*, entre Variable Sets e Flows, e não no
entorno. A razão é a mesma que separa as duas seções: a oferta é **escolha do
formulário**, não vizinhança da tabela. O que o usuário responde em "O que você
deseja?" decide o grupo que atende, o SLA que corre e se vai haver aprovação —
é catálogo, não entorno.

Ela aparece em quatro lugares:

- **Aba própria**, um card por oferta, com filtros por status operacional, por
  ter SLA e por exigir aprovação.
- **Seção no card do item**, logo antes de *Flows acionados*: um bloco por lista
  de referência, com a variável que a apresenta, o qualifier, e a tabela das
  ofertas devolvidas.
- **Visão geral**: um tile na linha dos componentes, o gráfico *Service
  offerings por item* (com o volume de chamados de cada item ao lado) e, no
  hero, quanto da demanda passa por um item que apresenta oferta.
- **Entorno**: SLA/OLA, notificações e reports ganharam um filtro e um bloco de
  *usa service offering*.

#### Dois vínculos com o entorno, e eles são diferentes

- **A condição do registro nomeia a oferta.** É o mesmo tipo de vínculo que
  `citeList()` faz com o item: um `sys_id` dentro de `filter`,
  `condition` ou das condições do SLA. No export do Assaí são 43 dos 781
  SLA/OLA, 2 das 106 notificações e 182 dos 4.346 reports.
- **A oferta aponta o SLA**, e aí quem aponta é ela. Esse é resolvido **por
  nome**, não por id: o `sys_id` que a oferta guarda em `sla` não é o do
  registro que veio na lista de SLA do export — dos 25 ids citados, **nenhum**
  está lá, enquanto 22 dos 23 nomes estão. O nome não é chave perfeita (três
  nomes aparecem em mais de um registro, e um difere só por acento), então todos
  os registros com aquele nome recebem a marca, em vez de a tela escolher um.

#### O formato antigo não é mais lido

Um export anterior trazia `reference_choices` **dentro da variável**, só com o
texto de cada opção. Esse formato foi descontinuado aqui: o novo traz o registro,
o antigo trazia o rótulo, e ler os dois faria a aba significar coisas diferentes
conforme o arquivo. Um export no formato antigo cai no aviso de "sem dado nesta
aba" — é o caso do export da Afya de outubro.

#### Na planilha

A aba *Itens* ganhou uma banda própria, **Service Offering**, com três colunas
entre a estrutura do item e as variáveis: *Service Offering*, *SLA* e *Grupo de
Atribuição*.

**Uma linha por oferta.** O SLA e o grupo mudam de oferta para oferta, então não
cabem numa célula só do item. As ofertas vêm primeiro, uma por linha, e as
variáveis depois — **duas listas sob o mesmo item, não um cruzamento**. Nenhuma
linha tem oferta e variável ao mesmo tempo, o que é testável e está no teste.
A identidade do item e a coluna *Flows acionados* ficam na primeira linha do
bloco, que agora costuma ser de oferta.

No export do Assaí a aba *Itens* passou de 3.122 para 3.730 linhas: as 608
ofertas entraram como linhas próprias. Num arquivo sem `reference_choices` nada
muda — as colunas ficam vazias e a contagem de linhas é a mesma de antes.

A coluna **Opções da Referência** continua, e segue valendo pouco: só se
preenche quando a variável que apresenta a lista é **própria do item**, e no
Assaí 134 dos 137 blocos vêm de variável de variable set. A banda nova é que
resolve o problema. A coluna *Service offerings* que existia no fim da aba saiu:
as linhas de oferta dizem o mesmo com mais detalhe.

As três colunas valem para os **dois botões** — a planilha do mapeamento e a do
TO CREATE —, porque as duas passam pelo mesmo `xlFormItem()`.

#### No arquivo para criação

Cada item ganhou **`service_offering`, `sla` e `support_group` no topo**,
derivados de `oferta_fixa`. O dado já estava dentro de `reference_choices`,
mas quem vai criar o registro não deveria ter de cavar o bloco para descobrir
quem atende e em que prazo. São 341 dos 356 itens do Assaí; os 15 sem oferta
cravada saem sem os três campos. Os ids ficam, pela mesma razão do bloco:
apontam para registros que já existem.

### Seção TO BE

Só aparece depois que o mapeamento está carregado, e em cor própria na barra —
ela lê outro arquivo, e confundir os dois seria o erro caro aqui. Enquanto o
segundo arquivo não vem, as duas abas mostram a mesma tela de escolha.

**Visão geral do TO BE** — no topo, a barra que diz qual arquivo está aberto,
sobre qual mapeamento, e o botão de trocar. Ela fica **só aqui**: no de-para
ficaria espremida entre a barra de filtros e o primeiro card, e repetir a mesma
informação em duas abas vizinhas não paga o espaço.

Depois, quantos itens mapeados viram quantos itens novos, e o que isso representa
na base de hoje: volume somado dos itens do lote, quantos deles estão entre os 20
de maior volume, quantos são de complexidade Alta. Três grupos de contadores:

- **O que aconteceu com cada item mapeado** — conversacional, dividido, análise
  humana. É o `status` do item de origem.
- **O que acontece com o registro no ServiceNow** — alterar, criar, manter. É o
  `acao_item` de cada item novo, e não é a mesma pergunta: um item dividido gera
  vários "criar".
- **Tamanho do trabalho** — variáveis a montar, variable sets reusados, rótulos
  conversacionais, variáveis descartadas, flows a ajustar.

Os contadores dos dois primeiros grupos são clicáveis e levam ao de-para já
filtrado. Embaixo, os itens do TO BE por tabela de destino, os itens do lote por
categoria de hoje, e o que ficou de fora do arquivo (spec inválida no validador).

**Informações do Catálogo** — o de-para propriamente dito: um card por item
mapeado, com a **mesma barra de filtros das outras abas** (desfecho, ação no
registro, complexidade de hoje, ordenação), busca, paginação e "expandir tudo".
Os contadores da visão geral continuam levando para cá já filtrados, e o que eles
escolhem aparece no seletor — é o mesmo estado.

O card fechado já diz o essencial: desfecho, categoria, volume e a complexidade
**hoje → no TO BE**, colorida nas três faixas. Quando o item vira vários, o lado
direito mostra a contagem por faixa (`2× Baixa`), porque um item dividido não
tem uma complexidade só.

Aberto, a primeira coisa é a faixa **Hoje → Vira**, lado a lado: à esquerda o
item de hoje (clicável, leva ao card completo na aba Itens) com a complexidade,
a tabela, a contagem de variáveis e o volume; à direita cada item novo com a
ação, a **sua própria complexidade**, a tabela e quantas perguntas terá. Depois vem o *porquê* daquela decisão, vindo do arquivo, e uma
seção por item novo com identificação, a nota de complexidade com a mesma tabela
de sinais da aba Itens, descrição, frases de exemplo para a Virtual Agent,
variáveis (com a coluna do rótulo conversacional, que é o que a VA vai
perguntar), variable sets, UI policies, client scripts, os client scripts
convertidos e os flows relacionados — com o ajuste de gatilho quando o flow
aponta para o item antigo. Por último, as variáveis de hoje que não entram, com o
motivo.

Itens com ação **manter** não repetem o formulário: o item continua sendo o de
hoje, e o detalhe já está na aba Itens.

## Busca e filtros

A busca vale para a aba em que você está. Na aba Itens ela varre nome, variáveis,
variable sets, policies, scripts e flows — e o card avisa em qual desses o termo
apareceu. Nas outras abas varre o `_.blob` daquele tipo de registro: nome, tabela,
assunto, calendário, dono, e os nomes dos itens citados. Atalho: `/` foca a busca,
`Esc` limpa.

Cada aba tem sua própria barra de filtros:

| Aba | Filtros |
|---|---|
| Itens | service catalog, categoria, complexidade, restrição de acesso, ordenação |
| Variable Sets | tipo (multi-linha / linha única), ordenação |
| Flows | tabela de gatilho, execução (com / sem), vínculo do gatilho, ordenação |
| SLA / OLA | tipo (SLA / OLA), tabela, ativo, vínculo, ordenação |
| Notificações | tabela, forma de geração, ativa, vínculo, ordenação |
| Reports | tabela, tipo de visualização, vínculo, ordenação |
| Volume | janela de medição, ordenação, com / sem medição |
| Conversacional | veredito, bloqueador ou aviso, formulário vazio, ordenação |
| TO BE — de-para | desfecho, ação no registro, complexidade de hoje, ordenação |

O **vínculo do gatilho**, em Flows, separa o flow cuja condição nomeia um item
(`x_nasm_hr_item=<sys_id>`) daquele que dispara para a tabela inteira. O segundo
aparece ligado a dezenas de itens só porque todos gravam naquela tabela — e o
card diz isso, com o selo *gatilho na tabela*. São 18 dos 267 flows no export de
setembro.

O filtro de **vínculo**, nas três abas do entorno, é o que separa "nomeia um item
na condição" de "vale para a tabela inteira" — e, em Notificações e Reports, tem
também "só os que excluem item". Paginação de 12 a 96 por página (ou tudo).

A **categoria depende do service catalog** selecionado: escolhendo um catálogo, a
lista passa a mostrar só as categorias que existem nele (o número entre
parênteses indica quantas são). Se a categoria em uso não existir no catálogo
recém-escolhido, ela é descartada automaticamente — senão o seletor mostraria
"Todas" enquanto ainda filtrasse por algo invisível, devolvendo zero resultados
sem explicação.

Para apresentar: na aba Itens, **Expandir tudo** abre todos os cards da página, e
`Ctrl+P` gera um PDF com o layout já ajustado para impressão em qualquer aba — o
cabeçalho, os filtros e a paginação somem, e nada é cortado no meio. Vale escolher
"Todos" na paginação antes de imprimir.

---

## Complexidade: duas notas

Cada item recebe **duas** notas Baixa / Média / Alta, uma ao lado da outra no
canto do card:

- **Complexidade do item** — o que torna o formulário difícil de refazer.
  Detalhada na seção *Complexidade* quando você expande, com a pontuação de cada
  sinal, para a nota ser defensável quando alguém perguntar "por que Alta?".
- **Complexidade do processo** — quantos flows o item aciona **por nome**.
  Aparece no topo do bloco *Flows acionados*, com a contagem.

Elas eram uma só até setembro/2026. Separar foi decisão de quem usa a tela, e a
razão é que somar escondia qual dos dois era o problema: um formulário simples
pode disparar um processo longo, e um formulário monstruoso pode ter um flow só.

**O flow de gatilho na tabela não conta para a nota de processo.** Ele alcança o
item, mas não é dele. Contá-lo produzia o absurdo que o export de setembro
escancara: 44 itens com 9 flows cada, **nenhum deles próprio**, todos levando a
pontuação máxima por uma ordem de execução que não controlam. Eles continuam
visíveis no bloco de flows, contados à parte e rotulados.

**O peso do que vem de variable set é reduzido conforme ele é compartilhado.** Um
conjunto usado em quase todos os itens é infraestrutura da plataforma, não
complexidade daquele item específico; um conjunto exclusivo do item conta por
inteiro. Macros são a exceção: contam por inteiro venham de onde vierem.

O fator está em `shareFactor()`: exclusivo do item = 1,0 · até 25% dos itens = 0,5
· até 60% = 0,25 · acima de 60% = 0,1.

Sinais e pesos da nota do item (com teto, para um fator só não dominar):

| Sinal | Pontos | Teto | Antes de set/2026 |
|---|---|---|---|
| Macro / widget embutido no formulário | 10 cada | 20 | — |
| Script que chama o servidor (GlideAjax / Script Include) | 8 cada | 24 | — |
| Reference qualifier dinâmico (`javascript:`) | 4 cada | 12 | — |
| Variáveis acima das 15 primeiras | 0,35 cada | 10 | 0,5 acima de 10, teto 15 |
| UI policies / ações de policy | 0,8 / 0,15 cada | 12 | 1,5 / 0,3, teto 20 |
| Client scripts comuns | 1,5 cada | 12 | — |
| ~~Flows além do primeiro~~ | virou nota de processo | | 2 cada, teto 10 |

Faixas: **Baixa** até 24 · **Média** 25–49 · **Alta** 50+.

A nota de **processo** não tem pontuação: é a contagem de flows próprios.
**Baixa** 0–1 · **Média** 2–3 · **Alta** 4+.

Três condições cravam **Alta** no item independentemente da soma: qualquer macro
no formulário; 3 ou mais scripts do próprio item chamando o servidor; ou
formulário com 40+ variáveis **e** 60+ ações de policy. Quando isso acontece, a
seção mostra qual regra disparou.

### Por que a calibragem mudou

A nota anterior classificava **45% do catálogo como Alta**, o que quase não
prioriza. A medição mostrou onde estava a inflação:

| | Antes | Depois |
|---|---|---|
| Alta | 112 (45%) | **73 (29%)** |
| Média | 46 (19%) | **52 (21%)** |
| Baixa | 90 (36%) | **123 (50%)** |

- **Regras de tela eram 33% de todos os pontos do catálogo**, e **70 dos 248
  itens batiam no teto**. Um sinal saturado em 28% da base parou de distinguir
  qualquer coisa — só empurrava todo mundo para cima.
- **O gatilho de "formulário grande" pegava 55 itens**, 22% do catálogo. Os
  limites antigos (20 variáveis, 25 ações) ficavam no percentil 75 — ou seja, era
  régua comum vestida de exceção. Nos limites novos (40 e 60) ele pega 6.
- **A franquia de variáveis subiu de 10 para 15**, que é a mediana do catálogo:
  um formulário de tamanho mediano passou a não pontuar nada por tamanho.
- **Macro, AJAX e reference qualifier dinâmico não mudaram.** São os sinais que
  de fato impedem a conversa, e o próprio bloco `conversational` do export
  confirma: widget de portal é o segundo maior bloqueador da Virtual Agent.

O que a recalibragem **não** resolveu, e é o próximo botão se ainda parecer alto:
dos 73 itens Alta, **39 são cravados pelo gatilho de macro** — qualquer
macro/widget no formulário qualifica. Baixar isso é decisão de quem apresenta,
não de quem programa; o efeito está medido em *O que ficou em aberto*.

Tudo isso vive na constante **`CX`**, no início do `app.js` — pesos, tetos,
faixas, gatilhos, as faixas de processo e a expressão que detecta AJAX ficam num
lugar só, para recalibrar sem caçar código.

Para recalibrar com dado em vez de palpite, o caminho que funcionou foi replicar
`complexity()` num script Node avulso, **conferir que ele reproduz a distribuição
vigente** (112/46/90 na época) e só então varrer combinações de peso. Sem a
conferência, a simulação não vale nada.

**Limitação que ficou:** a detecção de chamada ao servidor ainda é feita sobre o
`script_understanding` (a descrição em português), procurando "GlideAjax",
"AJAX" e "Script Include" (`CX.ajaxRe`). Desde o export do Assaí de 27/outubro o
código cru vem em `script.source` e já aparece na tela, mas **a regex continua
no texto**: trocá-la pela busca no código mudaria a pontuação de complexidade de
todos os itens, e isso é decisão, não ajuste.

---

## Particularidades do dado do ServiceNow

Coisas do export que já mordem e estão tratadas — cuidado ao refatorar:

**Campos de referência** vêm como `{_display_value, __text}`, onde `__text` é o
`sys_id`. Use os helpers `disp()` (rótulo), `rid()` (sys_id) e `isRef()`. Um campo
vazio pode vir como `""` em vez de objeto, daí o helper `has()`.

**Condições vêm como encoded query**, ex.
`IO:797e…bde=natura^ORIO:797e…bde=tbs^EQ`. `parseCond()` quebra em termos e
`condHtml()` monta os chips legíveis, resolvendo `sys_id` para nome via
`resolveId()` — que procura em itens, variáveis, variable sets e user criteria.
É o que faz o gatilho de um flow mostrar "Estorno de Lançamento Contábil" em vez
de um hash, e listar os outros itens que o mesmo gatilho atende.

**`sc_catalogs` chega em duas formas.** Num catálogo só, vem como referência
`{_display_value, __text}`; em mais de um, vem como **string** com os nomes
separados por vírgula — `"Hire to Retire (HTR), Virtual Agent Search"` — e esse é o
caso de 193 dos 248 itens. `disp()` cobre os dois, e `prepItem()` quebra por vírgula
em `_.catalogs`, fazendo o item aparecer sob cada catálogo. Comparar a string
inteira faria o item sumir dos dois filtros; ler `_display_value` direto perderia
os 193.

**Vínculos m2m duplicados.** O mesmo user criteria pode vir ligado ao item em mais
de um registro. É contado **uma vez só** e a repetição é sinalizada na linha
(`vinculado 2× — registro duplicado`). No export de setembro/2026 são 376 vínculos
para 275 reais, com repetição em 79 dos 248 itens.

**Nem todo `active` é `true`.** Client scripts e UI policies inativos existem no
export e aparecem marcados como tal. Não os filtre silenciosamente.

**O vínculo com o item vem em dois níveis — e só um é explícito.** Notificações,
SLAs e reports não pertencem ao item: pertencem à **tabela de caso** em que ele
grava. O campo `collection` (ou `table`) vale para todos os itens daquela tabela;
`cited_items` são os itens nomeados dentro da condição. A maioria não cita ninguém
— 372 dos 858 SLAs, 266 das 467 notificações, 407 dos 650 reports. Mostrar só
`cited_items` faria um item do `x_nasm_hr_case` parecer sem SLA nenhum quando há
223 rodando sobre ele. `buildRelated()` guarda os dois níveis separados em `S.env`
e a tela diz qual é qual. **Não some os dois num número só** — a soma não responde
pergunta nenhuma.

**Citar não é incluir.** Boa parte das notificações nomeia o item justamente para
tirá-lo do disparo (`item!=<sys_id>`): são **95 das 335 citações**, espalhadas por
23 notificações; nos reports são 16 de 533; nos SLAs, nenhuma. `citeList()` lê o
modo na própria condição e marca cada citação como inclusão ou exclusão. Escrever
"esta notificação atende o item X" sem olhar isso diria o contrário do que acontece.

**Duração de SLA é um datetime a partir de 1970-01-01**, não uma data:
`"1970-01-02 16:00:00"` são 1 dia e 16 horas. É o que `durHuman()` traduz. Pelo
mesmo motivo a ordenação por duração compara a string crua — funciona e é exata.

**As condições já vêm com um `_label` parcialmente resolvido.** SLAs trazem
`start_condition_label`, `stop_condition_label`, `pause_condition_label` e
`cancel_condition_label`; notificações, `condition_label`; reports, `filter_label`.
Neles o exportador já trocou parte dos `sys_id` por nome. `condBlock()` recebe os
dois e prefere o `_label`, deixando o `resolveId()` cuidar do que sobrou.

**Volume zero não é volume não medido.** Quando o export não achou por qual campo
contar, `volume.source_field` vem vazio e os contadores vêm zerados. São 29 itens
assim. `_.vol.medido` separa os dois casos: os não medidos aparecem com traço em
vez de zero, vão para o fim de qualquer ordenação e têm filtro próprio, e o
contador "Sem medição" diz quantos são. Tratá-los como zero diria que não têm
demanda, o que o export não afirma — **não simplifique isso para um zero.**

**"Apto" no conversacional não quer dizer "pronto".** O veredito olha a
configuração do formulário: sem formulário, não há o que bloquear. Neste export
**os 30 itens aptos têm formulário vazio — todos os 30**, zero perguntas e zero
variáveis ativas, somando 2 chamados na base inteira. Nenhum item com formulário
de verdade passou como apto.

A tela **não explica isso**: por decisão do usuário, as abas Volume e
Conversacional mostram só a análise, sem caixas de texto explicando o dado. O
número está no contador de cada veredito e o `formulário vazio` aparece marcado
no card e na tabela — quem precisar do porquê lê aqui.

**Bloco ausente é diferente de bloco vazio.** `_.vol.presente` e `_.conv.avaliado`
dizem se o export trouxe cada bloco. Sem isso, um arquivo antigo fazia todo item
aparecer como "formulário vazio" e volume zero — a tela afirmando o que o dado não
diz. Hoje as abas Volume e Conversacional avisam que o arquivo não traz o bloco,
em vez de desenhar 248 zeros. **Mantenha essa distinção ao mexer.**

**Execuções de flow medidas com escopos diferentes.** `executions.scope` vem ora
`"item"` (só as execuções daquele item) ora `"table"` (todas da tabela), e o mesmo
flow pode chegar com contagens diferentes conforme o item de onde veio. `buildFlows()`
guarda a medição de cada item, usa a **maior** como total do flow e marca
`_.scopeMix` quando escopos diferentes produzem números diferentes — aí o card
exibe o aviso e a tabela por item. **No export de setembro/2026 isso não acontece
em nenhum dos 267 flows** — o caso existia no recorte anterior (5 de 28) e o
tratamento ficou porque o formato do dado não mudou, só a amostra. Não remova por
"não estar acontecendo", e não troque por uma soma: somar medições de escopos
diferentes conta execução duas vezes.

### Item mantido não é trabalho a fazer

No arquivo do TO BE, os itens com `acao_item: "manter"` vêm com o formulário de
hoje **copiado inteiro** — todas as variáveis, policies e scripts. É cômodo para
quem for aplicar, mas somar isso ao total de trabalho infla tudo: no lote de
setembro seriam 637 variáveis em vez das 126 que realmente vão ser montadas.

Por isso os totais de *Tamanho do trabalho* contam só os itens que mudam
(`alterar` e `criar`). O card de um item mantido continua mostrando o número
real de variáveis que ele terá — que é o mesmo de hoje.

### A tabela de task não diz de qual caso ela é

O export lista as tabelas de task com nome, rótulo e a cadeia de herança
(`extends`), mas **nenhum campo diz a qual tabela de caso cada uma pertence**. A
herança quase nunca resolve: `x_nasm_finance_task_corporate_card` herda de
`x_nasm_finance_task`, que herda de `task` — e em nenhum ponto aparece
`x_nasm_finance_case`.

O elo usado é o **escopo da aplicação, que está no prefixo do nome**:
`x_nasm_finance_case` ⇢ `x_nasm_finance_*`. No export de setembro isso distribui
as 17 tabelas de task sem sobra e sem ambiguidade. Como é inferência e não
afirmação do dado, a tela mostra sempre a coluna *herda de* ao lado, e marca com
*herda do caso* as poucas que realmente estendem a tabela de caso (uma, no export
atual). O que não casar com nenhuma cai num grupo à parte, visível, em vez de
sumir.

Se um dia o nome deixar de seguir o padrão, é `buildTaskTables()` que muda — e o
grupo "sem tabela de caso correspondente" é o alarme de que isso aconteceu.

### O de-para se apoia no arquivo AS IS carregado

O TO BE não repete o dado do mapeamento: ele traz `sys_id` e `origem_sys_id` e
conta com o outro arquivo para o resto — nome de hoje, categoria, volume,
complexidade, e o detalhe dos variable sets que ele referencia só por id.

Duas consequências práticas: trocar o arquivo do mapeamento **descarta o TO BE**
(ver *Decisões*), e um TO BE gerado sobre um export diferente do carregado mostra
"este sys_id não está no arquivo AS IS carregado" em vez de inventar vínculo. Se
o AS IS carregado não trouxer `volume`, a visão geral do TO BE diz isso em vez de
mostrar zero — é a mesma regra do *volume zero não é volume não medido*.

---

## Decisões e por quê

Leia antes de "melhorar" qualquer um destes pontos.

**`app.js` é script clássico, não módulo ES.** Módulo seria bloqueado por CORS ao
abrir a página direto do disco, e o duplo clique deixaria de funcionar. Pelo mesmo
motivo o arquivo importado é lido por `FileReader`, nunca por `fetch`.

**Existe um servidor, e não dava para evitar.** Uma página estática não lista
diretório nem grava arquivo — é restrição do navegador, não escolha de projeto.
Sem `server.js` não há como mostrar o que existe em `file/` nem guardar o importado
lá. A página detecta sozinha: `libList()` tenta `GET api/files` e, se falhar
(o que acontece em `file://`), cai no modo antigo — seletor e arrastar — explicando
na tela o que fazer para ter a lista. **Ninguém fica sem app.** Ao mexer aqui,
mantenha os dois caminhos vivos.

**O `localStorage` saiu.** Guardava o export inteiro para a página voltar montada.
O arquivo atual tem 22 MB e o teto do navegador é ~5 MB: a gravação passou a falhar
dentro de um `try/catch` silencioso e a página voltava vazia sem dizer por quê.
Agora nada é guardado e a abertura é sempre a escolha do arquivo — que é mais
honesto e foi o que se pediu. Não reintroduza sem resolver o tamanho.

**O peso reduzido dos variable sets compartilhados** existe porque, sem ele, a nota
de complexidade não separa nada: um único conjunto ("EY VS - Empresas Natura")
carrega 8 scripts com GlideAjax e aparece em 30 itens, então todos eles estourariam
a regra dos "3 AJAX" e virariam Alta de graça.

Atenção a um efeito colateral que o export novo trouxe: **`shareFactor()` é
relativo ao total de itens carregados**, e o total saltou de 18 para 248. O mesmo
conjunto que antes estava em 89% dos itens (fator 0,1) agora está em 12% (fator
0,5) — cinco vezes mais pesado. Veja *O que ficou em aberto*: a calibragem merece
uma revisão, e ela **não** foi feita aqui de propósito, para não mexer em
classificação sem alguém validar.

**A pasta `file-to-create/` é só de escrita.** Nada na tela lê de lá, e não há
rota de leitura na abertura. É a saída do botão, não uma terceira biblioteca de
arquivos — misturar as três na tela de abertura daria exatamente o erro que as
pastas separadas existem para evitar.

**A exportação para Excel não usa biblioteca nem CSV.** CSV não dá conta: são
sete recortes com cabeçalhos diferentes, duas linhas de cabeçalho com bandas
mescladas, e um arquivo só por recorte devolve o problema para quem recebe. Biblioteca (SheetJS e afins) sairia por CDN, e a
página tem de abrir sem rede. Sobrou escrever o ZIP à mão — ~120 linhas, nenhuma
dependência, e o Excel abre sem pedir reparo. Ver *Exportar o catálogo para
Excel*.

**O badge de variáveis conta só as próprias do item.** Somar as de variable set
dava um número que não batia com nada visível ao expandir o card. Quem quiser o
total vai na aba Variable Sets.

**O card fechado não mostra estado (rascunho/publicado) nem execuções de flow.**
Foram removidos por chamarem atenção demais numa lista. A informação continua: o
estado em *Mapeamento e identificação*, as execuções por flow em *Flows acionados*.

**Grid fixo em 2 colunas** (1 abaixo de 820px) porque os nomes dos itens são
longos; 3 colunas truncava demais.

**A aba Portais não é lista.** São dois registros; grid paginado para dois cards
seria cerimônia vazia. Vira página, e o espaço sobrando foi usado para a cobertura
por catálogo, que é a informação que de fato não se obtém olhando item a item.

**O entorno tem cor própria, fora da escala categórica.** SLA, notificação, report
e portal não são "mais um tipo de componente": são outro assunto. Em vez de
estender a escala validada para daltonismo — o que exigiria revalidar a ordem
inteira — o grupo todo usa `--c-env`, um cinza-azulado, e se distingue por ícone e
rótulo. SLA e OLA usam a mesma cor, contornado *versus* preenchido.

**A tabela do entorno no card pára em 40 linhas** (`ENV_CAP`). Um item do
`x_nasm_hr_case` tem 223 SLAs pela tabela; despejar tudo dentro do card não ajuda
ninguém. O restante é contado e a aba dedicada mostra a lista inteira.

**As abas de análise não explicam o dado na tela.** Volume e Conversacional
tinham duas caixas de texto — uma sobre os 29 itens sem medição, outra sobre os
aptos de formulário vazio. Foram tiradas a pedido: a aba é para analisar, e o
espaço de cabeçalho vale mais como número do que como parágrafo. As distinções
continuam no dado e na marcação (traço em vez de zero, marca de `formulário
vazio`) — só o texto saiu. O porquê de cada uma está em *Particularidades do
dado*.

**A barra de abas tem dois níveis.** Com 12 abas — hoje 14 — uma fileira só,
rolando ou quebrando linha, deixou de ser legível. As seções agrupam por
pergunta: como o item é feito, o que existe em volta dele, o que ele representa
em destino e demanda, e no que ele vai virar. Os dois níveis se distinguem por
forma, não por cor: seção com sublinhado e peso de título, aba com pílula menor.
A única exceção é o TO BE, que tem cor própria por ler outro arquivo.

**Tudo começa fechado, sempre.** Nenhuma seção abre por padrão, e reabrir um card
descarta o que estava expandido dentro dele. Foi pedido explícito.

**Cores:** a paleta categórica do dashboard foi validada para daltonismo na ordem
azul → laranja → verde-água → amarelo → magenta → violeta. **Não reordene nem
insira cor no meio** sem revalidar. Toda cor vem acompanhada de rótulo ou ícone,
nunca carrega significado sozinha — vale para os contadores, para o service
catalog vs categoria e para a marca de multi-linha.

**Nada de `innerHTML` com dado do JSON sem `esc()`.** O arquivo vem de fora; todo
texto interpolado passa por `esc()`. `stripHtml()` é usado onde o campo
legitimamente contém HTML (descrições).

---

**Duas pastas, não uma com dois tipos de arquivo.** `file/` é o mapeamento e
`file-to-be/` é o catálogo novo. Numa lista só, os nomes se parecem e a pessoa
abriria o TO BE como se fosse mapeamento — o app avisaria, mas o certo é não
oferecer o erro. Cada pasta tem sua rota no servidor (`/api/files` e
`/api/tobe`) e a tela de abertura só mostra a primeira.

**O TO BE tem cor própria na barra.** É a única seção que depende de outro
arquivo, e a cor (`--c-tobe`) marca isso antes de qualquer texto. Como `--c-env`,
ela fica **fora** da escala categórica validada: aquela escala codifica tipo de
componente no gráfico, e esticá-la para caber uma seção quebraria a leitura de
quem já aprendeu as seis cores.

**A seção TO BE aparece desde o primeiro arquivo, mesmo vazia.** Esconder a aba
até o segundo arquivo chegar deixaria o recurso invisível para quem não sabe que
ele existe. Com a aba visível e a tela explicando o que ela espera, o caminho é
óbvio — e o custo é uma aba a mais na barra.

**O de-para ordena por volume de hoje, e isso não é configurável.** A aba existe
para responder "por onde começar", e a resposta começa pelo que mais chega. Sem
volume no arquivo do mapeamento, cai para ordem alfabética e a tela diz que caiu.

**A complexidade do item do TO BE usa a régua do AS IS, sem exceção.** O item
novo tem a mesma anatomia — variáveis, variable sets, policies, scripts — então
`complexity()` roda igual nele; a única diferença é que os flows vêm contados do
próprio registro (`flows_relacionados`), já que um item que ainda não existe não
está no índice de flows. Inclusive o peso reduzido do que vem de variable set
compartilhado continua valendo, calculado sobre o uso **no AS IS**.

Isso é o que torna o "Alta → Baixa" do cabeçalho uma comparação e não duas
medições diferentes. Se a calibragem for revista (ver *O que ficou em aberto*),
os dois lados se movem juntos — que é o comportamento desejado.

**O de-para é uma lista como as outras, não uma página.** Ele nasceu como página
inteira com os contadores da visão geral fazendo o filtro. Com 248 itens no
arquivo, isso virou uma parede: sem paginação, sem seletor, sem "expandir tudo".
Agora ele passa pelo `viewData()`/`render()` comum. Os contadores da visão geral
continuam funcionando porque escrevem nos mesmos campos de `S` que os seletores —
um estado só, dois caminhos até ele.

**Item "manter" não repete o formulário no card.** O arquivo traz tudo copiado,
mas exibir seria duplicar o card da aba Itens dentro de outra aba. O card diz que
nada muda e aponta para lá.

---

## Como testar durante o desenvolvimento

Não há suíte de testes. O que funciona bem:

**Sintaxe:** `node --check app.js` e `node --check server.js`.

**Visual com dados reais:** `node server.js` e clicar no arquivo já resolve — era
para isso que a biblioteca existia. Se ainda assim quiser uma cópia com os dados
embutidos (para mandar por e-mail, por exemplo):

```bash
node -e "const fs=require('fs');const d=fs.readFileSync('CAMINHO/exportacao.json','utf8');fs.writeFileSync('_preview.html',fs.readFileSync('index.html','utf8').replace('</body>','<script>window.addEventListener(\"DOMContentLoaded\",()=>window.CatalogMapping.load('+d+',\"exportacao.json\"));<\/script></body>'))"
```

Depois abra `_preview.html`. Ele já está no `.gitignore`, mas **apague ao
terminar** — carrega o export inteiro embutido.

`window.CatalogMapping.load(dados, nome)` é um hook público justamente para isso,
e serve também para gerar uma versão da página que já abre preenchida.

**As duas planilhas** se conferem no mesmo esquema do `vm`, expondo
`{ ingest, ingestToBe, xlAbas, fonteAsIs, fonteCriar }`. O teste que paga por si
é gerar a do mapeamento **antes e depois de carregar o TO BE** e comparar: se a
fonte vazar estado, as contagens mudam. Vale olhar também quantos links de
variable set caem em "Detalhe não veio no export" — zero é o esperado, e foi
assim que apareceram os 50 links órfãos do Natura.

**O arquivo gerado para criação** se confere no mesmo esquema do `vm`, expondo
`{ ingest, ingestToBe, paraCriar }`. Vale conferir cinco coisas: que **nenhum
`sys_id` sobrou** (varrer o objeto atrás de 32 hex e de `IO:`), que o item
ainda tem os campos do modelo de entrada, que **todo `__text` está vazio e todo
`_display_value` não**, que nenhum `manter` vazou, e que o cache `_` da tela
não foi junto — ele carrega referências aos itens e incharia o arquivo.

**A planilha exportada** dá para conferir sem navegador, rodando o `app.js` de
verdade dentro do Node com um DOM de mentira: um `vm.createContext` com
`document.querySelector` devolvendo objetos vazios é suficiente, porque o
export não toca em layout. Troque o `boot()` final por
`window.__xl = { ingest, xlAbas, workbook }` e chame os três em sequência. Vale
conferir três coisas: que **toda linha tem o tamanho do cabeçalho**, que o ZIP
abre, e que **cada XML faz parse** — o PowerShell resolve as duas últimas com
`[System.IO.Compression.ZipFile]::OpenRead` e um cast `[xml]`. Se houver Excel
na máquina, `New-Object -ComObject Excel.Application` e um `Workbooks.Open` é
a prova final: abrir **sem a caixa de reparo** é o que importa.

**Verificação por DOM** costuma ser mais confiável que captura de tela: abrir o
console e checar contagens (`document.querySelectorAll('.card').length`), textos
dos filtros e estado de expansão pega quase toda regressão.

Um roteiro que pega quase tudo, pelo console:

1. Passar pelas 14 abas e conferir que nenhuma fica vazia.
2. Abrir um card em cada aba e conferir que o corpo monta.
3. Saltar de um item para um SLA e voltar (`goto-rec` / `goto`) — a seção **e** a
   aba precisam acompanhar.
4. Carregar um export antigo, sem `volume`/`conversational`, e conferir que as
   abas avisam em vez de desenhar zeros.
5. No TO BE: carregar o segundo arquivo, clicar num contador de status (tem de
   levar ao de-para já filtrado), abrir um card de cada tipo — `alterar`,
   `dividido` (mais de um item novo) e `manter` — e usar *Trocar arquivo*, que
   fica na visão geral do TO BE.
6. Jogar no TO BE um arquivo que **não** é do TO BE: tem de recusar com aviso e
   continuar na tela de escolha, sem apagar o que já estava carregado.
7. No de-para: mexer num seletor, conferir o contador, e clicar num contador da
   visão geral — o seletor correspondente tem de aparecer já preenchido.

Uma armadilha ao testar pelo console: a barra de filtros é **reconstruída** quando
algum valor muda (é o `fsig`). Guardar a referência de um `<select>` e mexer nela
duas vezes seguidas falha em silêncio — a segunda mexida acontece num nó que já
saiu do documento. Busque o seletor de novo a cada troca.

Referência de desempenho no export de 248 itens com o TO BE de 306, medida como o
melhor de três trocas por aba, sem nada expandido: **Volume ~73 ms** (248 linhas
de uma vez), **de-para do TO BE ~30 ms**, e as outras doze entre 7 e 20 ms.
Carregar cada um dos dois arquivos, ~260 ms. Se passar muito disso, provavelmente
alguma coisa cara foi parar no render em vez do `prep`.

Meça sempre o **melhor** de algumas trocas, não a primeira: a primeira montagem de
uma aba carrega o custo de layout que as seguintes não têm, e cards abertos no
meio da medição dobram o número sem que nada tenha regredido.

---

## Formato esperado do JSON

```
{
  "itens": [ { "sys_id", "name", "sys_name", "category", "sc_catalogs",
               "table_name", "script": { "script_understanding" },
               "catalog_variables": [], "catalog_variable_sets": [],
               "catalog_ui_policies": [], "catalog_client_script": [],
               "triggered_flow_designers": [], "catalog_not_available_for": [],

               "volume": { "total", "last_12m", "last_90d", "rank",
                           "share_pct", "source_table", "source_field",
                           "measured_at" },
               "conversational": { "veredito": "apto|com_ressalvas|bloqueado",
                                   "declarado_na_instancia": {},
                                   "resumo": { "perguntas", "variaveis_ativas",
                                               "bloqueadores", "avisos",
                                               "perguntas_sem_conversational_label" },
                                   "bloqueadores": [ { "code", "detail", "onde" } ],
                                   "avisos":       [ { "code", "detail", "onde" } ],
                                   "criterios" },
               "set_standards": [ { "id", "standard_set": { "sys_id", "title" },
                                    "status": "ok|variante|ausente|nao_se_aplica",
                                    "variants": [ { "sys_id", "title" } ],
                                    "applies_because": [] } ] } ],
  "variable_sets": [ { "sys_id", "title", "internal_name", "type",
                       "vs_variables": [], "vs_ui_policies": [],
                       "vs_catalog_client_scripts": [] } ],
  "user_criteria": [ { "sys_id", "name", "script": { "script_understanding" } } ],

  "slas":          [ { "sys_id", "name", "type": "SLA|OLA", "collection", "target",
                       "duration", "schedule", "start_condition", "stop_condition",
                       "pause_condition", "cancel_condition",
                       "*_condition_label", "cited_items": [] } ],
  "notifications": [ { "sys_id", "name", "collection", "subject", "active",
                       "generation_type", "action_insert", "action_update",
                       "event_name", "recipient_fields", "condition",
                       "condition_label", "advanced_condition": {
                         "script_understanding" }, "cited_items": [] } ],
  "reports":       [ { "sys_id", "title", "table", "type", "filter", "filter_label",
                       "field_list", "shared_with": [], "cited_items": [] } ],
  "portals":       [ { "sys_id", "title", "url_suffix", "theme", "homepage",
                       "mapped_catalogs": [] } ],
  "related_scope": { "catalogs": [], "catalogs_without_portal": [],
                     "case_tables": [], "task_tables": [], "application_scopes": [],
                     "totals": {} }
}
```

`volume` e `conversational` também são opcionais: sem eles as abas Volume e
Conversacional dizem que o arquivo não traz o bloco, e a seção no card some.

`set_standards` é opcional. O levantamento só grava a chave quando o perfil do
cliente declara sets padrão (hoje, a ABI: "User data" e "CSDM Data"). Com ela, a
Visão geral ganha o grupo *Padrões do cliente*, com um tile por padrão contando
os itens `ausente`; o clique lista os itens fora do padrão, por variante e no
padrão. No card do item aparece a marca "sem <set>" ou "<set>: variante", no
detalhe do item aparece um aviso, e a aba Itens ganha o filtro *Padrões do
cliente*. É avaliação do levantamento, não campo da instância. Sem a chave, nada
disso aparece. Ainda falta portar isso para o `web/` (React).
`source_field` vazio significa **não medido**, não zero.

As quatro listas do entorno e o `related_scope` são **opcionais**: sem elas as abas
aparecem zeradas e a seção *Entorno do item* diz que não há nada, mas nada quebra —
foi testado. `cited_items` e `mapped_catalogs` usam o mesmo formato de referência
do resto do export.

Campos ausentes são tolerados — a seção correspondente aparece vazia em vez de
quebrar. As referências entre entidades são resolvidas por `sys_id`, então
variable sets e user criteria citados pelos itens precisam estar nas listas de
topo para aparecerem detalhados.

`ingest()` aceita também `items` e `catalog_items` como nome da lista de topo.

### O arquivo do TO BE

Outro arquivo, outro formato, lido por `ingestToBe()`:

```
{
  "metadata": { "gerado_em", "fonte", "descricao",
                "totais": { "itens", "novos_itens", ... },
                "lotes": [],
                "pendentes_sem_spec_valida": [ { "sys_id", "name", "lote", "motivo" } ] },

  "itens": [ { "sys_id",        // o item de HOJE — é a chave do de-para
               "name",
               "status": "conversacional|dividido|analise_humana",
               "motivo",        // por que a decisão foi essa
               "variaveis_nao_utilizadas": [ { "name", "motivo" } ],

               "novos_itens": [ {
                 "acao_item": "alterar|criar|manter",
                 "sys_id",         // vazio em "criar": o registro ainda não existe
                 "origem_sys_id",  // aponta para o item de hoje
                 "name", "short_description", "description",
                 "frases_exemplo": [],      // o que a pessoa diria à Virtual Agent
                 "table_name", "sys_class_name", "redirect_url", "category",
                 "sc_catalogs", "script": { "script_understanding" },
                 "make_item_non_conversational", "turn_off_nowassist_conversation",

                 "reference_choices": [],   // igual ao AS IS
                 "oferta_fixa",            // sys_id da oferta que o item passa a atender
                 "variavel_oferta": { "sys_id", "origem", "set" },
                 "catalog_variables": [ { ...igual ao AS IS...,
                                          "conversational_label",   // o que a VA pergunta
                                          "not_available_conversation",
                                          "validation_regex", "valor_fixo",
                                          "origem_sys_id" } ],       // ausente = variável nova
                 "catalog_variable_sets": [ { "variable_set", "order" } ],
                 "catalog_ui_policies": [], "catalog_client_script": [],
                 "conversoes": [ { "origem", "tipo", "como" } ],
                 "flows_relacionados": [ { "name", "sys_id",
                                           "trigger_condition", "ajuste" } ]
               } ] } ]
}
```

Três ligações fazem o de-para funcionar, e todas são por `sys_id`:

- `itens[].sys_id` → o item do arquivo AS IS. Sem correspondência, o card mostra
  o que dá e avisa que aquele id não está no arquivo carregado.
- `novos_itens[].sys_id` igual ao do item de origem → é o mesmo registro, alterado.
  Vazio → registro novo.
- `catalog_variable_sets[].variable_set` → resolvido nos `variable_sets` do AS IS,
  que é de onde sai o detalhe das perguntas herdadas.

`catalog_variables[].origem_sys_id` ausente marca a variável como **nova** na
tabela. Os campos `conversoes` e `flows_relacionados` são opcionais: sem eles o
bloco correspondente some do card, e `ajuste` vazio significa "esse flow segue
como está".

Os itens com `acao_item: "manter"` trazem o registro de hoje inteiro, no mesmo
formato do AS IS — ver *Item mantido não é trabalho a fazer*.

**Por que ficou em análise humana (opcional).** Quando o arquivo passou pelo
`scripts/classifica-analise-humana.js` do conversor, cada item em
`analise_humana` traz `classificacao_humana: { principal, motivos[], componentes }`,
e `metadata.classificacao_humana` traz o catálogo de categorias
(`{ id, curto, lbl, grupo, itens }`), a ordem de prioridade e as contagens.
`motivos` sai do texto do `motivo` por regra fixa. `componentes` é contado no
AS IS: MRVS, custom/macro/widget, scripts sem VA Supported, onSubmit, UI
policies e perguntas. Com isso a Visão geral do TO BE ganha a seção "Por que
ficaram em análise humana", com tiles que filtram o de-para. O de-para ganha o
filtro de motivo e, no card, o bloco "Classificação do motivo". A aba "Análise
Humana" do Excel ganha as colunas de motivo e componentes. Sem o bloco, nada
disso aparece. Ainda falta portar para o `web/` (React).

## Embutir os dados na página

Para gerar uma versão que já abre com os dados dentro, injete antes do `</body>`:

```html
<script>
  window.addEventListener('DOMContentLoaded', () =>
    window.CatalogMapping.load({ /* conteúdo do JSON */ }, 'exportacao.json'));
</script>
```

Para mandar por e-mail, lembre que são três arquivos: ou zipe a pasta, ou gere uma
cópia única colando o conteúdo de `styles.css` dentro de uma tag `<style>` e o de
`app.js` dentro de uma `<script>`.

---

## O que ficou em aberto

- **O gatilho de macro é o próximo botão da complexidade.** A recalibragem de
  setembro derrubou Alta de 45% para 29% (ver *Complexidade: duas notas*), mas
  **39 dos 73 itens Alta são cravados por ter qualquer macro ou widget no
  formulário** — não pela soma. O gatilho tem base: widget de portal é o segundo
  maior bloqueador da Virtual Agent no próprio export. Se ainda parecer alto, os
  efeitos estão medidos: exigir 2+ macros leva Alta para 64 itens (26%); 3+ para
  56 (23%); tirar o gatilho e deixar os 10 pontos por macro apenas somarem leva
  para 54 (22%). É uma linha em `CX.gatilhos`. **Decisão de quem apresenta, não
  de quem programa.**
- **`shareFactor()` ainda é calibrado no recorte de 18 itens.** Ele divide pelo
  total de itens carregados, e o total saltou de 18 para 248: um variable set em
  30 itens era 89% da base e virou 12%, passando de fator 0,1 para 0,5. A
  recalibragem de setembro mexeu nos pesos, nas faixas e nos gatilhos, **não** nos
  cortes de `shareFactor()` — eles seguem sendo o pedaço menos examinado do
  modelo.
- **A nota de processo é grossa de propósito, e talvez grossa demais.** Só conta
  flows, e distribui 202 Baixa · 40 Média · 6 Alta. Se um dia importar *o que* o
  flow faz — aprovações em série, integração externa, espera por evento — o
  export precisa trazer isso; hoje ele traz nome, gatilho e execuções.
- **Confirmar o duplo clique.** Continua sem confirmação real: o caminho servido
  por HTTP está validado ponta a ponta, e o *fallback* de quando `api/files` falha
  foi testado simulando a falha do `fetch` — a tela explicativa aparece e a
  importação funciona sem tentar gravar na pasta. O que não foi testado é abrir
  `index.html` por `file://` de verdade. Tecnicamente CSS e script clássico
  carregam, mas alguém precisa dar o duplo clique e confirmar.
- **O entorno só liga pela tabela exata.** Um item do `x_nasm_hr_case` não recebe os
  SLAs de `x_nasm_hr_task`, embora a task nasça do caso. As tabelas de task e sua
  herança estão em `related_scope.task_tables` — dá para seguir a cadeia e mostrar
  "o que alcança as tasks deste caso" como um terceiro nível. Não foi feito para não
  inventar vínculo que o export não afirma.
- **A busca não varre o entorno a partir do item.** Buscar o nome de um SLA acha o
  SLA na aba dele, mas não destaca os itens alcançados por ele. Bastaria somar ao
  `_.blob` do item — ficou de fora para não inflar o índice de 248 itens com
  centenas de registros cada.
- **Multi-linha não entra na pontuação de complexidade.** Bloco repetível costuma
  dar mais trabalho de script e validação; virar sinal com peso próprio é natural.
  Não foi feito para não mexer nas classificações já validadas.
- **Distribuição de complexidade na visão geral.** Caberia bem como um sétimo
  contador clicável, listando os itens de cada faixa.
- **Separar `complexity.js`.** Se o `app.js` crescer, o modelo de complexidade é o
  primeiro candidato a sair — é a parte que mais se mexe.
- **Detecção de AJAX pelo código.** O código já vem em `script.source`; a detecção
  ainda depende do texto do `script_understanding`.
- **O cruzamento volume × complexidade pede um gráfico.** Hoje as duas colunas
  estão lado a lado na aba Volume, o que já responde, mas uma dispersão
  (volume no eixo X, pontuação de complexidade no Y) mostraria os quadrantes de
  uma vez: ganho rápido, o que dói, e o que não vale tocar.
- **Itens de catálogo padrão ainda não apareceram.** Os 248 são todos record
  producer. Quando entrarem itens que geram `sc_req_item`, a aba Tabelas vira
  uma linha gigante e quatro pequenas — provavelmente vai precisar quebrar por
  classe (`sys_class_name`) ou por catálogo dentro da tabela.
- **Limpeza das pastas.** É manual por decisão; se incomodar, o servidor já tem
  onde encaixar um `DELETE` nas duas rotas.
- **Juntar os lotes do TO BE.** Continua um arquivo por vez, e por ora quem
  consolida é o gerador: o arquivo de 25/09 já traz os 25 lotes e os 248 itens
  num arquivo só. Se um dia for preciso somar arquivos na tela, `ingestToBe()`
  passa a fundir por `sys_id` de origem — e aí é preciso decidir o que fazer
  quando dois arquivos discordam sobre o mesmo item.
- **A complexidade do TO BE não entra nos filtros do de-para.** Dá para filtrar
  pela complexidade de hoje e ordenar pela do TO BE, mas não filtrar por ela. O
  motivo é que um item dividido tem várias: "só os que viram Baixa" precisaria
  decidir se vale para todos os novos ou para algum, e essa escolha é do usuário,
  não do código. Fica para quando alguém precisar de verdade e disser qual das duas.
- **O TO BE não entra na busca nem no card do item.** Buscar um item na aba Itens
  não diz que ele já tem destino no TO BE, e o card dele não mostra o de-para.
  Seria natural: uma faixa no card do item dizendo "vira X" com link para a aba.
  Ficou de fora porque o TO BE é opcional e o card do item já está longo.
- **Volume por item novo.** O volume é do item de hoje; quando um item vira três,
  não há como dizer quanto vai para cada um. Dividir seria invenção. O dia em que
  houver histórico dos itens novos, a comparação antes/depois vira a pergunta
  mais interessante da tela.
- **As `frases_exemplo` não são conferidas entre itens.** Duas frases parecidas em
  dois itens novos diferentes são um problema real de Virtual Agent (ela não vai
  saber qual escolher), e a tela não tem como apontar isso hoje.

## Achados do export do Assaí (15/outubro/2026, 138 itens)

O primeiro arquivo com o bloco `reference_choices` no formato novo.

- **607 ofertas em 137 dos 138 itens**, mediana de 3 por item e máximo de 45
  ("Vale-transporte"). Cada oferta aparece em um item só — exceto uma.
- **229 das 607 não estão operacionais** (38%). O item continua oferecendo-as na
  lista, e isso é visível no card e filtrável na aba.
- **597 apontam um SLA e 601 um grupo de suporte**, espalhados por 103 grupos.
  Só 49 exigem aprovação.
- **Praticamente toda a demanda passa por uma lista de ofertas**: os 137 itens
  que a apresentam somam 1.114.611 dos 1.117.823 chamados de 12 meses. A escolha
  da oferta é, na prática, a primeira pergunta do catálogo inteiro.
- **134 dos 137 blocos são apresentados por uma variável de variable set**, e
  135 dos 137 filtram por script (`qualifier_mode: advanced`) — o que a lista
  devolve depende de código, não de uma condição legível.

## Achados do TO BE do Assaí (16/outubro/2026)

O primeiro arquivo de TO BE com `reference_choices`. 138 itens mapeados viram
361, dos quais 356 mudam.

- **A divisão é por oferta.** 341 dos 356 itens que mudam nascem com uma oferta
  cravada, e **352 perdem a pergunta** que a escolhia. Sobram 15 itens que ainda
  apresentam uma lista para o usuário decidir.
- **O corte foi pelo status operacional, e quase perfeitamente.** Das 607 ofertas
  do mapeamento, o TO BE cobre 383 e deixa 224 de fora. Das 224 que ficam de
  fora, **224 não estão operacionais** — todas. Das 383 cobertas, **378 estão
  operacionais** e só 5 não. Não é coincidência: é a regra que quem gerou o
  arquivo aplicou, e ela fica visível no tile *Ofertas não operacionais*.
- **103 grupos de suporte** atendem o catálogo novo, o que o gráfico por grupo
  mostra de uma vez — é a informação que falta quando alguém pergunta "quem vai
  responder por isso?".

## Achados do export da Afya (outubro/2026, 122 itens)

Arquivo pequeno (1,5 MB) e de origem diferente: o `related_scope` aponta uma
planilha, não uma instância. Serve de caso-limite útil.

- **É o único export com `reference_choices`**, em 124 variáveis — 122 delas
  apontando para `service_offering`. Daí saíram **352 ofertas distintas**, e
  **327 aparecem num item só**. As que se repetem são poucas e genéricas:
  *Parametrizar* em 23 itens, *Dúvidas e Informações* em 17.
- **Todo item tem exatamente uma pergunta de oferta**, quase sempre chamada
  "O que deseja?", com mediana de 3 opções e máximo de 37.
- **Zero UI policies, zero flows, zero SLA, zero notificação, zero report.** O
  entorno inteiro vem vazio, e era por isso que o *Entorno* não tinha nada a
  dizer para este arquivo antes da aba de Service Offering.
- **Nenhuma variável traz `reference_qual`**, então não há filtro dinâmico
  escondido por trás dessas listas — o que o card mostra é o que o campo oferece.

## Achados do export analisado (setembro/2026, 248 itens)

Contexto que custou análise e vale preservar. Este export é o mapa da plataforma
inteira, não mais o recorte de RTR: 248 record producers, 150 variable sets, 105
user criteria, 267 flows, 858 SLA/OLA, 467 notificações, 650 reports, 2 portais.

**Distribuição**

- **Todos os 248 itens são record producer**, gravando em 5 tabelas de caso:
  `x_nasm_hr_case` (148), `x_nasm_finance_case` (42), `x_nasm_ptp_case` (25),
  `x_nasm_rtr_case` (18), `x_nasm_tax_case` (15).
- **8 catálogos.** Os maiores são Virtual Agent Search (159 itens) e
  Hire to Retire (149) — e um item costuma estar em mais de um.

**Cobertura de portal**

- **Dois catálogos não estão em portal nenhum**: Virtual Agent Search (159 itens) e
  Catálogo hispânico (45). Pelo portal, esses itens não são alcançáveis.
- **O portal HTR mapeia o catálogo HTR com o mapeamento inativo** (`active=false`),
  enquanto o Natura CSC mapeia seis catálogos, todos ativos.

**SLA e OLA**

- **454 SLA e 404 OLA.** 279 dos 858 estão inativos.
- **372 não citam item nenhum** — valem para a tabela de caso inteira.
- Um item do `x_nasm_hr_case` é alcançado por **223 SLAs pela tabela**; alguns
  também são nomeados em condição, e os dois grupos aparecem separados no card.

**Notificações**

- **410 das 467 ativas**; 429 são geradas por condição na tabela (`engine`).
- **266 não citam item.**
- **95 citações são exclusões** (`item!=`), concentradas em 23 notificações: o item
  é nomeado para *não* receber o disparo.
- **23 notificações têm condição avançada em script** — a explicação vem no export
  e aparece no card.

**Reports**

- **650, todos ativos**; 334 do tipo lista e 326 sobre `x_nasm_hr_case`.
- **407 não citam item.** 11 não estão compartilhados com ninguém.

**Flows**

- **267 flows distintos para 691 vínculos**, mas só **19 atendem mais de um item** —
  bem diferente do recorte anterior, em que 21 de 28 eram compartilhados.
- **119 dos 267 sem execução nenhuma** na amostra observada.
- **Nenhum flow com escopos de medição misturados** neste export (eram 5 de 28 no
  recorte anterior). O tratamento continua no código — veja *Particularidades do
  dado*.

**Reaproveitamento e resíduo**

- **"EY: Hispana Personal Information"** está em 33 itens e **"EY VS - Empresas
  Natura"** em 30, este último com 17 variáveis e 8 client scripts com GlideAjax
  carregados para todos eles. É a razão de existir o peso reduzido por
  compartilhamento — e a razão de ele precisar de recalibragem nesta escala.
- **376 vínculos de user criteria para 275 reais**, com registro repetido em
  **79 dos 248 itens**.
- **95 dos 747 client scripts e 172 das 1.478 UI policies estão inativos**,
  convivendo com os ativos no export. Não são filtrados em silêncio: aparecem
  marcados.

**Volume (bloco novo, export de 23/09)**

- **647.511 chamados** somados desde sempre; 176.373 nos últimos 12 meses.
- **Muito concentrado: 49,1% do volume está nos 10 maiores itens.** O maior,
  "Lançamento de Atestados", tem 53.656 chamados sozinho — 8,3% de tudo.
- **29 itens sem medição** (o export não achou o campo por onde contar). Não é
  zero: é lacuna, e a tela os separa.

**Conversacional (bloco novo, export de 23/09)**

- **30 aptos · 153 com ressalvas · 65 bloqueados.**
- **Os 30 aptos têm formulário vazio — todos.** Somam 2 chamados na base inteira,
  0,0% do volume. Nenhum item com formulário de verdade é apto.
- **Os 65 bloqueados carregam 43,6% do volume.** Dos 20 maiores em 12 meses,
  12 são bloqueados e nenhum é apto — ou seja, tudo que está pronto para a VA é
  justamente o que ninguém usa.
- Bloqueadores mais comuns: tipo de variável não suportado (64), widget de portal
  (56), client script que não roda na VA (40), macro (17).
- Avisos mais comuns: tipo com limitação (802) e reference qualifier dinâmico (688).
- `taxonomy_topic` vem vazio nos 248 itens e `declarado_na_instancia` vem todo
  `false` — os campos existem mas não carregam informação neste export.

**Complexidade**

- **73 Alta · 52 Média · 123 Baixa**, na calibragem de setembro/2026. Pontuações
  de 0 a 90, mediana 24. Das 73 "Alta", 39 vêm do gatilho de macro e 24 da soma.
  Na calibragem anterior eram 112 · 46 · 90 — o porquê da mudança está em
  *Complexidade: duas notas*.
- **Complexidade de processo: 202 Baixa · 40 Média · 6 Alta.** Só 6 itens acionam
  4 ou mais flows próprios. E **44 itens recebem 9 flows de gatilho na tabela sem
  ter nenhum flow próprio** — eram os que mais pontuavam em flow antes da
  separação.

---

## Achados do TO BE completo (25 lotes, 248 itens, setembro/2026)

O arquivo de 25/09 cobre o catálogo inteiro: os mesmos 248 itens do mapeamento.
Medido contra o export de 23/09.

- **248 itens mapeados viram 306.** 143 conversacionais (o item de hoje é
  alterado), 31 divididos (viram 89 itens novos, um deles em 6) e 74 devolvidos
  para análise humana.
- **A complexidade cai, e nunca sobe.** Hoje: 73 Alta · 52 Média · 123 Baixa.
  Nos 306 itens novos: **53 Alta · 42 Média · 211 Baixa**. Nenhum item novo sai
  de uma origem mais simples para uma faixa mais pesada — não existe um só
  "Baixa → Média" na base. Dos itens que hoje são Alta saem 93 itens novos, e
  **40 deles caem para Média ou Baixa**. (Números na calibragem de setembro; na
  anterior a queda aparecia maior porque havia mais Alta para cair.)
- **Onde a queda é mais clara é no item dividido.** "Consulta de Fornecedores
  Externo" é Alta hoje — 66 variáveis próprias, 12.153 chamados em 12 meses — e
  vira três itens Baixa, de 13 a 15 variáveis cada. Separar intenção é o que
  desmonta a complexidade; refazer o formulário sozinho não faz isso.
- **O trabalho é menor do que o arquivo sugere.** Nos 232 itens que de fato mudam
  são **1.565 variáveis, das quais só 52 nascem do zero** — o resto é
  reaproveitado com `origem_sys_id`. E **1.298 das 1.565 já vêm com rótulo
  conversacional**.
- **A pergunta continua morando no variable set.** Os 232 itens reusam 97
  variable sets, que trazem outras 2.380 perguntas. E 23 deles não têm variável
  própria nenhuma: o formulário inteiro vem de conjunto compartilhado. É a mesma
  dependência que a análise do AS IS apontava, e ela atravessou para o TO BE.
- **500 variáveis de hoje são descartadas**, quase todas rotuladas "visual" ou
  substituídas por componente nativo (anexo, aceite de termo).
- **603 client scripts foram convertidos, e 283 deles simplesmente não têm
  efeito** na conversa: viraram nada. Outros 148 viraram `validation_regex` na
  própria variável e 71 viraram auto-preenchimento. É a evidência mais direta de
  que o formulário atual carrega lógica que só existe por causa da tela.
- **174 dos 423 flows citados precisam de ajuste de gatilho** — a condição aponta
  para o `sys_id` do item antigo. É o tipo de pendência que passa despercebida
  até o chamado não abrir.
- **2 itens ficaram de fora** por spec inválida no validador (lotes 02 e 05).

**Tabelas de task (export de setembro)**

- **17 tabelas de task para 5 tabelas de caso**, distribuídas por escopo:
  finance 8, hr 3, ptp 3, rtr 2, tax 1. Nenhuma ficou órfã.
- **Só uma herda direto de uma tabela de caso** (`x_nasm_hr_caso_de_rh_previdencia`
  estende `x_nasm_hr_case`) — apesar de o export listá-la entre as tabelas de
  task. As outras 16 penduram numa raiz `*_task` que estende `task`.

**Flows**

- **249 dos 267 flows nomeiam o item na condição do gatilho; 18 não.** Esses 18
  disparam para a tabela inteira e aparecem ligados a 44 itens cada só porque
  todos gravam ali. Antes do filtro, eles inflavam silenciosamente a contagem de
  "flows deste item".
