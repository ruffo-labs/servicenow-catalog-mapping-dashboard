(function () {
'use strict';

/* =========================================================
   utilidades
   ========================================================= */
const $  = s => document.querySelector(s);
const ESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
const isTrue = v => v === 'true' || v === true;
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const fmt = n => Number(n).toLocaleString('pt-BR');
const itens = n => fmt(n) + (n === 1 ? ' item' : ' itens');
const arr = v => Array.isArray(v) ? v : [];

/* um "REF" do export é {_display_value, __text} */
const isRef = v => !!v && typeof v === 'object' && ('_display_value' in v || '__text' in v);
const disp  = v => isRef(v) ? (v._display_value || v.__text || '') : (v == null ? '' : String(v));
const rid   = v => isRef(v) ? (v.__text || '') : '';
const has   = v => { if (v == null || v === '') return false; if (typeof v === 'object') return Object.keys(v).length > 0; return true; };

const stripHtml = s => {
  if (!s) return '';
  const d = document.createElement('div');
  d.innerHTML = String(s);
  return (d.textContent || '').replace(/\s+/g, ' ').trim();
};

const understanding = o => (o && typeof o === 'object' && o.script_understanding) ? String(o.script_understanding) : '';

const ICON = {
  chev: '<svg class="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  check:'<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
  warn: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
  lock: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  play: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8z"/></svg>',
  /* grade = service catalog (mesmo símbolo da marca) · etiqueta = categoria */
  svc:  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  tag:  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1-.6-1.4V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.4 7.4a2 2 0 0 1 0 2.8z"/><path d="M7.5 7.5h.01"/></svg>',
  /* linhas empilhadas = variable set que o usuário repete no formulário */
  rows: '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><path d="M7 21h10"/></svg>'
};

/* cores por tipo de componente (ordem categórica fixa e validada) */
const C = {
  vars:'var(--c-var)', vsets:'var(--c-vset)', uip:'var(--c-uip)',
  cs:'var(--c-cs)', flow:'var(--c-flow)', crit:'var(--c-crit)'
};

let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 1900);
}

/* =========================================================
   estado
   ========================================================= */
const S = {
  raw:null, srcName:'',
  items:[], vsets:[], crits:[], flows:[],
  itemById:new Map(), vsetById:new Map(), critById:new Map(), varById:new Map(),
  vsetUsage:new Map(),        // sys_id do vset -> [itens]
  critUsage:new Map(),        // sys_id do criteria -> [itens]
  totals:{},
  view:'overview', tile:null, barOpen:new Set(), cx:'',
  q:'', cat:'', catalog:'', sort:'name',
  restr:'',
  vsSort:'usage', vsType:'',
  flowTable:'', flowExec:'', flowSort:'items',
  page:1, per:12,
  open:new Set(), openSec:new Set(), openSub:new Set()
};

/* =========================================================
   carregamento / indexação
   ========================================================= */
function ingest(text, name) {
  let data;
  try { data = JSON.parse(text); }
  catch (e) { toast('JSON inválido: ' + e.message); return false; }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    toast('Formato inesperado: o JSON precisa ser um objeto com a lista "itens".');
    return false;
  }
  const items = arr(data.itens ?? data.items ?? data.catalog_items);
  if (!items.length) { toast('Não encontrei a lista "itens" no JSON.'); return false; }

  S.raw = data;
  S.srcName = name || 'exportacao.json';
  S.view = 'overview'; S.tile = null; S.barOpen.clear(); S.vsType = '';
  S.flowTable = ''; S.flowExec = ''; S.flowSort = 'items';
  S.page = 1; S.q = ''; S.cat = ''; S.catalog = ''; S.cx = '';
  S.restr = '';
  S.open.clear(); S.openSec.clear(); S.openSub.clear();
  $('#q').value = ''; $('#qClear').classList.add('hide');
  S.items = items;
  S.vsets = arr(data.variable_sets);
  S.crits = arr(data.user_criteria);

  S.itemById = new Map(items.map(i => [i.sys_id, i]));
  S.vsetById = new Map(S.vsets.map(v => [v.sys_id, v]));
  S.critById = new Map(S.crits.map(c => [c.sys_id, c]));

  // índice global de variáveis (item + variable set) para resolver "IO:<sys_id>"
  S.varById = new Map();
  items.forEach(i => arr(i.catalog_variables).forEach(v => S.varById.set(v.sys_id, v)));
  S.vsets.forEach(vs => arr(vs.vs_variables).forEach(v => S.varById.set(v.sys_id, v)));

  // reaproveitamento
  S.vsetUsage = new Map();
  S.critUsage = new Map();
  items.forEach(i => {
    arr(i.catalog_variable_sets).forEach(l => {
      const id = rid(l.variable_set); if (!id) return;
      if (!S.vsetUsage.has(id)) S.vsetUsage.set(id, []);
      S.vsetUsage.get(id).push(i);
    });
    // o mesmo user criteria pode vir vinculado mais de uma vez (registro m2m duplicado):
    // guardamos o item uma única vez por critério
    new Set(arr(i.catalog_not_available_for).map(l => rid(l.user_criteria)).filter(Boolean)).forEach(id => {
      if (!S.critUsage.has(id)) S.critUsage.set(id, []);
      S.critUsage.get(id).push(i);
    });
  });

  items.forEach(prepItem);
  buildFlows();
  S.vsets.forEach(prepVset);
  computeTotals();

  try { localStorage.setItem('cmv:json', text); localStorage.setItem('cmv:name', S.srcName); } catch (e) {}
  return true;
}

/* =========================================================
   COMPLEXIDADE DO ITEM
   Tudo que define a nota está neste bloco — mexa aqui para recalibrar.
   ========================================================= */
const CX = {
  /* O export não traz o código dos scripts, só o "script_understanding".
     A detecção de chamada ao servidor é feita sobre esse texto. */
  ajaxRe: /glideajax|\bajax\b|script include/i,

  pesos: {
    macro:     10,   // por macro/widget embutido no formulário
    ajax:       8,   // por script que chama o servidor
    refDin:     4,   // por reference qualifier com javascript:
    varAcima10: 0.5, // por variável que passa de 10
    policy:     1.5, // por UI policy
    acao:       0.3, // por ação de UI policy
    script:     1.5, // por client script comum
    flowExtra:  2    // por flow além do primeiro
  },

  /* teto de cada sinal, para um único fator não dominar a nota */
  tetos: { macro:20, ajax:24, refDin:12, vars:15, regras:20, scripts:12, flows:10 },

  faixas: { media: 25, alta: 45 },

  /* condições que cravam "Alta" independentemente da soma */
  gatilhos: {
    macro: 1,            // qualquer macro já qualifica
    ajaxProprio: 3,      // 3+ scripts com AJAX do próprio item (ou de set exclusivo)
    formGrande: { vars: 20, acoes: 25 }
  }
};

/* Um variable set usado em quase todos os itens é infraestrutura da plataforma,
   não complexidade deste item. Quanto mais compartilhado, menos ele pesa. */
function shareFactor(vsetId) {
  const n = (S.vsetUsage.get(vsetId) || []).length || 1;
  if (n <= 1) return 1;
  const pct = n / Math.max(1, S.items.length);
  return pct > 0.6 ? 0.1 : pct > 0.25 ? 0.25 : 0.5;
}

const isMacroVar = v => !!(isRef(v.macro) || isRef(v.sp_widget));
const isDynRef   = v => String(v.reference_qual || '').includes('javascript');
const isAjax     = s => CX.ajaxRe.test(understanding(s.script));
const r1 = n => Math.round(n * 10) / 10;

function complexity(i) {
  const sets = arr(i.catalog_variable_sets)
    .map(l => ({ vs: S.vsetById.get(rid(l.variable_set)), f: shareFactor(rid(l.variable_set)) }))
    .filter(x => x.vs);
  const ownV = arr(i.catalog_variables);
  const ownP = arr(i.catalog_ui_policies);
  const ownC = arr(i.catalog_client_script);
  const ownA = ownP.flatMap(p => arr(p.ui_policy_actions));
  const inh = fn => sets.reduce((a, s) => a + fn(s.vs) * s.f, 0);   // herdado, já ponderado
  const raw = fn => sets.reduce((a, s) => a + fn(s.vs), 0);          // herdado, sem peso

  const P = CX.pesos, T = CX.tetos;
  const cap = (v, t) => Math.min(v, t);

  // macro conta cheio venha de onde vier — é código arbitrário dentro do formulário
  const macroOwn = ownV.filter(isMacroVar).length;
  const macroAll = macroOwn + raw(vs => arr(vs.vs_variables).filter(isMacroVar).length);

  // ajax "próprio" = do item ou de um variable set exclusivo dele
  const ajaxOwn = ownC.filter(isAjax).length
    + sets.filter(s => s.f === 1).reduce((a, s) => a + arr(s.vs.vs_catalog_client_scripts).filter(isAjax).length, 0);
  const ajaxEf  = ownC.filter(isAjax).length + inh(vs => arr(vs.vs_catalog_client_scripts).filter(isAjax).length);
  const ajaxInh = raw(vs => arr(vs.vs_catalog_client_scripts).filter(isAjax).length);

  const refOwn = ownV.filter(isDynRef).length;
  const refEf  = refOwn + inh(vs => arr(vs.vs_variables).filter(isDynRef).length);
  const refInh = raw(vs => arr(vs.vs_variables).filter(isDynRef).length);

  const varsEf  = ownV.length + inh(vs => arr(vs.vs_variables).length);
  const varsInh = raw(vs => arr(vs.vs_variables).length);

  const uipEf  = ownP.length + inh(vs => arr(vs.vs_ui_policies).length);
  const actEf  = ownA.length + inh(vs => arr(vs.vs_ui_policies).flatMap(p => arr(p.ui_policy_actions)).length);
  const uipInh = raw(vs => arr(vs.vs_ui_policies).length);

  const csOwn  = ownC.filter(s => !isAjax(s)).length;
  const csEf   = csOwn + inh(vs => arr(vs.vs_catalog_client_scripts).filter(s => !isAjax(s)).length);
  const csInh  = raw(vs => arr(vs.vs_catalog_client_scripts).filter(s => !isAjax(s)).length);

  const flows = flowsOf(i).length;

  const parts = [
    { key:'macro', label:'Macros / widgets embutidos', own:macroOwn, inh:macroAll - macroOwn,
      ef:macroAll, pts:cap(macroAll * P.macro, T.macro),
      note:'Widget ou macro roda código próprio dentro do formulário.' },

    { key:'ajax', label:'Scripts que chamam o servidor', own:ownC.filter(isAjax).length, inh:ajaxInh,
      ef:r1(ajaxEf), pts:cap(ajaxEf * P.ajax, T.ajax),
      note:'GlideAjax ou Script Include — ida ao servidor no meio do preenchimento.' },

    { key:'ref', label:'Reference qualifiers dinâmicos', own:refOwn, inh:refInh,
      ef:r1(refEf), pts:cap(refEf * P.refDin, T.refDin),
      note:'Filtro de referência escrito em javascript:, avaliado a cada abertura.' },

    { key:'vars', label:'Tamanho do formulário', own:ownV.length, inh:varsInh,
      ef:Math.round(varsEf), pts:cap(Math.max(0, varsEf - 10) * P.varAcima10, T.vars),
      note:'As 10 primeiras variáveis não pontuam; a partir daí cada uma soma.' },

    { key:'regras', label:'Regras de tela (policies e ações)', own:ownP.length, inh:uipInh,
      ef:r1(uipEf), pts:cap(uipEf * P.policy + actEf * P.acao, T.regras),
      note:`${Math.round(actEf)} ações de policy no efetivo.` },

    { key:'scripts', label:'Client scripts comuns', own:csOwn, inh:csInh,
      ef:r1(csEf), pts:cap(csEf * P.script, T.scripts),
      note:'Scripts sem chamada ao servidor.' },

    { key:'flows', label:'Flows acionados além do primeiro', own:flows, inh:0,
      ef:flows, pts:cap(Math.max(0, flows - 1) * P.flowExtra, T.flows),
      note:'Vários flows no mesmo registro significam ordem de execução a controlar.' }
  ].map(p => Object.assign(p, { pts: Math.round(p.pts * 10) / 10 }));

  const score = Math.round(parts.reduce((a, p) => a + p.pts, 0));

  const triggers = [];
  if (macroAll >= CX.gatilhos.macro)
    triggers.push(`${macroAll} macro/widget no formulário`);
  if (ajaxOwn >= CX.gatilhos.ajaxProprio)
    triggers.push(`${ajaxOwn} scripts próprios chamando o servidor`);
  if (varsEf >= CX.gatilhos.formGrande.vars && actEf >= CX.gatilhos.formGrande.acoes)
    triggers.push(`formulário de ${Math.round(varsEf)} variáveis com ${Math.round(actEf)} ações de policy`);

  const level = triggers.length ? 'Alta'
    : score >= CX.faixas.alta ? 'Alta'
    : score >= CX.faixas.media ? 'Média' : 'Baixa';

  return { score, level, parts, triggers, ajaxOwn, macroAll };
}

/* pré-cálculo por item: contagens + blob de busca */
function prepItem(i) {
  const vsets = arr(i.catalog_variable_sets).map(l => S.vsetById.get(rid(l.variable_set))).filter(Boolean);
  const flows = arr(i.triggered_flow_designers);
  const critLinks = arr(i.catalog_not_available_for);
  const critIds = [...new Set(critLinks.map(l => rid(l.user_criteria)).filter(Boolean))];
  i._ = {
    vsets,
    critIds,
    critDup: critLinks.length - critIds.length,   // vínculos repetidos para o mesmo critério
    n: {
      vars:  arr(i.catalog_variables).length,
      vsets: arr(i.catalog_variable_sets).length,
      uip:   arr(i.catalog_ui_policies).length,
      cs:    arr(i.catalog_client_script).length,
      flow:  flows.length,
      crit:  critIds.length
    },
    execs: flows.reduce((a, f) => a + num(f.executions && f.executions.count), 0),
    cat: disp(i.category), catalog: disp(i.sc_catalogs),
    // sc_catalogs é campo de lista: um item pode estar em mais de um service catalog
    catalogs: disp(i.sc_catalogs).split(',').map(s => s.trim()).filter(Boolean),
    desc: stripHtml(i.short_description || i.description)
  };
  i._.total = i._.n.vars + i._.n.uip + i._.n.cs + i._.n.flow;
  i._.cx = complexity(i);

  const bag = [
    i.name, i.sys_name, i._.cat, i._.catalog, i._.desc, i.table_name, i.sys_id,
    understanding(i.script)
  ];
  const where = new Set();
  arr(i.catalog_variables).forEach(v => { bag.push(v.name, v.question_text); where.add('variáveis'); });
  vsets.forEach(vs => {
    bag.push(vs.title, vs.internal_name);
    arr(vs.vs_variables).forEach(v => bag.push(v.name, v.question_text));
  });
  arr(i.catalog_ui_policies).forEach(p => bag.push(p.short_description, p.catalog_conditions_label));
  arr(i.catalog_client_script).forEach(c => bag.push(c.name, understanding(c.script)));
  flowsOf(i).forEach(f => bag.push(f.name, f.trigger_table));
  arr(i.catalog_not_available_for).forEach(l => bag.push(disp(l.user_criteria)));

  i._.blob = bag.filter(Boolean).join('  ').toLowerCase();
  i._.fields = {
    nome: [i.name, i.sys_name].filter(Boolean).join(' ').toLowerCase(),
    'variáveis': arr(i.catalog_variables).concat(vsets.flatMap(v => arr(v.vs_variables)))
                   .map(v => (v.name || '') + ' ' + (v.question_text || '')).join(' ').toLowerCase(),
    'variable sets': vsets.map(v => (v.title || '') + ' ' + (v.internal_name || '')).join(' ').toLowerCase(),
    'ui policies': arr(i.catalog_ui_policies).map(p => p.short_description || '').join(' ').toLowerCase(),
    'client scripts': arr(i.catalog_client_script).map(c => (c.name || '') + ' ' + understanding(c.script)).join(' ').toLowerCase(),
    flows: flowsOf(i).map(f => f.name || '').join(' ').toLowerCase()
  };
  void where;
}

function flowsOf(i) { return arr(i.triggered_flow_designers).concat(arr(i.triggered_workflows)); }

/* O mesmo flow aparece uma vez por item que o dispara. Aqui ele vira um registro
   só, guardando de quais itens veio.

   Atenção à contagem: o export mede execuções ora com escopo "item" (só as
   daquele item), ora com escopo "table" (todas da tabela). O mesmo flow pode
   então chegar com números diferentes conforme o item. Guardamos o maior como
   total do flow e preservamos a medição de cada item, para a divergência ficar
   visível em vez de virar um número escolhido a esmo. */
function buildFlows() {
  const byId = new Map();
  S.items.forEach(i => flowsOf(i).forEach(f => {
    if (!byId.has(f.sys_id)) byId.set(f.sys_id, Object.assign({}, f, { _: { rows: [] } }));
    const ex = f.executions || {};
    byId.get(f.sys_id)._.rows.push({
      item: i,
      count: num(ex.count),
      scope: ex.scope || '',
      last: ex.last || '',
      sample: ex.sample_size || ''
    });
  }));

  S.flows = [...byId.values()];
  S.flows.forEach(f => {
    const rows = f._.rows;
    const scopes = new Set(rows.map(r => r.scope).filter(Boolean));
    const counts = new Set(rows.map(r => r.count));
    f._.items = rows.map(r => r.item);
    f._.execs = Math.max(...rows.map(r => r.count));
    f._.last = rows.map(r => r.last).filter(Boolean).sort().pop() || '';
    // só sinaliza quando a mistura de escopos de fato produz números diferentes
    f._.scopeMix = scopes.size > 1 && counts.size > 1;
    f._.blob = [f.name, f.trigger_table, f.trigger_type, f.status, f.sys_id]
      .concat(f._.items.map(o => o.name))
      .filter(Boolean).join(' ').toLowerCase();
  });
}

function prepVset(vs) {
  const users = S.vsetUsage.get(vs.sys_id) || [];
  vs._ = {
    users,
    n: { vars: arr(vs.vs_variables).length, uip: arr(vs.vs_ui_policies).length, cs: arr(vs.vs_catalog_client_scripts).length },
    blob: [vs.title, vs.internal_name, vs.description]
            .concat(arr(vs.vs_variables).map(v => v.name + ' ' + (v.question_text || '')))
            .concat(users.map(u => u.name))
            .filter(Boolean).join(' ').toLowerCase()
  };
}

function computeTotals() {
  const it = S.items;
  const sum = k => it.reduce((a, i) => a + i._.n[k], 0);
  const flows = it.flatMap(flowsOf);
  S.totals = {
    items: it.length,
    cats: new Set(it.map(i => i._.cat).filter(Boolean)).size,
    catalogs: new Set(it.flatMap(i => i._.catalogs)).size,
    vars: sum('vars'),
    vsVars: S.vsets.reduce((a, v) => a + v._.n.vars, 0),
    vsets: S.vsets.length,
    vsetsShared: S.vsets.filter(v => v._.users.length > 1).length,
    uip: sum('uip'),
    vsUip: S.vsets.reduce((a, v) => a + v._.n.uip, 0),
    cs: sum('cs'),
    vsCs: S.vsets.reduce((a, v) => a + v._.n.cs, 0),
    flows: flows.length,
    flowsLive: flows.filter(f => num(f.executions && f.executions.count) > 0).length,
    execs: flows.reduce((a, f) => a + num(f.executions && f.executions.count), 0),
    crits: S.crits.length,
    critLinks: it.reduce((a, i) => a + i._.n.crit, 0),
    critDupes: it.reduce((a, i) => a + i._.critDup, 0),
    itemsRestr: it.filter(i => i._.n.crit > 0).length
  };
}

/* =========================================================
   condições codificadas do ServiceNow -> legível
   ========================================================= */
const OPS = [
  ['ISNOTEMPTY', 'não está vazio', 0], ['ISEMPTY', 'está vazio', 0],
  ['ANYTHING', 'qualquer valor', 0],   ['VALCHANGES', 'mudou de valor', 0],
  ['CHANGESFROM', 'mudou de', 1],      ['CHANGESTO', 'mudou para', 1],
  ['CHANGES', 'mudou', 0],
  ['NOT IN', 'não está em', 1],        ['NOT LIKE', 'não contém', 1],
  ['STARTSWITH', 'começa com', 1],     ['ENDSWITH', 'termina com', 1],
  ['LIKE', 'contém', 1],               ['IN', 'está em', 1],
  ['!=', '≠', 1], ['>=', '≥', 1], ['<=', '≤', 1],
  ['=', '=', 1], ['>', '>', 1], ['<', '<', 1]
];

function splitOp(tok) {
  let best = null;
  for (const [sym, label, arity] of OPS) {
    const i = tok.indexOf(sym);
    if (i <= 0) continue;
    if (!best || i < best.i || (i === best.i && sym.length > best.sym.length)) best = { i, sym, label, arity };
  }
  if (!best) return { field: tok, op: '', value: '' };
  return { field: tok.slice(0, best.i), op: best.label, value: tok.slice(best.i + best.sym.length), arity: best.arity };
}

function parseCond(str) {
  if (!str) return [];
  const out = [];
  for (let p of String(str).trim().split('^')) {
    p = p.trim();
    if (!p || p === 'EQ' || p === 'NQ') continue;
    let join = 'and';
    if (/^OR[^\s]/.test(p)) { join = 'or'; p = p.slice(2); }
    out.push(Object.assign({ join }, splitOp(p)));
  }
  return out;
}

const HEX32 = /^[0-9a-f]{32}$/i;

/* resolve um sys_id para algo legível, em qualquer entidade conhecida */
function resolveId(id) {
  if (!HEX32.test(id)) return null;
  const it = S.itemById.get(id);          if (it) return { label: it.name, kind: 'item' };
  const v  = S.varById.get(id);           if (v)  return { label: v.name || v.question_text, kind: 'var' };
  const vs = S.vsetById.get(id);          if (vs) return { label: vs.title, kind: 'vset' };
  const uc = S.critById.get(id);          if (uc) return { label: uc.name, kind: 'crit' };
  return null;
}

function fieldLabel(f) {
  let name = f.replace(/^IO:/, '');
  const r = resolveId(name);
  if (r) return r.label;
  return name;
}

function valueLabel(v) {
  if (v === '') return '';
  return v.split(',').map(part => {
    const r = resolveId(part.trim());
    return r ? r.label : part;
  }).join(', ');
}

function condHtml(raw, label) {
  const parts = parseCond(label || raw);
  if (!parts.length) return '';
  return '<div class="cond">' + parts.map((p, n) => {
    const j = n === 0 ? '' : `<span class="j ${p.join === 'or' ? 'or' : ''}">${p.join === 'or' ? 'OU' : 'E'}</span>`;
    const val = p.arity ? `<span class="v">${esc(valueLabel(p.value)) || '<span class="ign">(vazio)</span>'}</span>` : '';
    return `${j}<span class="f">${esc(fieldLabel(p.field))}</span><span class="o">${esc(p.op)}</span>${val}`;
  }).join('') + '</div>';
}

function condBlock(title, raw, label) {
  const inner = condHtml(raw, label);
  if (!inner) return '';
  return `<div class="cond-wrap"><div class="cl">${esc(title)}</div>${inner}</div>`;
}

/* =========================================================
   visão geral: hero + tiles + barras
   ========================================================= */
/* cada barra é clicável: abre a lista de itens que compõem aquele valor.
   rows: {label, value, unit, items[], muted} — "Outras" agrega o resto. */
function barChart(title, cap, rows, topN) {
  if (!rows.length) return '';
  rows = rows.slice().sort((a, b) => b.value - a.value);
  if (topN && rows.length > topN) {
    const rest = rows.slice(topN);
    rows = rows.slice(0, topN);
    rows.push({
      label: 'Outras (' + rest.length + ')',
      value: rest.reduce((a, r) => a + r.value, 0),
      items: rest.flatMap(r => r.items || []),
      muted: true
    });
  }
  const max = Math.max(1, ...rows.map(r => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0);
  const bars = rows.map((r, n) => {
    const pct = (r.value / max) * 100;
    const share = total ? Math.round((r.value / total) * 100) : 0;
    const key = title + '#' + n;
    const open = S.barOpen.has(key);
    return `<button class="bar-row" data-act="bar" data-key="${esc(key)}" aria-expanded="${open}">
      ${ICON.chev}
      <div class="cat" title="${esc(r.label)}">${esc(r.label)}</div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${pct.toFixed(1)}%${r.muted ? ';background:#1c5cab' : ''}"></div>
        <span class="bar-val">${fmt(r.value)}</span>
      </div>
      <div class="tip">${esc(r.label)} — <b>${fmt(r.value)}</b> ${esc(r.unit || '')} (${share}%)</div>
    </button>`
    + (open ? `<div class="bar-detail">${itemPills(r.items || [])}</div>` : '');
  }).join('');
  return `<div class="chart"><h3>${esc(title)}</h3><p class="cap">${esc(cap)}</p><div class="bars">${bars}</div></div>`;
}

const TILES = [
  { k: 'vars',  c: C.vars,  lbl: 'Variáveis do item',    val: T => T.vars,      sub: T => '+' + fmt(T.vsVars) + ' em variable sets' },
  { k: 'vsets', c: C.vsets, lbl: 'Variable Sets',        val: T => T.vsets,     sub: T => fmt(T.vsetsShared) + ' reaproveitados' },
  { k: 'uip',   c: C.uip,   lbl: 'UI Policies',          val: T => T.uip,       sub: T => '+' + fmt(T.vsUip) + ' em variable sets' },
  { k: 'cs',    c: C.cs,    lbl: 'Client Scripts',       val: T => T.cs,        sub: T => '+' + fmt(T.vsCs) + ' em variable sets' },
  { k: 'flow',  c: C.flow,  lbl: 'Flows acionados',      val: T => T.flows,     sub: T => fmt(T.flowsLive) + ' com execução' },
  { k: 'crit',  c: C.crit,  lbl: 'Restrições de acesso', val: T => T.critLinks,
    sub: T => fmt(T.itemsRestr) + ' itens restritos' + (T.critDupes ? ' · ' + fmt(T.critDupes) + ' vínculos duplicados' : '') }
];

const CARET = '<svg class="caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

function renderOverview() {
  const T = S.totals;
  const tiles = TILES.map(t => `<button class="tile" style="--tc:${t.c}" data-act="tile" data-k="${t.k}"
      aria-pressed="${S.tile === t.k}" title="Ver onde isso aparece">
      ${CARET}
      <div class="lbl"><span class="dot"></span>${esc(t.lbl)}</div>
      <div class="val">${fmt(t.val(T))}</div>
      <div class="sub">${esc(t.sub(T))}</div>
    </button>`).join('');

  const byCat = new Map();
  S.items.forEach(i => {
    const k = i._.cat || '(sem categoria)';
    if (!byCat.has(k)) byCat.set(k, []);
    byCat.get(k).push(i);
  });
  const catChart = barChart('Itens por categoria',
    'Distribuição dos ' + fmt(T.items) + ' itens analisados. Clique numa barra para ver quais são.',
    [...byCat].map(([label, items]) => ({ label, value: items.length, items, unit: 'itens' })), 8);

  const shared = S.vsets.filter(v => v._.users.length > 1)
    .map(v => ({ label: v.title || v.internal_name, value: v._.users.length, items: v._.users, unit: 'itens' }));
  const sharedChart = shared.length
    ? barChart('Variable Sets mais reaproveitados',
        'Em quantos itens cada conjunto de variáveis aparece. Clique numa barra para ver em quais.', shared, 8)
    : '';

  $('#overview').innerHTML = `
    <div class="ov-head"><h2>Visão geral</h2></div>
    <div class="ov-grid">
      <div class="hero">
        <div class="lbl">Itens de catálogo analisados</div>
        <div class="val">${fmt(T.items)}</div>
        <div class="meta"><b>${fmt(T.cats)}</b> categorias &middot; <b>${fmt(T.catalogs)}</b> catálogo(s)<br>
          <b>${fmt(T.execs)}</b> execuções de flow observadas</div>
      </div>
      ${catChart}
    </div>
    <div class="tiles">${tiles}</div>
    ${S.tile ? tileDetail(S.tile) : ''}
    ${sharedChart ? '<div style="margin-top:14px">' + sharedChart + '</div>' : ''}`;
}

/* =========================================================
   detalhamento da visão geral (informativo)
   ========================================================= */
function itemPills(items) {
  if (!items || !items.length) return '<span class="ign">—</span>';
  return items.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map(o => `<button class="pill" data-act="goto" data-id="${esc(o.sys_id)}" title="Abrir este item na aba Itens">${esc(o.name)}</button>`)
    .join('');
}

function textPills(list) {
  if (!list || !list.length) return '<span class="ign">—</span>';
  return list.map(t => `<span class="pill">${esc(t)}</span>`).join('');
}

function drow(label, n, pills, sub) {
  return `<div class="drow">
    <div class="dlabel">${esc(label)}<span class="dn">${fmt(n)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    <div class="dpills">${pills}</div>
  </div>`;
}

const byOrder = (a, b) => num(a.order) - num(b.order);

function tileDetail(kind) {
  const T = S.totals;
  let title = '', hint = '', rows = '';

  if (kind === 'vars') {
    title = 'Variáveis criadas direto no item';
    hint = `${fmt(T.vars)} variáveis próprias. As outras ${fmt(T.vsVars)} vêm de variable sets — veja no bloco ao lado.`;
    const withVars = S.items.filter(i => i._.n.vars);
    rows = withVars.length
      ? withVars.map(i => drow(i.name, i._.n.vars,
          textPills(arr(i.catalog_variables).slice().sort(byOrder).map(v => v.name)), i._.cat)).join('')
      : '';
  }

  else if (kind === 'vsets') {
    title = 'Variable Sets e em quais itens aparecem';
    hint = `${fmt(T.vsets)} conjuntos, ${fmt(T.vsetsShared)} deles usados por mais de um item.`;
    rows = S.vsets.slice()
      .sort((a, b) => b._.users.length - a._.users.length || (a.title || '').localeCompare(b.title || '', 'pt-BR'))
      .map(vs => drow(vs.title || vs.internal_name, vs._.users.length, itemPills(vs._.users),
        `${vs._.n.vars} variáveis · ${vs._.n.uip} policies · ${vs._.n.cs} scripts`)).join('');
  }

  else if (kind === 'uip' || kind === 'cs') {
    const isP = kind === 'uip';
    title = isP ? 'UI Policies por item' : 'Client Scripts por item';
    hint = isP
      ? `${fmt(T.uip)} policies definidas no item. Outras ${fmt(T.vsUip)} vêm dos variable sets.`
      : `${fmt(T.cs)} scripts definidos no item. Outros ${fmt(T.vsCs)} vêm dos variable sets.`;
    const key = isP ? 'catalog_ui_policies' : 'catalog_client_script';
    const withIt = S.items.filter(i => arr(i[key]).length);
    rows = withIt.map(i => drow(i.name, arr(i[key]).length,
      textPills(arr(i[key]).map(x => (isP ? (x.short_description || '(sem descrição)') : (x.name || '(sem nome)'))
        + (isTrue(x.active) ? '' : ' — inativo'))), i._.cat)).join('');
  }

  else if (kind === 'flow') {
    title = 'Flows e os itens que os disparam';
    const map = new Map();
    S.items.forEach(i => flowsOf(i).forEach(f => {
      if (!map.has(f.sys_id)) map.set(f.sys_id, { f, items: [] });
      map.get(f.sys_id).items.push(i);
    }));
    hint = `${fmt(T.flows)} vínculos item↔flow, ${fmt(map.size)} flows distintos. ${fmt(T.flowsLive)} com execução na amostra.`;
    rows = [...map.values()]
      .sort((a, b) => b.items.length - a.items.length || a.f.name.localeCompare(b.f.name, 'pt-BR'))
      .map(({ f, items }) => drow(f.name || '(sem nome)', items.length, itemPills(items),
        `${f.trigger_type || '—'} ${f.trigger_table || ''} · ${fmt(num(f.executions && f.executions.count))} execuções`)).join('');
  }

  else if (kind === 'crit') {
    title = 'User Criteria e os itens que eles bloqueiam';
    hint = `${fmt(T.critLinks)} bloqueios efetivos sobre ${fmt(T.itemsRestr)} itens.`
      + (T.critDupes ? ` Atenção: há ${fmt(T.critDupes)} registro(s) de vínculo repetindo um critério que o item já tem — contados uma vez só aqui.` : '');
    const used = S.crits.filter(c => (S.critUsage.get(c.sys_id) || []).length);
    rows = used.map(uc => {
      const users = S.critUsage.get(uc.sys_id) || [];
      return drow(uc.name, users.length, itemPills(users),
        `${isTrue(uc.advanced) ? 'script avançado' : 'condições'} · ${isTrue(uc.active) ? 'ativo' : 'inativo'}`);
    }).join('');
  }

  return `<div class="detail">
    <div class="detail-head">
      <div class="t">${esc(title)}<small>${esc(hint)}</small></div>
      <button class="x" data-act="tile" data-k="${esc(kind)}" title="Fechar">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <div class="detail-body">${rows || '<div class="drow"><div class="dlabel"><span class="ign">Nada para listar.</span></div><div></div></div>'}</div>
  </div>`;
}

/* =========================================================
   filtros
   ========================================================= */
function opts(list, cur, anyLabel) {
  return `<option value="">${esc(anyLabel)}</option>` +
    list.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');
}

/* as categorias dependem do service catalog escolhido */
function catsDisponiveis() {
  const base = S.catalog ? S.items.filter(i => i._.catalogs.includes(S.catalog)) : S.items;
  return [...new Set(base.map(i => i._.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/* trocar de catálogo pode tirar a categoria atual da lista — aí ela é descartada,
   senão o seletor mostraria "Todas" enquanto ainda filtra por algo invisível */
function syncCategoria() {
  if (S.cat && !catsDisponiveis().includes(S.cat)) S.cat = '';
}

let fsig = '';
function renderFilters(shown, totalN) {
  const el = $('#filters');
  if (S.view === 'crit') { el.classList.add('hide'); fsig = ''; return; }
  el.classList.remove('hide');

  const unit = S.view === 'itens' ? 'itens' : S.view === 'flows' ? 'flows' : 'variable sets';
  const label = `${fmt(shown)} de ${fmt(totalN)} ${unit}`;

  // só reconstrói a barra quando algum controle muda; senão atualiza o contador
  const sig = [S.view, S.cat, S.catalog, S.cx, S.restr, S.sort, S.vsSort, S.vsType, S.flowTable, S.flowExec, S.flowSort, S.per, S.open.size > 0].join('|');
  if (sig === fsig) {
    const c = el.querySelector('.count');
    if (c) c.textContent = label;
    return;
  }
  fsig = sig;

  const perSel = `<select class="sel" data-f="per">${[12, 24, 48, 96].map(n =>
      `<option value="${n}"${S.per === n ? ' selected' : ''}>${n} por página</option>`).join('')}
      <option value="9999"${S.per === 9999 ? ' selected' : ''}>Todos</option></select>`;

  if (S.view === 'itens') {
    const cats = catsDisponiveis();
    const cgs  = [...new Set(S.items.flatMap(i => i._.catalogs))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    el.innerHTML = `
      <select class="sel" data-f="catalog">${opts(cgs, S.catalog, 'Todos os service catalogs')}</select>
      <select class="sel" data-f="cat">${opts(cats, S.cat, `Todas as categorias (${cats.length})`)}</select>
      <select class="sel" data-f="cx">
        <option value="">Todas as complexidades</option>
        ${['Alta', 'Média', 'Baixa'].map(l =>
          `<option value="${l}"${S.cx === l ? ' selected' : ''}>Complexidade ${l}</option>`).join('')}
      </select>
      <select class="sel" data-f="restr">
        <option value="">Com e sem restrição</option>
        <option value="com"${S.restr === 'com' ? ' selected' : ''}>Só com restrição de acesso</option>
        <option value="sem"${S.restr === 'sem' ? ' selected' : ''}>Só sem restrição de acesso</option>
      </select>
      <select class="sel" data-f="sort">
        <option value="name"${S.sort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
        <option value="cx"${S.sort === 'cx' ? ' selected' : ''}>Mais complexos</option>
        <option value="cat"${S.sort === 'cat' ? ' selected' : ''}>Categoria</option>
        <option value="complex"${S.sort === 'complex' ? ' selected' : ''}>Mais componentes</option>
        <option value="flows"${S.sort === 'flows' ? ' selected' : ''}>Mais flows</option>
        <option value="execs"${S.sort === 'execs' ? ' selected' : ''}>Mais execuções</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      <button class="btn sm" data-f="expandAll">${S.open.size ? 'Recolher tudo' : 'Expandir tudo'}</button>
      ${perSel}`;
  } else if (S.view === 'flows') {
    const tabelas = [...new Set(S.flows.map(f => f.trigger_table).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
    el.innerHTML = `
      <select class="sel" data-f="flowTable">${opts(tabelas, S.flowTable, 'Todas as tabelas de gatilho')}</select>
      <select class="sel" data-f="flowExec">
        <option value="">Com e sem execução</option>
        <option value="com"${S.flowExec === 'com' ? ' selected' : ''}>Só com execução</option>
        <option value="sem"${S.flowExec === 'sem' ? ' selected' : ''}>Só sem execução</option>
      </select>
      <select class="sel" data-f="flowSort">
        <option value="items"${S.flowSort === 'items' ? ' selected' : ''}>Mais itens atendidos</option>
        <option value="execs"${S.flowSort === 'execs' ? ' selected' : ''}>Mais execuções</option>
        <option value="name"${S.flowSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  } else {
    el.innerHTML = `
      <select class="sel" data-f="vsType">
        <option value="">Multi-linha e linha única</option>
        <option value="multi"${S.vsType === 'multi' ? ' selected' : ''}>Só multi-linha</option>
        <option value="single"${S.vsType === 'single' ? ' selected' : ''}>Só linha única</option>
      </select>
      <select class="sel" data-f="vsSort">
        <option value="usage"${S.vsSort === 'usage' ? ' selected' : ''}>Mais reaproveitados</option>
        <option value="name"${S.vsSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
        <option value="vars"${S.vsSort === 'vars' ? ' selected' : ''}>Mais variáveis</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  }
}

/* =========================================================
   blocos reutilizáveis
   ========================================================= */
function kv(pairs) {
  const cells = pairs.filter(p => p && p[1] !== '' && p[1] != null)
    .map(([k, v, mono]) => `<div><div class="k">${esc(k)}</div><div class="v${mono ? ' mono' : ''}">${v}</div></div>`).join('');
  return cells ? `<div class="kv">${cells}</div>` : '';
}

function note(title, body) {
  if (!body) return '';
  return `<div class="note"><div class="t">${esc(title)}</div>${esc(body)}</div>`;
}

function sysid(id) {
  return `<span class="sysid" data-act="copy" data-val="${esc(id)}" title="Clique para copiar">${esc(id)}</span>`;
}

function emptySec(msg) { return `<div class="empty-sec">${esc(msg)}</div>`; }

function subCard(key, head, small, right, body) {
  const open = S.openSub.has(key);
  return `<div class="sub-card${open ? ' open' : ''}">
    <button class="sub-head" data-act="toggle-sub" data-key="${esc(key)}">
      ${ICON.chev}
      <span class="t">${head}${small ? `<small>${small}</small>` : ''}</span>
      ${right || ''}
    </button>
    ${open ? `<div class="sub-body">${body}</div>` : ''}
  </div>`;
}

/* descarta o estado de expansão de tudo que vive dentro de um card:
   as chaves de seção e de sub-card começam sempre pelo id do card */
function collapseInside(cardId) {
  [...S.openSec].forEach(k => { if (k.startsWith(cardId)) S.openSec.delete(k); });
  [...S.openSub].forEach(k => { if (k.startsWith(cardId)) S.openSub.delete(k); });
}

function section(id, key, color, label, count, body) {
  const k = id + ':' + key;
  const open = S.openSec.has(k);
  return `<div class="sec${open ? ' open' : ''}">
    <button class="sec-head" data-act="toggle-sec" data-key="${esc(k)}">
      ${ICON.chev}<span class="dot" style="--sc:${color}"></span>${esc(label)}
      <span class="sp"></span>${count == null ? '' : `<span class="n">${fmt(count)}</span>`}
    </button>
    ${open ? `<div class="sec-body">${body}</div>` : ''}
  </div>`;
}

/* ---------- variáveis ---------- */
function varFlags(v) {
  const f = [];
  if (isTrue(v.mandatory))    f.push('<span class="flag req">obrigatório</span>');
  if (isTrue(v.hidden))       f.push('<span class="flag hid">oculto</span>');
  if (isTrue(v.read_only))    f.push('<span class="flag ro">read-only</span>');
  if (isTrue(v.map_to_field)) f.push('<span class="flag map">map to field</span>');
  if (!isTrue(v.active))      f.push('<span class="flag off">inativo</span>');
  return f.join('') || '<span class="ign">—</span>';
}

function varDetail(v) {
  const d = [];
  if (has(v.reference))       d.push('tabela: <b>' + esc(v.reference) + '</b>');
  if (has(v.reference_qual))  d.push('filtro: <code class="clamp" title="' + esc(v.reference_qual) + '">' + esc(v.reference_qual) + '</code>');
  if (has(v.default_value))   d.push('padrão: <b>' + esc(v.default_value) + '</b>');
  if (has(v.lookup_table))    d.push('lookup: <b>' + esc(v.lookup_table) + '</b>');
  if (isRef(v.macro))         d.push('macro: <b>' + esc(disp(v.macro)) + '</b>');
  if (isRef(v.sp_widget))     d.push('widget: <b>' + esc(disp(v.sp_widget)) + '</b>');
  const ch = arr(v.question_choices).filter(c => !isTrue(c.inactive))
    .sort((a, b) => num(a.order) - num(b.order));
  if (ch.length) d.push('opções: ' + ch.map(c => `<span class="flag off">${esc(c.text)}</span>`).join(''));
  return d.length ? d.join('<br>') : '<span class="ign">—</span>';
}

function varsTable(vars) {
  if (!vars.length) return emptySec('Nenhuma variável própria — este item usa apenas variable sets.');
  const rows = vars.slice().sort((a, b) => num(a.order) - num(b.order)).map(v => `<tr>
      <td class="num">${esc(v.order)}</td>
      <td class="mono">${esc(v.name)}</td>
      <td>${esc(v.question_text || '—')}</td>
      <td>${esc(v.type_label || v.type)}</td>
      <td>${varFlags(v)}</td>
      <td>${varDetail(v)}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>#</th><th>Variável</th><th>Pergunta</th><th>Tipo</th><th>Atributos</th><th>Detalhes</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

/* ---------- ui policies ---------- */
function triState(v) {
  if (isTrue(v)) return '<span class="yes">Sim</span>';
  if (v === 'false') return '<span class="no">Não</span>';
  return '<span class="ign">—</span>';
}

function policyActions(list) {
  if (!list.length) return emptySec('Sem ações configuradas.');
  const rows = list.slice().sort((a, b) => num(a.order) - num(b.order)).map(a => `<tr>
      <td class="mono">${esc(a.variable || a.sys_name || '—')}</td>
      <td>${triState(a.visible)}</td>
      <td>${triState(a.mandatory)}</td>
      <td>${triState(a.disabled)}</td>
      <td>${isTrue(a.cleared) ? '<span class="yes">Sim</span>' : '<span class="ign">—</span>'}</td>
      <td>${has(a.value) ? esc(a.value) : '<span class="ign">—</span>'}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>Variável</th><th>Visível</th><th>Obrigatório</th><th>Read-only</th><th>Limpar</th><th>Valor</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function policyScopes(p) {
  const s = [];
  if (isTrue(p.applies_catalog))       s.push('catálogo');
  if (isTrue(p.applies_req_item))      s.push('RITM');
  if (isTrue(p.applies_sc_task))       s.push('task');
  if (isTrue(p.applies_target_record)) s.push('registro destino');
  return s.join(' / ') || '—';
}

function policiesList(list, scope) {
  if (!list.length) return emptySec('Nenhuma UI Policy.');
  return list.slice().sort((a, b) => num(a.order) - num(b.order)).map(p => {
    const acts = arr(p.ui_policy_actions);
    const small = `ordem ${esc(p.order)} &middot; ${isTrue(p.on_load) ? 'roda no carregamento' : 'roda na mudança'} &middot; aplica em: ${esc(policyScopes(p))}`
      + (!isTrue(p.active) ? ' &middot; <span class="flag off">inativa</span>' : '');
    const right = `<span class="badge" style="--bc:${C.uip}"><span class="dot"></span><b>${acts.length}</b> ações</span>`;
    const body = (p.catalog_conditions || p.catalog_conditions_label
        ? condBlock('Condição', p.catalog_conditions, p.catalog_conditions_label)
        : emptySec('Sem condição — a policy vale sempre.'))
      + policyActions(acts)
      + kv([['sys_id', sysid(p.sys_id), true]]);
    return subCard(scope + '|uip:' + p.sys_id, esc(p.short_description || '(sem descrição)'), small, right, body);
  }).join('');
}

/* ---------- client scripts ---------- */
function scriptsList(list, scope) {
  if (!list.length) return emptySec('Nenhum Catalog Client Script.');
  return list.map(c => {
    const small = `${esc(c.type || '—')}${has(c.cat_variable) ? ' &middot; variável: <code>' + esc(fieldLabel(c.cat_variable)) + '</code>' : ''}`
      + (!isTrue(c.active) ? ' &middot; <span class="flag off">inativo</span>' : '');
    const u = understanding(c.script);
    const body = (u ? note('O que o script faz', u) : emptySec('Sem descrição de comportamento no export.'))
      + kv([['sys_id', sysid(c.sys_id), true]]);
    return subCard(scope + '|cs:' + c.sys_id, esc(c.name || '(sem nome)'), small, '', body);
  }).join('');
}

/* ---------- flows ---------- */
function execStat(f) {
  const n = num(f.executions && f.executions.count);
  if (n > 0) return `<span class="stat good">${ICON.play}${fmt(n)} execuções</span>`;
  return `<span class="stat warn">${ICON.warn}sem execução</span>`;
}

function flowsList(list, currentItem, scope) {
  if (!list.length) return emptySec('Nenhum flow acionado por este item.');
  return list.map(f => {
    const ex = f.executions || {};
    const others = [...new Set((String(f.trigger_condition || '').match(/[0-9a-f]{32}/gi) || []))]
      .map(id => S.itemById.get(id)).filter(o => o && o.sys_id !== currentItem.sys_id);
    const small = `${esc(f.trigger_type || '—')} <code>${esc(f.trigger_table || '—')}</code>`
      + (!isTrue(f.active) ? ' &middot; <span class="flag off">inativo</span>' : '');
    const body = kv([
      ['Status', esc(f.status || '—')],
      ['Ativo', isTrue(f.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
      ['Tabela do gatilho', esc(f.trigger_table), true],
      ['Tipo de gatilho', esc(f.trigger_type)],
      has(f.run_trigger) ? ['Reexecução', esc(f.run_trigger)] : null,
      ['Execuções', fmt(num(ex.count)) + (ex.sample_size ? ` <span class="ign">(amostra de ${esc(ex.sample_size)})</span>` : '')],
      has(ex.last) ? ['Última execução', esc(ex.last), true] : null,
      has(ex.scope) ? ['Escopo da contagem', ex.scope === 'item' ? 'apenas deste item' : 'tabela inteira'] : null,
      ['sys_id', sysid(f.sys_id), true]
    ])
      + condBlock('Condição do gatilho', f.trigger_condition, f.trigger_condition)
      + (others.length
          ? `<div class="cond-wrap"><div class="cl">Mesmo gatilho atende também</div>${
              others.map(o => `<span class="pill">${esc(o.name)}</span>`).join(' ')}</div>`
          : '');
    return subCard(scope + '|fl:' + f.sys_id, esc(f.name || '(sem nome)'), small, execStat(f), body);
  }).join('');
}

/* ---------- user criteria ---------- */
function critBody(uc, showItems) {
  const u = understanding(uc.script);
  const users = S.critUsage.get(uc.sys_id) || [];
  return kv([
    ['Ativo', isTrue(uc.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
    ['Tipo', isTrue(uc.advanced) ? 'Script avançado' : 'Condições estruturadas'],
    ['Exige todos os critérios', isTrue(uc.match_all) ? 'Sim' : 'Não'],
    isRef(uc.role)       ? ['Role', esc(disp(uc.role))] : null,
    isRef(uc.group)      ? ['Grupo', esc(disp(uc.group))] : null,
    isRef(uc.company)    ? ['Empresa', esc(disp(uc.company))] : null,
    isRef(uc.department) ? ['Departamento', esc(disp(uc.department))] : null,
    isRef(uc.location)   ? ['Local', esc(disp(uc.location))] : null,
    isRef(uc.user)       ? ['Usuário', esc(disp(uc.user))] : null,
    ['sys_id', sysid(uc.sys_id), true]
  ])
  + (u ? note('O que o critério faz', u) : '')
  + (showItems && users.length
      ? `<div class="cond-wrap"><div class="cl">Restringe ${itens(users.length)}</div>${
          users.map(o => `<span class="pill">${esc(o.name)}</span>`).join(' ')}</div>`
      : '');
}

function critsList(links, scope) {
  if (!links.length) return emptySec('Sem restrição de acesso — o item é visível para todos.');

  // agrupa por critério: o mesmo pode aparecer em mais de um registro de vínculo
  const groups = new Map();
  links.forEach(l => {
    const id = rid(l.user_criteria) || l.sys_id;
    if (!groups.has(id)) groups.set(id, { id, link: l, n: 0 });
    groups.get(id).n++;
  });

  return [...groups.values()].map(g => {
    const uc = S.critById.get(g.id);
    const nm = uc ? uc.name : disp(g.link.user_criteria);
    const small = (uc
      ? `${isTrue(uc.advanced) ? 'script avançado' : 'condições'} &middot; ${isTrue(uc.active) ? 'ativo' : '<span class="flag off">inativo</span>'}`
      : 'detalhe não incluído no export')
      + (g.n > 1 ? ` &middot; <span class="flag ro">vinculado ${g.n}× — registro duplicado</span>` : '');
    return subCard(scope + '|uc:' + g.id, esc(nm || '(sem nome)'), small,
      `<span class="stat mute">${ICON.lock}bloqueia</span>`,
      uc ? critBody(uc, false) : emptySec('Este user criteria não veio detalhado no arquivo.'));
  }).join('');
}

/* ---------- variable sets ---------- */
/* multi-linha (one_to_many) é o conjunto que o usuário repete N vezes no
   formulário — vale destacar. Linha única é o caso comum e fica sem marca. */
const isMultiRow = vs => vs.type === 'one_to_many';
const multiRowPill = '<span class="pill multi" title="O usuário pode repetir este bloco várias vezes no formulário">'
  + ICON.rows + 'multi-linha</span>';

/* scope = id do card que contém este bloco, para o estado de expansão
   ser por card e não global */
function vsetInner(vs, scope) {
  const id = scope + '|' + vs.sys_id;
  return section(id, 'vs-vars', C.vars,  'Variáveis',      vs._.n.vars, varsTable(arr(vs.vs_variables)))
       + section(id, 'vs-uip',  C.uip,   'UI Policies',    vs._.n.uip,  policiesList(arr(vs.vs_ui_policies), id))
       + section(id, 'vs-cs',   C.cs,    'Client Scripts', vs._.n.cs,   scriptsList(arr(vs.vs_catalog_client_scripts), id));
}

function vsetsList(item) {
  const scope = item.sys_id;
  const links = arr(item.catalog_variable_sets).slice().sort((a, b) => num(a.order) - num(b.order));
  if (!links.length) return emptySec('Nenhum variable set associado.');
  return links.map(l => {
    const vs = S.vsetById.get(rid(l.variable_set));
    if (!vs) return subCard(scope + '|vsl:' + l.sys_id, esc(disp(l.variable_set)), 'detalhe não incluído no export', '',
      emptySec('Este variable set não veio detalhado no arquivo.'));
    const n = vs._.users.length;
    const small = `<code>${esc(vs.internal_name)}</code> &middot; ordem ${esc(l.order)}`
      + (isMultiRow(vs) ? ' &middot; ' + multiRowPill : '')
      + (n > 1 ? ` &middot; <b style="color:#d95926">compartilhado com ${n - 1} ${n > 2 ? 'outros itens' : 'outro item'}</b>` : ' &middot; exclusivo deste item');
    const right = `<span class="badge" style="--bc:${C.vars}"><span class="dot"></span><b>${vs._.n.vars}</b> vars</span>`;
    const body = (vs.description ? note('Descrição', stripHtml(vs.description)) : '')
      + `<div style="margin-top:10px;border:1px solid var(--line);border-radius:9px;overflow:hidden">${vsetInner(vs, scope)}</div>`;
    return subCard(scope + '|vs:' + vs.sys_id, esc(vs.title || vs.internal_name), small, right, body);
  }).join('');
}

/* =========================================================
   card do item
   ========================================================= */
const CX_CLASS = { Alta: 'crit', 'Média': 'warn', Baixa: 'good' };
const CX_COLOR = { Alta: '#d03b3b', 'Média': '#fab219', Baixa: '#0ca30c' };

function cxBadge(cx) {
  return `<span class="stat ${CX_CLASS[cx.level]}" title="Complexidade ${cx.level} — ${cx.score} pontos">${cx.level}</span>`;
}

/* a justificativa da nota, para quando alguém perguntar "por que Alta?" */
function cxSection(i) {
  const cx = i._.cx;
  const pct = Math.min(100, Math.round((cx.score / CX.faixas.alta) * 100));
  const rows = cx.parts.filter(p => p.pts > 0 || p.ef > 0).map(p => `<tr>
      <td>${esc(p.label)}<br><small style="color:var(--ink-3)">${esc(p.note)}</small></td>
      <td class="num">${fmt(p.own)}</td>
      <td class="num">${p.inh ? fmt(Math.round(p.inh)) : '—'}</td>
      <td class="num">${fmt(p.ef)}</td>
      <td class="num"><b style="color:var(--ink)">${p.pts ? fmt(p.pts) : '—'}</b></td>
    </tr>`).join('');

  return `<div class="cx-head">
      <div class="cx-meter">
        <div class="cx-track"><div class="cx-fill ${CX_CLASS[cx.level]}" style="width:${pct}%"></div></div>
        <div class="cx-scale">
          <span class="${cx.level === 'Baixa' ? 'on' : ''}">Baixa · até ${CX.faixas.media - 1}</span>
          <span class="${cx.level === 'Média' ? 'on' : ''}">Média · ${CX.faixas.media}–${CX.faixas.alta - 1}</span>
          <span class="${cx.level === 'Alta' ? 'on' : ''}">Alta · ${CX.faixas.alta}+</span>
        </div>
      </div>
      <div class="cx-num"><b>${fmt(cx.score)}</b><small>pontos · ${esc(cx.level)}</small></div>
    </div>
    ${cx.triggers.length ? `<div class="note" style="background:#2a1a1a;border-color:#5a2b2b;border-left-color:#d03b3b;margin-bottom:11px">
        <div class="t" style="color:#e66767">Classificado como Alta por regra direta</div>
        ${cx.triggers.map(t => esc(t)).join(' &middot; ')}
      </div>` : ''}
    <div class="tbl-scroll"><table class="tbl">
      <thead><tr><th>Sinal</th><th>Do item</th><th>De var. sets</th><th>Efetivo</th><th>Pontos</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p style="font-size:11.5px;color:var(--ink-3);margin:10px 0 0;line-height:1.6">
      O que vem de variable set entra com peso reduzido quanto mais compartilhado ele for —
      um conjunto presente em quase todos os itens é infraestrutura, não complexidade deste item.
      Macros contam por inteiro venham de onde vierem.
    </p>`;
}

/* label pode ser "texto" ou ["singular", "plural"] */
function badge(color, label, n) {
  const txt = Array.isArray(label) ? label[n === 1 ? 0 : 1] : label;
  return `<span class="badge${n ? '' : ' zero'}" style="--bc:${color}"><span class="dot"></span><b>${fmt(n)}</b> ${esc(txt)}</span>`;
}

function matchHint(i, q) {
  if (!q) return '';
  const where = Object.keys(i._.fields).filter(k => i._.fields[k].includes(q));
  if (!where.length || (where.length === 1 && where[0] === 'nome')) return '';
  return `<div class="match-hint">encontrado em: ${esc(where.join(', '))}</div>`;
}

function itemBody(i) {
  const id = i.sys_id;
  const u = understanding(i.script);
  const mapping = kv([
    ['Tabela destino', esc(i.table_name || '—'), true],
    ['Classe', i.sys_class_name === 'sc_cat_item_producer' ? 'Record Producer' : esc(i.sys_class_name), true],
    ['Redirecionamento', esc(i.redirect_url || '—'), true],
    ['Ordem', esc(i.order || '—')],
    ['Estado', esc(i.state || 'rascunho')],
    ['Service catalog', esc(i._.catalog || '—')],
    ['Categoria', esc(i._.cat || '—')],
    has(i.workflow) ? ['Workflow', esc(disp(i.workflow))] : null,
    has(i.flow_designer_flow) ? ['Flow (direto)', esc(disp(i.flow_designer_flow))] : null,
    ['sys_id', sysid(id), true]
  ])
  + (i._.desc ? note('Descrição ao usuário', i._.desc) : '')
  + (u ? note('Script de mapeamento (record producer)', u) : '')
  + (has(i.post_insert_script) ? note('Script pós-inserção', stripHtml(i.post_insert_script)) : '')
  + (has(i.save_script) ? note('Script ao salvar', stripHtml(i.save_script)) : '');

  return `<div class="card-body">
    ${section(id, 'cx', CX_COLOR[i._.cx.level], 'Complexidade ' + i._.cx.level, i._.cx.score, cxSection(i))}
    ${section(id, 'map',   C.vars,  'Mapeamento e identificação', null, mapping)}
    ${section(id, 'vars',  C.vars,  'Variáveis próprias',      i._.n.vars,  varsTable(arr(i.catalog_variables)))}
    ${section(id, 'vsets', C.vsets, 'Variable Sets',           i._.n.vsets, vsetsList(i))}
    ${section(id, 'uip',   C.uip,   'UI Policies',             i._.n.uip,   policiesList(arr(i.catalog_ui_policies), id))}
    ${section(id, 'cs',    C.cs,    'Client Scripts',          i._.n.cs,    scriptsList(arr(i.catalog_client_script), id))}
    ${section(id, 'flow',  C.flow,  'Flows acionados',         i._.n.flow,  flowsList(flowsOf(i), i, id))}
    ${section(id, 'crit',  C.crit,  'Restrições de acesso',    i._.n.crit,  critsList(arr(i.catalog_not_available_for), id))}
  </div>`;
}

function itemCard(i, q) {
  const open = S.open.has(i.sys_id);
  const n = i._.n;
  return `<article class="card${open ? ' open' : ''}" data-id="${esc(i.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(i.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title">
          <p class="nm">${esc(i.name)}</p>
          <div class="en">${esc(i.sys_name || '')}</div>
        </div>
        ${cxBadge(i._.cx)}
      </div>
      <div class="ch-meta">
        ${(i._.catalogs.length ? i._.catalogs : ['—']).map(c =>
          `<span class="pill svc" title="Service catalog">${ICON.svc}${esc(c)}</span>`).join('')}
        <span class="pill" title="Categoria">${ICON.tag}${esc(i._.cat || 'sem categoria')}</span>
      </div>
      <div class="badges">
        ${badge(C.vars,  ['variável', 'variáveis'],   n.vars)}
        ${badge(C.vsets, ['var. set', 'var. sets'],   n.vsets)}
        ${badge(C.uip,   ['policy', 'policies'],      n.uip)}
        ${badge(C.cs,    ['script', 'scripts'],       n.cs)}
        ${badge(C.flow,  ['flow', 'flows'],           n.flow)}
        ${badge(C.crit,  ['restrição', 'restrições'], n.crit)}
      </div>
      ${matchHint(i, q)}
    </button>
    ${open ? itemBody(i) : ''}
  </article>`;
}

/* =========================================================
   cards das outras abas
   ========================================================= */
function vsetCard(vs) {
  const open = S.open.has(vs.sys_id);
  const n = vs._.users.length;
  return `<article class="card${open ? ' open' : ''}" data-id="${esc(vs.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(vs.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title">
          <p class="nm">${esc(vs.title || vs.internal_name)}</p>
          <div class="en">${esc(vs.internal_name)}</div>
        </div>
        ${n > 1 ? `<span class="stat good">${ICON.check}reaproveitado</span>` : '<span class="stat mute">exclusivo</span>'}
      </div>
      <div class="ch-meta">
        ${isMultiRow(vs) ? multiRowPill : ''}
        <span class="pill">usado em ${itens(n)}</span>
      </div>
      <div class="badges">
        ${badge(C.vars, ['variável', 'variáveis'], vs._.n.vars)}
        ${badge(C.uip,  ['policy', 'policies'],    vs._.n.uip)}
        ${badge(C.cs,   ['script', 'scripts'],     vs._.n.cs)}
      </div>
    </button>
    ${open ? `<div class="card-body">
      <div class="sec-body" style="padding-top:14px">
        ${vs.description ? note('Descrição', stripHtml(vs.description)) : ''}
        <div class="cond-wrap"><div class="cl">Usado nos itens</div>${
          n ? vs._.users.map(o => `<span class="pill">${esc(o.name)}</span>`).join(' ') : '<span class="ign">nenhum</span>'}</div>
        ${kv([['sys_id', sysid(vs.sys_id), true], ['Ordem', esc(vs.order)], ['Layout', esc(vs.layout)]])}
      </div>
      ${vsetInner(vs, vs.sys_id)}
    </div>` : ''}
  </article>`;
}

function flowCard(f) {
  const open = S.open.has(f.sys_id);
  const rows = f._.rows;
  const n = f._.items.length;

  const porItem = `<div class="tbl-scroll"><table class="tbl">
      <thead><tr><th>Item que dispara</th><th>Execuções</th><th>Escopo da medição</th><th>Última</th></tr></thead>
      <tbody>${rows.slice().sort((a, b) => b.count - a.count).map(r => `<tr>
        <td><button class="pill" data-act="goto" data-id="${esc(r.item.sys_id)}" title="Abrir este item na aba Itens">${esc(r.item.name)}</button></td>
        <td class="num">${fmt(r.count)}</td>
        <td>${r.scope === 'table' ? 'tabela inteira' : r.scope === 'item' ? 'apenas deste item' : '—'}${
          r.sample ? ` <span class="ign">(amostra de ${esc(r.sample)})</span>` : ''}</td>
        <td class="mono">${esc(r.last || '—')}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;

  const body = kv([
    ['Tabela do gatilho', esc(f.trigger_table || '—'), true],
    ['Tipo de gatilho', esc(f.trigger_type || '—')],
    ['Status', esc(f.status || '—')],
    ['Ativo', isTrue(f.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
    has(f.run_trigger) ? ['Reexecução', esc(f.run_trigger)] : null,
    ['sys_id', sysid(f.sys_id), true]
  ])
  + condBlock('Condição do gatilho', f.trigger_condition, f.trigger_condition)
  + (f._.scopeMix ? note('Por que as contagens divergem',
      'Este flow foi medido com escopos diferentes conforme o item: umas linhas contam só as execuções daquele item, '
      + 'outras contam todas as execuções da tabela. Os números abaixo não são comparáveis entre si.') : '')
  + `<div style="margin-top:11px">${porItem}</div>`;

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(f.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(f.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(f.name || '(sem nome)')}</p>
          <div class="en">${esc(f.trigger_type || '')} ${esc(f.trigger_table || '')}</div></div>
        ${f._.execs > 0
          ? `<span class="stat good">${ICON.play}${fmt(f._.execs)} execuções</span>`
          : `<span class="stat warn">${ICON.warn}sem execução</span>`}
      </div>
      <div class="ch-meta">
        <span class="pill">${esc(f.status || '—')}</span>
        ${isTrue(f.active) ? '' : '<span class="pill">inativo</span>'}
        <span class="pill">disparado por ${itens(n)}</span>
        ${f._.scopeMix ? '<span class="pill multi">medições de escopos diferentes</span>' : ''}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
}

function critCard(uc) {
  const open = S.open.has(uc.sys_id);
  const users = S.critUsage.get(uc.sys_id) || [];
  return `<article class="card${open ? ' open' : ''}" data-id="${esc(uc.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(uc.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(uc.name)}</p><div class="en">${esc(uc.sys_name || '')}</div></div>
        ${isTrue(uc.active) ? `<span class="stat good">${ICON.check}ativo</span>` : `<span class="stat crit">${ICON.warn}inativo</span>`}
      </div>
      <div class="ch-meta">
        <span class="pill">${isTrue(uc.advanced) ? 'script avançado' : 'condições'}</span>
        <span class="pill">restringe ${itens(users.length)}</span>
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${critBody(uc, true)}</div></div>` : ''}
  </article>`;
}

/* =========================================================
   listagem + paginação
   ========================================================= */
function filterItems() {
  const q = S.q.trim().toLowerCase();
  return S.items.filter(i => {
    if (S.cat && i._.cat !== S.cat) return false;
    if (S.cx && i._.cx.level !== S.cx) return false;
    if (S.catalog && !i._.catalogs.includes(S.catalog)) return false;
    if (S.restr === 'com' && !i._.n.crit) return false;
    if (S.restr === 'sem' && i._.n.crit) return false;
    if (q && !i._.blob.includes(q)) return false;
    return true;
  });
}

function sortItems(list) {
  const by = {
    name:    (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    cat:     (a, b) => (a._.cat || '').localeCompare(b._.cat || '', 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'),
    cx:      (a, b) => b._.cx.score - a._.cx.score,
    complex: (a, b) => b._.total - a._.total,
    flows:   (a, b) => b._.n.flow - a._.n.flow,
    execs:   (a, b) => b._.execs - a._.execs
  }[S.sort];
  return list.slice().sort(by);
}

function pagerHtml(total, page, per) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return '';
  const btn = (p, label, cur, dis) =>
    `<button class="pg" data-act="page" data-p="${p}"${cur ? ' aria-current="page"' : ''}${dis ? ' disabled' : ''}>${label}</button>`;
  const nums = [];
  const push = p => nums.push(btn(p, String(p), p === page));
  const gap = () => nums.push('<span class="pg gap">…</span>');
  if (pages <= 9) { for (let p = 1; p <= pages; p++) push(p); }
  else {
    push(1);
    if (page > 4) gap();
    for (let p = Math.max(2, page - 2); p <= Math.min(pages - 1, page + 2); p++) push(p);
    if (page < pages - 3) gap();
    push(pages);
  }
  return btn(page - 1, '‹ Anterior', false, page === 1) + nums.join('') + btn(page + 1, 'Próxima ›', false, page === pages);
}

function render() {
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view === S.view)));

  // a visão geral é uma aba só dela: nada de lista, filtros ou paginação
  const isOv = S.view === 'overview';
  $('#overview').classList.toggle('hide', !isOv);
  $('.search').classList.toggle('hide', isOv);
  if (isOv) {
    $('#filters').classList.add('hide');
    $('#list').innerHTML = '';
    $('#pager').innerHTML = '';
    fsig = '';
    renderOverview();
    return;
  }

  let list, cardFn, totalN;
  const q = S.q.trim().toLowerCase();

  if (S.view === 'itens') {
    totalN = S.items.length;
    list = sortItems(filterItems());
    cardFn = i => itemCard(i, q);
  } else if (S.view === 'vsets') {
    totalN = S.vsets.length;
    list = S.vsets.filter(v => {
      if (q && !v._.blob.includes(q)) return false;
      if (S.vsType === 'multi' && !isMultiRow(v)) return false;
      if (S.vsType === 'single' && isMultiRow(v)) return false;
      return true;
    }).slice().sort({
      usage: (a, b) => b._.users.length - a._.users.length || (a.title || '').localeCompare(b.title || '', 'pt-BR'),
      name:  (a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'),
      vars:  (a, b) => b._.n.vars - a._.n.vars
    }[S.vsSort]);
    cardFn = vsetCard;
  } else if (S.view === 'flows') {
    totalN = S.flows.length;
    list = S.flows.filter(f => {
      if (q && !f._.blob.includes(q)) return false;
      if (S.flowTable && f.trigger_table !== S.flowTable) return false;
      if (S.flowExec === 'com' && !f._.execs) return false;
      if (S.flowExec === 'sem' && f._.execs) return false;
      return true;
    }).slice().sort({
      items: (a, b) => b._.items.length - a._.items.length || (a.name || '').localeCompare(b.name || '', 'pt-BR'),
      execs: (a, b) => b._.execs - a._.execs,
      name:  (a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR')
    }[S.flowSort]);
    cardFn = flowCard;
  } else {
    totalN = S.crits.length;
    list = S.crits.filter(c => !q || (c.name || '').toLowerCase().includes(q) || understanding(c.script).toLowerCase().includes(q));
    cardFn = critCard;
  }

  renderFilters(list.length, totalN);
  $('#list').classList.toggle('no-filters', $('#filters').classList.contains('hide'));

  const per = S.view === 'crit' ? 9999 : S.per;
  const pages = Math.max(1, Math.ceil(list.length / per));
  if (S.page > pages) S.page = pages;
  const slice = list.slice((S.page - 1) * per, S.page * per);

  $('#list').innerHTML = slice.length
    ? `<div class="grid">${slice.map(cardFn).join('')}</div>`
    : `<div class="no-res"><div class="big">Nada encontrado</div>Ajuste a busca ou limpe os filtros.</div>`;

  $('#pager').innerHTML = pagerHtml(list.length, S.page, per);
}

function renderAll() {
  fsig = '';
  $('#srcName').textContent = S.srcName + ' · ' + fmt(S.items.length) + ' itens';
  $('#tabN1').textContent = fmt(S.items.length);
  $('#tabN2').textContent = fmt(S.vsets.length);
  $('#tabN3').textContent = fmt(S.crits.length);
  $('#tabN4').textContent = fmt(S.flows.length);
  render();
}

/* =========================================================
   eventos
   ========================================================= */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;

  if (act === 'copy') {
    e.stopPropagation();
    navigator.clipboard.writeText(t.dataset.val).then(() => toast('sys_id copiado'), () => toast('Não consegui copiar'));
    return;
  }
  if (act === 'tile') {
    S.tile = S.tile === t.dataset.k ? null : t.dataset.k;
    render();
    return;
  }
  if (act === 'bar') {
    const k = t.dataset.key;
    S.barOpen.has(k) ? S.barOpen.delete(k) : S.barOpen.add(k);
    render();
    return;
  }
  if (act === 'goto') {
    const id = t.dataset.id;
    S.view = 'itens';
    S.q = ''; S.cat = ''; S.catalog = ''; S.cx = '';
    S.restr = '';
    $('#q').value = ''; $('#qClear').classList.add('hide');
    // leva para a página onde o item está, com ele já aberto
    const pos = sortItems(filterItems()).findIndex(i => i.sys_id === id);
    S.page = pos < 0 ? 1 : Math.floor(pos / S.per) + 1;
    S.open.add(id);
    collapseInside(id);
    render();
    requestAnimationFrame(() => {
      const el = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
      if (!el) return;
      el.scrollIntoView({ block: 'start' });
      // compensa o cabeçalho e a barra de filtros, que ficam grudados no topo
      window.scrollBy(0, -($('#top').offsetHeight + $('#filters').offsetHeight + 12));
    });
    return;
  }
  if (act === 'toggle-item') {
    const id = t.dataset.id;
    if (S.open.has(id)) S.open.delete(id);
    else {
      S.open.add(id);
      collapseInside(id);   // abrir um card sempre mostra o conteúdo todo fechado
    }
    render();
    return;
  }
  if (act === 'toggle-sec') {
    const k = t.dataset.key;
    S.openSec.has(k) ? S.openSec.delete(k) : S.openSec.add(k);
    render();
    return;
  }
  if (act === 'toggle-sub') {
    const k = t.dataset.key;
    S.openSub.has(k) ? S.openSub.delete(k) : S.openSub.add(k);
    render();
    return;
  }
  if (act === 'page') {
    S.page = Math.max(1, num(t.dataset.p));
    render();
    window.scrollTo({ top: $('#filters').offsetTop - 110, behavior: 'smooth' });
    return;
  }
});

$('#filters').addEventListener('change', e => {
  const f = e.target.dataset.f;
  if (!f) return;
  if (f === 'per') S.per = num(e.target.value);
  else S[f] = e.target.value;
  if (f === 'catalog') syncCategoria();
  S.page = 1;
  render();
});

$('#filters').addEventListener('click', e => {
  if (!e.target.closest('[data-f="expandAll"]')) return;
  if (S.open.size) S.open.clear();
  else S.items.forEach(i => S.open.add(i.sys_id));
  S.openSec.clear();
  S.openSub.clear();
  render();
});

document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  S.view = tab.dataset.view;
  S.page = 1;
  S.open.clear();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));

let qT;
$('#q').addEventListener('input', e => {
  S.q = e.target.value;
  $('#qClear').classList.toggle('hide', !S.q);
  clearTimeout(qT);
  qT = setTimeout(() => { S.page = 1; render(); }, 160);
});
$('#qClear').addEventListener('click', () => {
  $('#q').value = ''; S.q = ''; S.page = 1;
  $('#qClear').classList.add('hide');
  render();
});

document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'Escape' && document.activeElement === $('#q')) { $('#qClear').click(); $('#q').blur(); }
});

/* ---------- arquivo ---------- */
function loadFile(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => { if (ingest(r.result, file.name)) show(); };
  r.onerror = () => toast('Não consegui ler o arquivo.');
  r.readAsText(file, 'utf-8');
}

function show() {
  $('#empty').classList.add('hide');
  $('#app').classList.remove('hide');
  renderAll();
  syncSticky();
}

$('#pick').addEventListener('click', () => $('#file').click());
$('#reload').addEventListener('click', () => {
  $('#app').classList.add('hide');
  $('#empty').classList.remove('hide');
  try { localStorage.removeItem('cmv:json'); localStorage.removeItem('cmv:name'); } catch (err) {}
});
$('#file').addEventListener('change', e => {
  loadFile(e.target.files[0]);
  e.target.value = ''; // permite recarregar o mesmo arquivo depois de editá-lo
});

const drop = $('#drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => {
  e.preventDefault(); drop.classList.add('over');
}));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => {
  e.preventDefault(); drop.classList.remove('over');
}));
drop.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => e.preventDefault());

/* filtros grudam logo abaixo do cabeçalho, seja qual for a altura dele */
function syncSticky() {
  const h = $('#top').offsetHeight;
  $('#filters').style.top = h + 'px';
}
window.addEventListener('resize', syncSticky);

/* permite injetar os dados por código (ex.: embutir o JSON na própria página) */
window.CatalogMapping = {
  load: (data, name) => {
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    if (ingest(text, name || 'dados embutidos')) show();
  }
};

/* restaura a última exportação carregada neste navegador */
try {
  const cached = localStorage.getItem('cmv:json');
  if (cached && ingest(cached, localStorage.getItem('cmv:name') || 'exportacao.json')) show();
} catch (err) {}

})();
