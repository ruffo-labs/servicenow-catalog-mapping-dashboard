# Catalog Mapping — visualizador da análise

Página para apresentar a análise de itens de catálogo do ServiceNow a partir do
JSON exportado. Sem build, sem servidor, sem dependência externa.

> **Retomando o projeto?** Leia, nesta ordem: *Arquivos*, *Como o app funciona por
> dentro* e *Decisões e por quê*. A última seção é a mais importante — várias
> escolhas parecem erradas até você saber o motivo, e "consertá-las" quebra coisa
> que funciona.

---

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | só a marcação: cabeçalho, abas e os contêineres vazios que o JS preenche (~75 linhas) |
| `styles.css` | todo o visual — tokens de cor no `:root`, componentes, impressão |
| `app.js` | tudo que é comportamento, num IIFE só, dividido por seções comentadas |

Os três precisam ficar **na mesma pasta**.

## Como usar

1. Abra `index.html` no navegador (duplo clique serve).
2. Arraste o JSON da exportação para a área indicada, ou clique em **Carregar JSON**.

Tudo é processado no próprio navegador — o arquivo não sai da máquina. A última
exportação carregada fica guardada no `localStorage` (chaves `cmv:json` e
`cmv:name`), então ao reabrir a página ela já volta montada. O botão **Trocar**
limpa isso e volta para a tela de carregamento.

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
expandido só é gerado para os cards abertos. Com os 500 itens previstos, o custo
continua o de uma página.

### Campos de `S`

| Campo | Para que serve |
|---|---|
| `raw`, `srcName` | JSON original e nome do arquivo carregado |
| `items`, `vsets`, `crits` | as três listas de topo do export |
| `flows` | flows únicos, montados por `buildFlows()` a partir dos itens |
| `itemById`, `vsetById`, `critById`, `varById` | índices por `sys_id`, usados para resolver referências |
| `vsetUsage`, `critUsage` | `sys_id` → itens que usam aquele variable set / user criteria |
| `totals` | números da visão geral, calculados uma vez no carregamento |
| `view` | aba corrente: `overview`, `itens`, `vsets`, `flows`, `crit` |
| `tile`, `barOpen` | o que está expandido na visão geral |
| `q`, `catalog`, `cat`, `cx`, `restr`, `sort` | busca e filtros da aba de itens |
| `vsSort`, `vsType` | ordenação e tipo na aba de variable sets |
| `flowTable`, `flowExec`, `flowSort` | filtros e ordenação da aba de flows |
| `page`, `per` | paginação |
| `open`, `openSec`, `openSub` | o que está expandido: cards, seções e sub-cards |

### O cache `_` em cada item

No carregamento, `prepItem()` pendura um objeto **`_`** em cada item com tudo que
é caro de recalcular: contagens (`_.n`), catálogos (`_.catalogs`), a nota de
complexidade (`_.cx`), e o **`_.blob`** — o texto concatenado e em minúsculas que
a busca varre. O mesmo vale para `prepVset()` nos variable sets.

Se você adicionar um campo derivado, calcule ali, não no render: o render roda a
cada clique, o `prep` roda uma vez por arquivo carregado.

### Eventos

Dois pontos de escuta, ambos por delegação — nada de listener por card:

- **`document`** captura cliques em `[data-act]`. Ações: `toggle-item`,
  `toggle-sec`, `toggle-sub`, `tile`, `bar`, `goto`, `page`, `copy`.
- **`#filters`** captura `change` e `click` em `[data-f]`. Nomes batem com os
  campos de `S` (`catalog`, `cat`, `cx`, `restr`, `sort`, `vsSort`, `vsType`,
  `flowTable`, `flowExec`, `flowSort`, `per`), então o handler faz `S[f] = valor`.
  A exceção é `expandAll`.

Ao criar um filtro, use o mesmo nome no `data-f` e em `S` e ele já funciona.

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

utilidades · estado · carregamento e indexação · **complexidade** · condições do
ServiceNow · visão geral · detalhamento da visão geral · filtros · blocos
reutilizáveis · card do item · cards das outras abas · listagem e paginação ·
eventos.

---

## O que a tela mostra

**Aba Visão geral** — total de itens, categorias, execuções de flow observadas, e os
contadores por tipo de componente (variáveis, variable sets, UI policies, client
scripts, flows, restrições de acesso). Mais dois gráficos: itens por categoria e
os variable sets mais reaproveitados entre itens.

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
service catalog, a categoria, a complexidade e os contadores. O service catalog vem
em destaque azul com ícone de grade e a categoria em cinza com ícone de etiqueta,
para não se confundirem quando o item pertence a vários catálogos.

Clicando, o card expande na largura toda. **Tudo por dentro começa fechado** e só
abre no clique — inclusive ao reabrir um card que você já tinha explorado antes.
As seções são:

- **Complexidade** — o medidor, o gatilho que disparou e a tabela de pontos por
  sinal, separando o que é do item do que vem de variable set.
- **Mapeamento e identificação** — tabela destino, tipo de redirecionamento,
  sys_id, e a explicação do script de mapeamento do record producer.
- **Variáveis próprias** — nome, pergunta, tipo, se é obrigatória/oculta/read-only,
  referência, filtro e opções de escolha.
- **Variable Sets** — cada conjunto expande mostrando suas próprias variáveis,
  policies e scripts. Indica quando o set é compartilhado com outros itens.
- **UI Policies** — condição traduzida para linguagem legível (nomes de variáveis
  no lugar dos sys_ids) e a tabela de ações (visível / obrigatório / read-only /
  limpar).
- **Client Scripts** — tipo, variável associada e o que o script faz.
- **Flows acionados** — gatilho, condição traduzida, contagem de execuções e, quando
  o mesmo gatilho atende mais de um item, quais são os outros.
- **Restrições de acesso** — os user criteria que bloqueiam o item.

**Aba Variable Sets** — os conjuntos vistos de fora do item: onde cada um é usado
e o que contém. Útil para ver reaproveitamento. Filtros de tipo (multi-linha /
linha única / os dois) e de ordenação.

Conjuntos **multi-linha** (`one_to_many`, o bloco que o usuário repete várias
vezes no formulário) levam uma marca laranja com ícone de linhas, tanto aqui
quanto dentro do card do item. Linha única é o caso comum e fica sem marca, para
o destaque só aparecer quando significa algo.

**Aba Flows** — os flows vistos de fora do item. O export lista o mesmo flow uma
vez por item que o dispara; aqui cada flow aparece **uma vez só**, dizendo quais
itens o acionam. No export de setembro/2026 são 28 flows distintos para 52
vínculos, e 21 deles atendem mais de um item.

Cada card mostra gatilho (tipo e tabela), status, quantos itens disparam e a
contagem de execuções. Expandindo: a condição do gatilho traduzida e uma tabela
com **a medição de cada item** — contagem, escopo e data da última execução.

Filtros de tabela de gatilho, execução (com / sem) e ordenação por itens
atendidos, execuções ou nome.

Sobre as execuções, veja *Particularidades do dado* — o mesmo flow pode chegar com
números diferentes conforme o item, e a tela mostra isso em vez de escolher um.

**Aba User Criteria** — cada critério e quais itens ele restringe.

## Busca e filtros

A busca varre nome do item, variáveis, variable sets, policies, scripts e flows —
e o card avisa em qual desses o termo apareceu. Atalho: `/` foca a busca, `Esc`
limpa.

Filtros, nesta ordem: service catalog, categoria, complexidade, restrição de
acesso (com / sem) e ordenação — inclusive "mais complexos". Paginação de 12 a 96
por página (ou tudo).

A **categoria depende do service catalog** selecionado: escolhendo um catálogo, a
lista passa a mostrar só as categorias que existem nele (o número entre
parênteses indica quantas são). Se a categoria em uso não existir no catálogo
recém-escolhido, ela é descartada automaticamente — senão o seletor mostraria
"Todas" enquanto ainda filtrasse por algo invisível, devolvendo zero resultados
sem explicação.

Para apresentar: **Expandir tudo** abre todos os cards da página e `Ctrl+P` gera um
PDF com o layout já ajustado para impressão.

---

## Complexidade do item

Cada item recebe **Baixa / Média / Alta**, mostrado no canto do card e detalhado na
seção *Complexidade* quando você expande — com a pontuação de cada sinal, para a
nota ser defensável quando alguém perguntar "por que Alta?".

**O peso do que vem de variable set é reduzido conforme ele é compartilhado.** Um
conjunto usado em quase todos os itens é infraestrutura da plataforma, não
complexidade daquele item específico; um conjunto exclusivo do item conta por
inteiro. Macros são a exceção: contam por inteiro venham de onde vierem.

O fator está em `shareFactor()`: exclusivo do item = 1,0 · até 25% dos itens = 0,5
· até 60% = 0,25 · acima de 60% = 0,1.

Sinais e pesos (com teto, para um fator só não dominar):

| Sinal | Pontos | Teto |
|---|---|---|
| Macro / widget embutido no formulário | 10 cada | 20 |
| Script que chama o servidor (GlideAjax / Script Include) | 8 cada | 24 |
| Reference qualifier dinâmico (`javascript:`) | 4 cada | 12 |
| Variáveis acima das 10 primeiras | 0,5 cada | 15 |
| UI policies / ações de policy | 1,5 / 0,3 cada | 20 |
| Client scripts comuns | 1,5 cada | 12 |
| Flows acionados além do primeiro | 2 cada | 10 |

Faixas: **Baixa** até 24 · **Média** 25–44 · **Alta** 45+.

Três condições cravam **Alta** independentemente da soma: qualquer macro no
formulário; 3 ou mais scripts do próprio item chamando o servidor; ou formulário
com 20+ variáveis e 25+ ações de policy. Quando isso acontece, a seção mostra qual
regra disparou.

Tudo isso vive na constante **`CX`**, no início do `app.js` — pesos, tetos, faixas,
gatilhos e a expressão que detecta AJAX ficam num lugar só, para recalibrar sem
caçar código.

**Limitação importante:** o export não traz o código dos scripts, só o campo
`script_understanding` (uma descrição em português). A detecção de chamada ao
servidor é feita sobre esse texto, procurando "GlideAjax", "AJAX" e "Script
Include" (`CX.ajaxRe`). Se a redação da análise mudar, a detecção muda junto. Se
algum dia o export incluir o script cru, trocar essa regex pela busca no código
torna o sinal bem mais sólido.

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

**`sc_catalogs` é campo de lista.** O display pode vir `"RTR, HR Service Delivery"`.
É quebrado por vírgula em `_.catalogs`, e o item aparece sob cada catálogo. Comparar
a string inteira faria o item sumir dos dois filtros.

**Vínculos m2m duplicados.** O mesmo user criteria pode vir ligado ao item em mais
de um registro. É contado **uma vez só** e a repetição é sinalizada na linha
(`vinculado 2× — registro duplicado`). No export de setembro/2026 eram 37 vínculos
para 20 reais.

**Nem todo `active` é `true`.** Client scripts e UI policies inativos existem no
export e aparecem marcados como tal. Não os filtre silenciosamente.

**Execuções de flow medidas com escopos diferentes.** `executions.scope` vem ora
`"item"` (só as execuções daquele item) ora `"table"` (todas da tabela), e o mesmo
flow pode chegar com contagens diferentes conforme o item de onde veio. `buildFlows()`
guarda a medição de cada item, usa a **maior** como total do flow e marca
`_.scopeMix` quando escopos diferentes produzem números diferentes — aí o card
exibe o aviso e a tabela por item. No export de setembro/2026 isso acontece em 5
dos 28 flows. Não troque isso por uma soma: somar medições de escopos diferentes
conta execução duas vezes.

---

## Decisões e por quê

Leia antes de "melhorar" qualquer um destes pontos.

**`app.js` é script clássico, não módulo ES.** Módulo seria bloqueado por CORS ao
abrir a página direto do disco, e o duplo clique deixaria de funcionar. Pelo mesmo
motivo o JSON é lido por `FileReader` e **nunca** por `fetch`.

**O peso reduzido dos variable sets compartilhados** existe porque, sem ele, a nota
de complexidade não separa nada: um único conjunto ("EY VS - Empresas Natura")
carrega 8 scripts com GlideAjax e está em 16 dos 18 itens, então todo mundo
estouraria a regra dos "3 AJAX" e viraria Alta.

**O badge de variáveis conta só as próprias do item.** Somar as de variable set
dava um número que não batia com nada visível ao expandir o card. Quem quiser o
total vai na aba Variable Sets.

**O card fechado não mostra estado (rascunho/publicado) nem execuções de flow.**
Foram removidos por chamarem atenção demais numa lista. A informação continua: o
estado em *Mapeamento e identificação*, as execuções por flow em *Flows acionados*.

**Grid fixo em 2 colunas** (1 abaixo de 820px) porque os nomes dos itens são
longos; 3 colunas truncava demais.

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

## Como testar durante o desenvolvimento

Não há suíte de testes. O que funciona bem:

**Sintaxe:** `node --check app.js`.

**Visual com dados reais:** como o JSON precisa ser carregado à mão toda vez,
gere uma cópia com os dados embutidos e sirva a pasta:

```bash
node -e "const fs=require('fs');const d=fs.readFileSync('CAMINHO/exportacao.json','utf8');fs.writeFileSync('_preview.html',fs.readFileSync('index.html','utf8').replace('</body>','<script>window.addEventListener(\"DOMContentLoaded\",()=>window.CatalogMapping.load('+d+',\"exportacao.json\"));<\/script></body>'))"
```

Depois sirva a pasta em qualquer servidor estático e abra `_preview.html`.
**Apague o `_preview.html` ao terminar** — ele carrega o export inteiro embutido.

`window.CatalogMapping.load(dados, nome)` é um hook público justamente para isso,
e serve também para gerar uma versão da página que já abre preenchida.

**Verificação por DOM** costuma ser mais confiável que captura de tela: abrir o
console e checar contagens (`document.querySelectorAll('.card').length`), textos
dos filtros e estado de expansão pega quase toda regressão.

---

## Formato esperado do JSON

```
{
  "itens": [ { "sys_id", "name", "sys_name", "category", "sc_catalogs",
               "table_name", "script": { "script_understanding" },
               "catalog_variables": [], "catalog_variable_sets": [],
               "catalog_ui_policies": [], "catalog_client_script": [],
               "triggered_flow_designers": [], "catalog_not_available_for": [] } ],
  "variable_sets": [ { "sys_id", "title", "internal_name", "type",
                       "vs_variables": [], "vs_ui_policies": [],
                       "vs_catalog_client_scripts": [] } ],
  "user_criteria": [ { "sys_id", "name", "script": { "script_understanding" } } ]
}
```

Campos ausentes são tolerados — a seção correspondente aparece vazia em vez de
quebrar. As referências entre entidades são resolvidas por `sys_id`, então
variable sets e user criteria citados pelos itens precisam estar nas listas de
topo para aparecerem detalhados.

`ingest()` aceita também `items` e `catalog_items` como nome da lista de topo.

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

- **Confirmar o duplo clique.** A separação em três arquivos foi validada servida
  por HTTP; abrir via `file://` não chegou a ser testado. Tecnicamente CSS e
  script clássico carregam sem problema, mas a confirmação ainda não foi feita.
- **Multi-linha não entra na pontuação de complexidade.** Bloco repetível costuma
  dar mais trabalho de script e validação; virar sinal com peso próprio é natural.
  Não foi feito para não mexer nas classificações já validadas.
- **Distribuição de complexidade na visão geral.** Caberia bem como um sétimo
  contador clicável, listando os itens de cada faixa.
- **Separar `complexity.js`.** Se o `app.js` crescer, o modelo de complexidade é o
  primeiro candidato a sair — é a parte que mais se mexe.
- **Detecção de AJAX pelo código.** Hoje depende do texto do `script_understanding`.

## Achados do export analisado (setembro/2026, 18 itens RTR)

Contexto que custou análise e vale preservar:

- **28 flows distintos para 52 vínculos**; 21 deles atendem mais de um item.
- **15 dos 28 flows sem execução nenhuma** na amostra observada.
- **5 flows medidos com escopos diferentes** conforme o item, gerando contagens que não são comparáveis entre si.
- **9 dos 26 client scripts inativos** — alguns em itens que ninguém tocou.
- **"EY VS - Empresas Natura" em 16 dos 18 itens**, carregando 17 variáveis, 18
  client scripts e 8 chamadas GlideAjax para todos eles.
- **16 dos 18 itens com user criteria duplicado** (37 vínculos para 20 reais).
- **Só 4 itens têm variável própria** — o resto é montado inteiramente a partir de
  variable sets.
- **Um user criteria com sys_id de usuário cravado no script** ("EY: Restricted
  access"), que quebra silenciosamente se a pessoa sair. Está inativo.
