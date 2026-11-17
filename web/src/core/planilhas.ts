// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { isAjax } from './complexidade';
import { HEX32, fieldLabel, parseCond, resolveId } from './condicoes';
import { S } from './state';
import { arr, disp, has, isTrue, itens, num, policyScopes, rid, stripHtml, understanding } from './utils';

export const MULTI = '(Mais de uma Regra de Apresentação)';

/* "Reference [8]" — o rótulo com o código do tipo, que é como o ServiceNow
   identifica o campo quando alguém for recriar o item */
export const xlTipo = v => (v.type_label ? v.type_label + (v.type ? ' [' + v.type + ']' : '') : (v.type || ''));

export const xlOpcoes = v => arr(v.question_choices).filter(c => !isTrue(c.inactive))
  .sort((a, b) => num(a.order) - num(b.order)).map(c => c.text).join(',');

/* variável afetada -> ações de policy que agem sobre ela, com a policy junto */
export function xlAcoes(policies) {
  const m = new Map();
  arr(policies).forEach(p => arr(p.ui_policy_actions).forEach(ac => {
    const k = String(ac.catalog_variable || '').replace(/^IO:/, '') || ac.variable || '';
    if (!k) return;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ ac, p });
  }));
  return m;
}

/* O campo citado na condição: ela chega com o sys_id da variável
   (`catalog_conditions`) e com o nome técnico (`catalog_conditions_label`).
   Quem lê a planilha reconhece a pergunta, não o nome, então resolvemos pelo
   sys_id e preferimos o `question_text`. */
export function xlCampo(tok) {
  const id = String(tok || '').replace(/^IO:/, '');
  const v = S.varById.get(id);
  return v ? (v.question_text || v.name || id) : id;
}

/* O valor comparado. Numa lista de opções o dado guarda o código ("1", "2") e
   a planilha mostraria um número sem sentido — aqui ele vira o texto da opção. */
export function xlValor(tok, campo) {
  const v = S.varById.get(String(campo || '').replace(/^IO:/, ''));
  return String(tok == null ? '' : tok).split(',').map(p => {
    const t = p.trim();
    if (!t) return t;
    const op = arr(v && v.question_choices).filter(c => String(c.value) === t)[0];
    if (op) return op.text;
    const r = resolveId(t);
    if (r) return r.label;
    /* valor que é sys_id de um registro de outra tabela (campo de referência):
       o export não traz esses registros, então sobra o id — mas dizer em qual
       tabela procurar já evita a pergunta */
    if (HEX32.test(t) && v && v.reference) return v.reference + ':' + t;
    return t;
  }).join(', ');
}

/* as cláusulas entram na mesma célula ligadas por "e"/"ou", porque colar tudo
   com uma barra só esconderia que a regra é um OU */
export const xlLiga = (cls, f) => cls
  .map((c, k) => (k ? (c.join === 'or' ? ' ou ' : ' e ') : '') + f(c)).join('');

/* As seis colunas de regra de uma variável.

   Com mais de uma policy agindo sobre a mesma variável a linha **não** se
   repete: as colunas de condição viram um aviso. Os três estados ainda são
   resumidos, porque na maioria das vezes as policies concordam — quando não
   concordam (179 das 587 variáveis com duas ou mais ações no export de
   setembro) a célula diz "Sim/Não" em vez de escolher uma. */
export function xlRegras(lista) {
  if (!lista || !lista.length) return ['', '', '', '', '', ''];

  const junta = campo => {
    const s = new Set(lista.map(x => x.ac[campo]).filter(v => v === 'true' || v === 'false'));
    if (!s.size) return 'Ignorar';
    return s.size > 1 ? 'Sim/Não' : (s.has('true') ? 'Sim' : 'Não');
  };
  const tri = [junta('mandatory'), junta('visible'), junta('disabled')];

  if (lista.length > 1) return tri.concat([MULTI, '', '']);

  const p = lista[0].p;
  const cls = parseCond(p.catalog_conditions || p.catalog_conditions_label);
  return tri.concat([
    xlLiga(cls, c => xlCampo(c.field)),
    xlLiga(cls, c => c.op),
    xlLiga(cls, c => xlValor(c.value, c.field))
  ]);
}

/* Obrigatório / Visível / Apenas Leitura **da própria variável**, e, quando uma
   UI policy age sobre o campo, o que ela manda — na mesma célula, entre
   parênteses. É o que permite dispensar as colunas de condição: a planilha diz
   como o campo nasce e se alguma regra o muda, e quem precisar da condição abre
   a aba de UI Policies. */
export function xlFlags(v, lista) {
  const regra = campo => {
    const s = new Set(arr(lista).map(x => x.ac[campo]).filter(x => x === 'true' || x === 'false'));
    return s.size ? (s.size > 1 ? 'Sim/Não' : s.has('true') ? 'Sim' : 'Não') : '';
  };
  return [['mandatory', isTrue(v.mandatory)], ['visible', !isTrue(v.hidden)], ['disabled', isTrue(v.read_only)]]
    .map(([campo, base]) => (base ? 'Sim' : 'Não') + (regra(campo) ? ' (regra: ' + regra(campo) + ')' : ''));
}

/* as oito colunas de variável comuns às duas abas.

   "Opções da Referência" só tem conteúdo na aba *Itens*, e de propósito: o que
   um campo de referência devolve depende do item que o apresenta — o mesmo
   `service_offering` de um variable set compartilhado devolve uma lista por
   item. Na aba *Variable Sets* não há item, então a coluna fica vazia. */
export const xlVarCols = (v, ofs) => [xlTipo(v), v.question_text || '', v.reference || '',
  v.default_value || '', v.reference_qual || '', v.example_text || '', xlOpcoes(v),
  (ofs && ofs.get(v.sys_id) || []).join(',')];

/* variável -> nomes das ofertas que ela devolve *neste* item */
export function xlOfertas(i) {
  const m = new Map();
  arr(i.reference_choices).forEach(b => {
    const nomes = arr(b.options).map(o => o.name).filter(Boolean);
    arr(b.variables).forEach(v => {
      if (!v.sys_id) return;
      m.set(v.sys_id, (m.get(v.sys_id) || []).concat(nomes));
    });
  });
  return m;
}

export function xlFormItem(i, out, F) {
  const acoes = xlAcoes(i.catalog_ui_policies);

  /* variáveis próprias e variable sets dividem a mesma escala de "order": o
     formulário é a mistura dos dois, e intercalar é o que reproduz a tela */
  const elem = arr(i.catalog_variables).map(v => ({ ord: num(v.order), v }))
    .concat(arr(i.catalog_variable_sets).map(l => ({ ord: num(l.order), set: l })))
    .sort((a, b) => a.ord - b.ord);

  /* lidos do registro, não do cache `_`: os itens do TO CREATE vêm de outro
     arquivo e nunca passaram por prepItem() */
  const dono = [i.table_name || '', i.name || '', stripHtml(i.short_description),
    stripHtml(i.description), disp(i.sc_catalogs), disp(i.category), disp(i.taxonomy_topic)];
  const nada = ['', '', '', '', '', '', ''];
  const flows = F.flows(i).map(f => f.name).filter(Boolean).join(', ');
  const ofs = xlOfertas(i);

  /* Uma linha por service offering, antes das variáveis: o SLA e o grupo de
     atribuição mudam de oferta para oferta, então não cabem numa célula só do
     item. As colunas de variável ficam vazias nessas linhas, e vice-versa — são
     duas listas sob o mesmo item, não um cruzamento. */
  const ofertas = arr(i.reference_choices).flatMap(b => arr(b.options))
    .slice().sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));

  /* a identidade do item e os flows só na primeira linha do bloco, seja ela de
     oferta ou de variável */
  let n = 0;
  const vazios = q => new Array(q).fill('');
  const linha = meio => { out.push((n ? nada : dono).concat(meio, [n++ ? '' : flows])); };

  ofertas.forEach(o => linha(
    [o.name || '', disp(o.sla), disp(o.support_group)].concat(vazios(15))));

  if (!elem.length && !ofertas.length) { linha(vazios(18)); return; }

  elem.forEach(e => {
    if (e.set) {
      const vs = F.vset(e.set);
      linha(vazios(3).concat(['Variable Set', vs ? vs.internal_name : disp(e.set.variable_set)], vazios(13)));
    } else {
      const c = xlVarCols(e.v, ofs);
      linha(vazios(3).concat([c[0], ''], c.slice(1),
        xlRegras(acoes.get(e.v.sys_id) || acoes.get(e.v.name))));
    }
  });
}

export function xlFormVset(vs, out, comp) {
  const acoes = xlAcoes(vs.vs_ui_policies);
  const dono = [vs.title || '', vs.internal_name || '', stripHtml(vs.description), num(vs.order)];
  const nada = ['', '', '', ''];
  const vars = arr(vs.vs_variables).slice().sort((a, b) => num(a.order) - num(b.order));

  if (!vars.length) { out.push(dono.concat(new Array(comp ? 11 : 14).fill(''))); return; }

  vars.forEach((v, k) => {
    const l = acoes.get(v.sys_id) || acoes.get(v.name);
    out.push((k ? nada : dono).concat(xlVarCols(v), comp ? xlFlags(v, l) : xlRegras(l)));
  });
}

/* as duas faixas de cabeçalho: a banda mesclada em cima e a cor de cada coluna */
export const FAIXA_ITEM = {
  bandas: [
    { lbl:'Estrutura do Item', ini:0,  fim:6,  s:5 },
    { lbl:'Service Offering',  ini:7,  fim:9,  s:8 },
    { lbl:'Variáveis',         ini:10, fim:24, s:6 },
    { lbl:'Flows',             ini:25, fim:25, s:1 }
  ],
  s: [2,2,2,2,2,2,2, 7,7,7, 3,3,3,3,3,3,3,3,3, 4,4,4,4,4,4, 1]
};

export const FAIXA_VSET = {
  bandas: [
    { lbl:'Estrutura do Variable Set', ini:0, fim:3,  s:5 },
    { lbl:'Variáveis',                 ini:4, fim:17, s:6 }
  ],
  s: [2,2,2,2, 3,3,3,3,3,3,3,3, 4,4,4,4,4,4]
};

export const FAIXA_VSET_C = {
  bandas: [
    { lbl:'Estrutura do Variable Set', ini:0, fim:3,  s:5 },
    { lbl:'Variáveis',                 ini:4, fim:14, s:6 }
  ],
  s: FAIXA_VSET.s.slice(0, 15)
};

export const COLS_ITEM = ['Tabela','Nome do Item','Descrição Resumida','Descrição','Catálogo','Categoria',
  'Taxonomia','Service Offering','SLA','Grupo de Atribuição',
  'Tipo','Variable Set','Questão','Tabela de Ref.','Valor Padrão','Query',
  'Texto de Exemplo','Opções','Opções da Referência','Obrigatório','Visível','Apenas Leitura',
  'Regras de Apresentação - Campo','Regras de Apresentação - Query',
  'Regras de Apresentação - Valores','Flows acionados'];

export const COLS_VSET = ['Título','Nome Interno','Descrição','Ordem','Tipo','Questão','Tabela de Ref.',
  'Valor Padrão','Query','Texto de Exemplo','Opções','Opções da Referência','Obrigatório','Visível','Apenas Leitura',
  'Regras de Apresentação - Campo','Regras de Apresentação - Query',
  'Regras de Apresentação - Valores'];

/* ---------- as abas ---------- */
export const SN = v => isTrue(v) ? 'Sim' : 'Não';

export const tri3 = v => isTrue(v) ? 'Sim' : v === 'false' ? 'Não' : '—';

/* variable sets do item, na ordem do formulário, com o rótulo de origem.

   Quem resolve o link é a fonte: no mapeamento é o sys_id; no TO CREATE os ids
   foram a zero de propósito e só o título resolve. */
export function xlSets(i, F) {
  return arr(i.catalog_variable_sets).slice().sort((a, b) => num(a.order) - num(b.order))
    .map(l => {
      const vs = F.vset(l);
      return { l, vs, origem: vs ? (vs.title || vs.internal_name) : disp(l.variable_set) };
    });
}

export function xlPolRow(i, origem, p) {
  return [
    i.name, i.sys_id, origem, p.short_description || '(sem descrição)', num(p.order),
    SN(p.active), isTrue(p.on_load) ? 'Carregamento' : 'Mudança', policyScopes(p),
    p.catalog_conditions_label || p.catalog_conditions || '',
    arr(p.ui_policy_actions).length, p.sys_id || ''
  ];
}

export function xlActRows(i, origem, p) {
  return arr(p.ui_policy_actions).slice().sort((a, b) => num(a.order) - num(b.order)).map(a => [
    i.name, i.sys_id, origem, p.short_description || '(sem descrição)', num(a.order),
    a.variable || a.sys_name || '', tri3(a.visible), tri3(a.mandatory), tri3(a.disabled),
    isTrue(a.cleared) ? 'Sim' : '—', a.value || '', a.sys_id || ''
  ]);
}

export function xlCsRow(i, origem, c) {
  const escopo = [
    isTrue(c.applies_catalog) ? 'catálogo' : '',
    isTrue(c.applies_req_item) ? 'RITM' : '',
    isTrue(c.applies_sc_task) ? 'task' : '',
    isTrue(c.applies_target_record) ? 'registro destino' : ''
  ].filter(Boolean).join(' / ');
  return [
    i.name, i.sys_id, origem, c.name || '(sem nome)', c.type || '',
    has(c.cat_variable) ? fieldLabel(c.cat_variable) : '',
    SN(c.active), escopo, isAjax(c) ? 'Sim' : 'Não', understanding(c.script), c.sys_id || ''
  ];
}

/* Variáveis, policies e client scripts de variable set entram na planilha com o
   nome do set na coluna "Origem": o formulário que o usuário vê é a soma dos
   dois, e uma planilha só com o que é próprio do item mostraria formulários
   vazios — são 7 itens cujas perguntas vêm todas de set. */
export function xlAbas(F) {
  /* o comparativo já vem na ordem que importa: o novo junto do que o originou */
  const its = F.semOrdem ? F.itens
    : F.itens.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
  const forma = [], sets = [], pols = [], acts = [], cscripts = [], fls = [];

  its.forEach(i => {
    const meus = xlSets(i, F);
    (F.formItem || xlFormItem)(i, forma, F);

    arr(i.catalog_ui_policies).forEach(p => {
      pols.push(xlPolRow(i, 'Item', p));
      xlActRows(i, 'Item', p).forEach(r => acts.push(r));
    });
    arr(i.catalog_client_script).forEach(c => cscripts.push(xlCsRow(i, 'Item', c)));

    meus.forEach(s => {
      const vs = s.vs;
      sets.push([
        i.name, i.sys_id, s.origem, vs ? vs.internal_name : '', num(s.l.order),
        vs ? (vs.type === 'one_to_many' ? 'Multi-linha' : 'Linha única') : '',
        vs ? arr(vs.vs_variables).length : '',
        vs ? arr(vs.vs_ui_policies).length : '',
        vs ? arr(vs.vs_catalog_client_scripts).length : '',
        vs ? (F.usos(vs) > 1 ? 'Compartilhado com ' + (F.usos(vs) - 1) + ' outro(s) item(ns)' : 'Exclusivo deste item')
           : 'Detalhe não veio no export',
        vs ? vs.sys_id : rid(s.l.variable_set)
      ]);
      if (!vs) return;
      arr(vs.vs_ui_policies).forEach(p => {
        pols.push(xlPolRow(i, s.origem, p));
        xlActRows(i, s.origem, p).forEach(r => acts.push(r));
      });
      arr(vs.vs_catalog_client_scripts).forEach(c => cscripts.push(xlCsRow(i, s.origem, c)));
    });

    /* Flow Designer e Workflow chegam em listas separadas e com o mesmo formato;
       a coluna "Motor" preserva de qual delas o registro veio — quem sabe
       distinguir é a fonte. */
    F.flows(i).forEach(f => {
      const ex = f.executions || {};
      const ids = [...new Set((String(f.trigger_condition || '').match(/[0-9a-f]{32}/gi) || []))];
      fls.push([
        i.name, i.sys_id, f.name || '(sem nome)', F.motor(i, f), SN(f.active),
        f.status || '', f.trigger_type || '', f.trigger_table || '',
        ids.some(id => F.itemById.has(id)) ? 'Item de catálogo' : 'Tabela inteira',
        ids.indexOf(i.sys_id) >= 0 ? 'Sim' : 'Não',
        f.trigger_condition || '', num(ex.count),
        ex.scope === 'item' ? 'Apenas deste item' : ex.scope === 'table' ? 'Tabela inteira' : '',
        ex.last || '', f.sys_id || ''
      ]);
    });
  });

  const vsetForm = [];
  F.vsets.slice().sort((x, y) => String(x.title || x.internal_name)
    .localeCompare(String(y.title || y.internal_name), 'pt-BR'))
    .forEach(vs => xlFormVset(vs, vsetForm, F.semRegras));

  return arr(F.antes).concat([
    { nome:'Itens',         rows: forma,     cols: F.itensCols || COLS_ITEM, faixa: F.itensFaixa || FAIXA_ITEM },
    { nome:'Variable Sets', rows: vsetForm,
      cols: F.semRegras ? COLS_VSET.slice(0, 15) : COLS_VSET,
      faixa: F.semRegras ? FAIXA_VSET_C : FAIXA_VSET },

    { nome:'Variable Sets por Item', rows: sets, cols:['Item','sys_id do item','Variable set',
        'Nome interno','Ordem no item','Layout','Variáveis','UI policies','Client scripts',
        'Reaproveitamento','sys_id'] },

    { nome:'UI Policies', rows: pols, cols:['Item','sys_id do item','Origem','Descrição','Ordem','Ativa',
        'Roda em','Aplica em','Condição','Ações','sys_id'] },

    { nome:'Ações de UI Policy', rows: acts, cols:['Item','sys_id do item','Origem','UI Policy','Ordem',
        'Variável','Visível','Obrigatório','Read-only','Limpar valor','Valor','sys_id'] },

    { nome:'Client Scripts', rows: cscripts, cols:['Item','sys_id do item','Origem','Script','Tipo',
        'Variável','Ativo','Aplica em','Chama o servidor','O que o script faz','sys_id'] },

    { nome:'Flows', rows: fls, cols:['Item','sys_id do item','Flow','Motor','Ativo','Status',
        'Tipo de gatilho','Tabela do gatilho','Alcance do gatilho','Condição cita este item',
        'Condição do gatilho','Execuções','Escopo da contagem','Última execução','sys_id'] }
  ]).concat(F.abas);
}
