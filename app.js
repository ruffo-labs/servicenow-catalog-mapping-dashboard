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

/* A duração do ServiceNow é um datetime contado a partir de 1970-01-01:
   "1970-01-02 16:00:00" são 1 dia e 16 horas, não uma data. */
function durHuman(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(v || ''));
  if (!m) return '';
  const days = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1970, 0, 1)) / 86400000);
  const p = [];
  if (days) p.push(days + 'd');
  if (+m[4]) p.push(+m[4] + 'h');
  if (+m[5]) p.push(+m[5] + 'min');
  return p.join(' ');
}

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
  /* entorno do item: sino = notificação · relógio = SLA/OLA · barras = report · globo = portal */
  bell: '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  clock:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  chart:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V7"/><path d="M17 16v-6"/></svg>',
  globe:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/></svg>',
  /* etiquetas empilhadas = as ofertas que um campo de referência lista */
  offer:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h13"/><path d="M3 12h13"/><path d="M3 18h13"/><path d="M20 6h.01"/><path d="M20 12h.01"/><path d="M20 18h.01"/></svg>',
  /* linhas empilhadas = variable set que o usuário repete no formulário */
  rows: '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><path d="M7 21h10"/></svg>'
};

/* cores por tipo de componente (ordem categórica fixa e validada) */
const C = {
  vars:'var(--c-var)', vsets:'var(--c-vset)', uip:'var(--c-uip)',
  cs:'var(--c-cs)', flow:'var(--c-flow)', crit:'var(--c-crit)',
  /* a oferta é o sétimo componente e ficou fora da escala validada de seis:
     ela descreve o atendimento, não o formulário — ver styles.css */
  offer:'var(--c-offer)',
  /* o entorno é um grupo à parte e usa uma cor só, fora da escala categórica */
  env:'var(--c-env)'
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
  items:[], vsets:[], crits:[], flows:[], offers:[],
  itemById:new Map(), vsetById:new Map(), critById:new Map(), varById:new Map(),
  offerById:new Map(), offBySla:new Map(), offOf:new WeakMap(),
  /* entorno: o que existe em volta dos itens, nas tabelas de caso */
  notifs:[], slas:[], reports:[], portals:[], scope:{},
  tableItems:new Map(),       // nome da tabela -> itens que gravam nela
  taskTables:new Map(),       // tabela de caso -> tabelas de task do mesmo escopo
  taskOrfas:[],               // tabelas de task sem tabela de caso correspondente
  env:new Map(),              // sys_id do item -> { sla, notif, rep } em dois níveis
  vsetUsage:new Map(),        // sys_id do vset -> [itens]
  critUsage:new Map(),        // sys_id do criteria -> [itens]
  totals:{},
  varView:'form',             // variáveis: 'form' (o formulário) ou 'tabela'
  view:'overview', tile:null, barOpen:new Set(), cx:'',
  // última aba aberta em cada seção, para voltar nela ao clicar na seção
  lastView:{ catalogo:'itens', entorno:'sla', estrutural:'tables', tobe:'tobeOv', tocreate:'tcOv' },
  /* TO BE: o segundo arquivo. null enquanto não for carregado — a seção existe
     desde o primeiro arquivo, mas o de-para só depois deste. */
  tobe:null, tbLib:undefined, tbStatus:'', tbAcao:'', tbCx:'', tbMotivo:'', tbSort:'vol',
  q:'', cat:'', catalog:'', sort:'name',
  restr:'',
  padrao:'',                  // filtro da aba Itens: padrão de set do cliente
  vsSort:'usage', vsType:'',
  flowTable:'', flowExec:'', flowLink:'', flowSort:'items',
  volWin:'last_12m', volSort:'vol', volMed:'',
  convVer:'', convCode:'', convForm:'', convSort:'vol',
  slaKind:'', slaTable:'', slaActive:'', slaLink:'', slaSort:'table',
  nTable:'', nActive:'', nGen:'', nLink:'', nSort:'table',
  rTable:'', rType:'', rLink:'', rSort:'table',
  offStat:'', offSla:'', offAprov:'', offSort:'item',
  slaOff:'', nOff:'', rOff:'',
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
  S.lastView = { catalogo:'itens', entorno:'sla', estrutural:'tables', tobe:'tobeOv', tocreate:'tcOv' };
  S.tobe = null; S.tbLib = undefined;
  S.tbStatus = ''; S.tbAcao = ''; S.tbCx = ''; S.tbMotivo = ''; S.tbSort = 'vol';
  S.flowTable = ''; S.flowExec = ''; S.flowLink = ''; S.flowSort = 'items';
  S.volWin = 'last_12m'; S.volSort = 'vol'; S.volMed = '';
  S.convVer = ''; S.convCode = ''; S.convForm = ''; S.convSort = 'vol';
  S.slaKind = ''; S.slaTable = ''; S.slaActive = ''; S.slaLink = ''; S.slaSort = 'table';
  S.nTable = ''; S.nActive = ''; S.nGen = ''; S.nLink = ''; S.nSort = 'table';
  S.rTable = ''; S.rType = ''; S.rLink = ''; S.rSort = 'table';
  S.offStat = ''; S.offSla = ''; S.offAprov = ''; S.offSort = 'item';
  S.slaOff = ''; S.nOff = ''; S.rOff = '';
  S.page = 1; S.q = ''; S.cat = ''; S.catalog = ''; S.cx = '';
  S.restr = ''; S.padrao = '';
  S.open.clear(); S.openSec.clear(); S.openSub.clear();
  $('#q').value = ''; $('#qClear').classList.add('hide');
  S.items = items;
  S.vsets = arr(data.variable_sets);
  S.crits = arr(data.user_criteria);
  S.notifs  = arr(data.notifications);
  S.slas    = arr(data.slas);
  S.reports = arr(data.reports);
  S.portals = arr(data.portals);
  S.scope   = (data.related_scope && typeof data.related_scope === 'object') ? data.related_scope : {};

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
  buildOffers();
  buildFlows();
  S.vsets.forEach(prepVset);
  buildRelated();
  computeTotals();

  return true;
}

/* =========================================================
   COMPLEXIDADE DO ITEM
   Tudo que define a nota está neste bloco — mexa aqui para recalibrar.

   São DUAS notas, e de propósito:

   · **complexidade do item** — o que torna o formulário difícil de refazer:
     macro/widget, chamada ao servidor, reference qualifier dinâmico, tamanho,
     regras de tela e client scripts.

   · **complexidade do processo** — quantos flows o item aciona *por nome*. Saiu
     da nota do item porque é outro assunto: um formulário simples pode disparar
     um processo longo, e somar os dois escondia qual dos dois era o problema.

   A calibragem de setembro/2026 aliviou volumetria e regras de tela, que
   dominavam a soma: as regras eram 33% de todos os pontos do catálogo, com 70
   dos 248 itens no teto — um sinal saturado não distingue mais nada. O gatilho
   de "formulário grande" pegava 55 itens (22% do catálogo), o que o tornava
   régua comum e não exceção. Os pesos de macro, AJAX e reference qualifier
   dinâmico não mudaram: são os que de fato impedem a conversa.
   ========================================================= */
const CX = {
  /* O export de 27/10 traz o código em `script.source`, mas a detecção segue sobre o texto
     de "script_understanding": trocar de base mudaria a pontuação de todos os itens. */
  ajaxRe: /glideajax|\bajax\b|script include/i,

  pesos: {
    macro:      10,   // por macro/widget embutido no formulário
    ajax:        8,   // por script que chama o servidor
    refDin:      4,   // por reference qualifier com javascript:
    varFranquia: 15,  // variáveis que não pontuam (a mediana do catálogo é 15)
    varExtra:    0.35,// por variável acima da franquia
    policy:      0.8, // por UI policy
    acao:        0.15,// por ação de UI policy
    script:      1.5  // por client script comum
  },

  /* teto de cada sinal, para um único fator não dominar a nota */
  tetos: { macro:20, ajax:24, refDin:12, vars:10, regras:12, scripts:12 },

  faixas: { media: 25, alta: 50 },

  /* condições que cravam "Alta" independentemente da soma */
  gatilhos: {
    macro: 1,            // qualquer macro já qualifica
    ajaxProprio: 3,      // 3+ scripts com AJAX do próprio item (ou de set exclusivo)
    // formulário enorme E cheio de regras — exceção de verdade, não o caso comum
    formGrande: { vars: 40, acoes: 60 }
  },

  /* a complexidade do PROCESSO é contada à parte, em flows próprios */
  proc: { media: 2, alta: 4 }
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
      ef:Math.round(varsEf), pts:cap(Math.max(0, varsEf - P.varFranquia) * P.varExtra, T.vars),
      note:`As ${P.varFranquia} primeiras variáveis não pontuam — é a mediana do catálogo.` },

    { key:'regras', label:'Regras de tela (policies e ações)', own:ownP.length, inh:uipInh,
      ef:r1(uipEf), pts:cap(uipEf * P.policy + actEf * P.acao, T.regras),
      note:`${Math.round(actEf)} ações de policy no efetivo.` },

    { key:'scripts', label:'Client scripts comuns', own:csOwn, inh:csInh,
      ef:r1(csEf), pts:cap(csEf * P.script, T.scripts),
      note:'Scripts sem chamada ao servidor.' }
    /* flows não entram aqui: viraram a nota de processo, logo abaixo */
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

/* COMPLEXIDADE DO PROCESSO — quantos flows o item aciona por nome.

   O flow cuja condição não cita item nenhum dispara para a tabela inteira: ele
   alcança o item, mas não é dele. Contá-lo aqui produziria o absurdo que o
   export de setembro revela — 44 itens com 9 flows cada, nenhum deles próprio,
   todos recebendo a nota máxima de processo por ordem de execução que não
   controlam. Então ele é contado e mostrado, mas fora da nota. */
function processo(lista) {
  let proprios = 0, tabela = 0;
  arr(lista).forEach(f => {
    const cita = ((String(f.trigger_condition || '').match(/[0-9a-f]{32}/gi) || [])
      .some(id => S.itemById.has(id)));
    cita ? proprios++ : tabela++;
  });
  const level = proprios >= CX.proc.alta ? 'Alta'
    : proprios >= CX.proc.media ? 'Média' : 'Baixa';
  return { proprios, tabela, total: proprios + tabela, level };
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
  i._.cxp = processo(flows);
  prepVolConv(i);
  /* padrões de variable set do cliente (ABI: "User data", "CSDM Data"): o
     levantamento avalia e grava em set_standards. É avaliação contra a regra do
     cliente, não campo da instância; export sem a chave não mostra nada. */
  i._.padroes = arr(i.set_standards);
  i._.foraPadrao = i._.padroes.filter(p => p.status === 'ausente' || p.status === 'variante');

  const bag = [
    i.name, i.sys_name, i._.cat, i._.catalog, i._.desc, i.table_name, i.sys_id,
    understanding(i.script),
    i._.conv.veredito, i._.conv.codes.map(codeLabel).join(' ')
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
    /* A condição do gatilho nomeia algum item? Se não, o flow vale para a tabela
       inteira e o export só o vinculou aos itens porque eles gravam nela. É a
       mesma distinção que o entorno faz entre citar o item e valer para a tabela. */
    f._.citados = [...new Set((String(f.trigger_condition || '').match(/[0-9a-f]{32}/gi) || []))]
      .filter(id => S.itemById.has(id));
    f._.cita = f._.citados.length > 0;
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
    itemsRestr: it.filter(i => i._.n.crit > 0).length,

    /* entorno */
    notifs: S.notifs.length,
    notifsOn: S.notifs.filter(n => isTrue(n.active)).length,
    notifsCite: S.notifs.filter(n => n._.cites.length).length,
    notifsExc: S.notifs.filter(n => n._.nExc).length,
    slas: S.slas.length,
    sla: S.slas.filter(x => x._.kind === 'SLA').length,
    ola: S.slas.filter(x => x._.kind === 'OLA').length,
    slasOn: S.slas.filter(x => isTrue(x.active)).length,
    slasCite: S.slas.filter(x => x._.cites.length).length,
    reports: S.reports.length,
    reportsCite: S.reports.filter(x => x._.cites.length).length,
    portals: S.portals.length,
    semPortal: arr(S.scope.catalogs_without_portal).length,
    offers: S.offers.length,
    offerItens: new Set(S.offers.flatMap(o => o._.itens)).size,
    offerOps: S.offers.filter(o => o._.ativa).length,
    offerSla: S.offers.filter(o => o._.sla).length,
    offerAprov: S.offers.filter(o => o._.aprova).length,
    offerGrupos: new Set(S.offers.map(o => o._.grupo).filter(Boolean)).size,
    /* quanto da demanda passa por um item que apresenta lista de ofertas */
    offerVol: it.filter(i => i._.n.offer).reduce((x, i) => x + i._.vol.total, 0),
    slasOff: S.slas.filter(x => x._.usaOff).length,
    notifsOff: S.notifs.filter(x => x._.usaOff).length,
    reportsOff: S.reports.filter(x => x._.usaOff).length,
    tabelas: S.tableItems.size,

    /* volume e conversacional */
    volTotal: it.reduce((x, i) => x + i._.vol.total, 0),
    volNaoMedido: it.filter(i => i._.vol.presente && !i._.vol.medido).length,
    volPresentes: it.filter(i => i._.vol.presente).length,
    convAvaliados: it.filter(i => i._.conv.avaliado).length,
    convApto: it.filter(i => i._.conv.veredito === 'apto').length,
    convBloq: it.filter(i => i._.conv.veredito === 'bloqueado').length,
    convRess: it.filter(i => i._.conv.veredito === 'com_ressalvas').length
  };

  const tv = S.totals.volTotal || 1;
  const somaDe = f => it.filter(f).reduce((x, i) => x + i._.vol.total, 0);
  /* a fatia de volume de cada veredito é o cruzamento que a tela existe para mostrar */
  S.totals.volPorVeredito = {
    apto:          ((somaDe(i => i._.conv.veredito === 'apto') / tv) * 100).toFixed(1),
    com_ressalvas: ((somaDe(i => i._.conv.veredito === 'com_ressalvas') / tv) * 100).toFixed(1),
    bloqueado:     ((somaDe(i => i._.conv.veredito === 'bloqueado') / tv) * 100).toFixed(1)
  };
  S.totals.volBloqPct = S.totals.volPorVeredito.bloqueado;
  S.totals.volTop10 = (() => {
    const top = it.slice().sort((x, y) => y._.vol.total - x._.vol.total).slice(0, 10)
      .reduce((x, i) => x + i._.vol.total, 0);
    return ((top / tv) * 100).toFixed(1);
  })();
}

/* =========================================================
   ENTORNO DOS ITENS — notificações, SLA/OLA, reports, portais

   Estas quatro listas não pertencem ao item: pertencem à tabela de caso em que
   o item grava. O vínculo vem em dois níveis e só um deles é explícito:

     · nível tabela  — `collection`/`table` vale para TODOS os itens da tabela.
                       É o caso da maioria (372 dos 858 SLAs não citam item nenhum).
     · nível item    — `cited_items` são os itens nomeados dentro da condição.

   Mostrar só `cited_items` faria um item do x_nasm_hr_case parecer sem SLA
   quando há centenas rodando sobre ele. Por isso os dois níveis são guardados
   separados, e a tela diz qual é qual em vez de somar os dois num número só.
   ========================================================= */

/* Nomear não é o mesmo que incluir: boa parte das notificações cita o item
   justamente para tirá-lo do disparo (`item!=<sys_id>`). O modo é lido da
   própria condição — 95 das 335 citações de notificação são exclusões, e
   escrever "atende este item" nelas seria dizer o contrário do que acontece. */
function citeList(rec, fields) {
  const txt = fields.map(f => typeof rec[f] === 'string' ? rec[f] : '').join('^');
  return arr(rec.cited_items).map(ci => {
    const id = rid(ci);
    let inc = 0, exc = 0;
    if (id) {
      const re = new RegExp('(!=|=)' + id, 'g');
      let m;
      while ((m = re.exec(txt))) (m[1] === '!=' ? exc++ : inc++);
    }
    return { id, label: disp(ci), item: S.itemById.get(id) || null, mode: (exc && !inc) ? 'exc' : 'inc' };
  });
}

const SLA_CONDS = ['start_condition', 'pause_condition', 'resume_condition',
                   'stop_condition', 'cancel_condition', 'reset_condition'];

const SLA_TARGET = { resolution: 'resolução', response: 'resposta' };

function prepSla(s) {
  const cites = citeList(s, SLA_CONDS);
  /* dois vínculos diferentes com a oferta: a condição do SLA nomeia a oferta,
     ou a oferta nomeia este SLA pelo nome. O segundo é por nome porque o id
     que a oferta guarda não é o do registro que veio no export. */
  const offs = offsCitadas(s, SLA_CONDS);
  const porNome = S.offBySla.get(String(s.name || '').trim().toLowerCase()) || [];
  s._ = {
    offs, offSla: porNome,
    usaOff: offs.length + porNome.length,
    table: s.collection || '',
    kind: String(s.type || '').toUpperCase() === 'OLA' ? 'OLA' : 'SLA',
    dur: durHuman(s.duration),
    alvo: SLA_TARGET[s.target] || s.target || '—',
    sched: disp(s.schedule),
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [s.name, s.collection, s.type, s.target, disp(s.schedule), disp(s.flow), s.sys_id]
      .concat(cites.map(c => c.label)).filter(Boolean).join(' ').toLowerCase()
  };
}

const NOTIF_GEN = { engine: 'condição na tabela', event: 'evento', triggered: 'disparo por flow' };

const NOTIF_CONDS = ['condition', 'advanced_condition', 'subject', 'event_parm_1', 'event_parm_2'];

function prepNotif(n) {
  const cites = citeList(n, ['condition']);
  const offs = offsCitadas(n, NOTIF_CONDS);
  const quando = [];
  if (isTrue(n.action_insert)) quando.push('ao criar');
  if (isTrue(n.action_update)) quando.push('ao atualizar');
  if (has(n.event_name)) quando.push('evento ' + n.event_name);
  const dest = [];
  if (has(n.recipient_fields)) dest.push(String(n.recipient_fields).split(',').length + ' campo(s) do registro');
  if (has(n.recipient_users))  dest.push('usuários fixos');
  if (has(n.recipient_groups)) dest.push('grupos');
  n._ = {
    offs, usaOff: offs.length,
    table: n.collection || '',
    quando: quando.join(' · ') || '—',
    gen: NOTIF_GEN[n.generation_type] || (n.generation_type || '—'),
    dest: dest.join(' · ') || 'sem destinatário definido',
    campos: String(n.recipient_fields || '').split(',').map(x => x.trim()).filter(Boolean),
    adv: understanding(n.advanced_condition),
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [n.name, n.subject, n.collection, n.description, n.event_name, n.generation_type, n.sys_id]
      .concat(cites.map(c => c.label)).filter(Boolean).join(' ').toLowerCase()
  };
}

function prepReport(r) {
  const cites = citeList(r, ['filter']);
  const offs = offsCitadas(r, ['filter']);
  const shared = arr(r.shared_with);
  r._ = {
    offs, usaOff: offs.length,
    table: r.table || '',
    cols: String(r.field_list || '').split(',').map(x => x.trim()).filter(Boolean),
    shared,
    dono: r.sys_created_by || r.user || '',
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [r.title, r.table, r.type, r.description, r.sys_created_by, r.sys_id]
      .concat(shared.map(x => disp(x))).concat(cites.map(c => c.label))
      .filter(Boolean).join(' ').toLowerCase()
  };
}

function prepPortal(p) {
  const cats = arr(p.mapped_catalogs);
  p._ = {
    cats,
    ativos: cats.filter(c => isTrue(c.active)).length,
    blob: [p.title, p.url_suffix, disp(p.theme), disp(p.homepage)]
      .concat(cats.map(c => disp(c))).filter(Boolean).join(' ').toLowerCase()
  };
}

/* As tabelas de task não declaram a qual caso pertencem; o que o export dá é o
   nome e a cadeia de herança (`extends`). O elo confiável é o escopo da
   aplicação, que está no prefixo: x_nasm_hr_case ⇢ x_nasm_hr_*. No export de
   setembro isso cobre as 17 tabelas de task, sem sobra. A cadeia de herança vai
   junto para a tela, para ninguém ter de acreditar na regra sem conferir. */
function buildTaskTables() {
  S.taskTables = new Map();
  S.taskOrfas = [];
  const cases = [...S.tableItems.keys()];
  arr(S.scope.task_tables).forEach(t => {
    const nome = typeof t === 'string' ? t : (t && t.name) || '';
    if (!nome) return;
    const reg = {
      name: nome,
      label: (t && t.label) || '',
      extends: (t && t.extends) || '',
      // herda direto da tabela de caso, e não de uma task intermediária
      direta: cases.some(c => String((t && t.extends) || '').split('>').map(s => s.trim()).includes(c))
    };
    const dono = cases.find(c => nome.startsWith(c.replace(/_case$/, '') + '_'));
    if (!dono) { S.taskOrfas.push(reg); return; }
    if (!S.taskTables.has(dono)) S.taskTables.set(dono, []);
    S.taskTables.get(dono).push(reg);
  });
  S.taskTables.forEach(list => list.sort((x, y) => x.name.localeCompare(y.name)));
}

function buildRelated() {
  S.tableItems = new Map();
  S.items.forEach(i => {
    const t = i.table_name || '';
    if (!t) return;
    if (!S.tableItems.has(t)) S.tableItems.set(t, []);
    S.tableItems.get(t).push(i);
  });

  buildTaskTables();

  S.slas.forEach(prepSla);
  S.notifs.forEach(prepNotif);
  S.reports.forEach(prepReport);
  S.portals.forEach(prepPortal);

  S.env = new Map();
  S.items.forEach(i => S.env.set(i.sys_id, {
    sla:   { cita: [], exclui: [], tabela: [] },
    notif: { cita: [], exclui: [], tabela: [] },
    rep:   { cita: [], exclui: [], tabela: [] }
  }));

  /* um registro que cita o item entra como citação e não é repetido no balde
     da tabela — senão o mesmo SLA apareceria duas vezes no mesmo card */
  const liga = (kind, rec) => {
    const citados = new Set();
    rec._.cites.forEach(c => {
      const e = c.item && S.env.get(c.item.sys_id);
      if (!e) return;
      citados.add(c.item.sys_id);
      e[kind][c.mode === 'exc' ? 'exclui' : 'cita'].push(rec);
    });
    (S.tableItems.get(rec._.table) || []).forEach(i => {
      if (!citados.has(i.sys_id)) S.env.get(i.sys_id)[kind].tabela.push(rec);
    });
  };
  S.slas.forEach(r => liga('sla', r));
  S.notifs.forEach(r => liga('notif', r));
  S.reports.forEach(r => liga('rep', r));
}

/* =========================================================
   VOLUME E CONVERSACIONAL

   Dois campos novos pendurados em cada item pelo export. Ambos são só leitura:
   nada aqui recalcula nada, só traduz e cruza.

   Cuidado com dois pontos que enganam quem lê rápido:

   · **volume zero não é o mesmo que volume não medido.** Quando o export não
     achou por qual campo contar, `source_field` vem vazio e os contadores vêm
     zerados. São 29 itens assim, e chamá-los de "sem demanda" seria invenção.

   · **"apto" não quer dizer "pronto e bom".** Todos os 30 itens aptos deste
     export têm formulário vazio — zero perguntas, zero variáveis ativas — e
     somam 2 chamados. Nenhum item com formulário de verdade é apto. A tela
     precisa dizer isso, senão o número vira boa notícia falsa.
   ========================================================= */

const CONV_ORD = { bloqueado: 0, com_ressalvas: 1, apto: 2 };

const CONV = {
  apto:          { lbl: 'Apto',          cls: 'good', ico: () => ICON.check },
  com_ressalvas: { lbl: 'Com ressalvas', cls: 'warn', ico: () => ICON.warn },
  bloqueado:     { lbl: 'Bloqueado',     cls: 'crit', ico: () => ICON.warn }
};
const convMeta = v => CONV[v] || { lbl: v || '—', cls: 'mute', ico: () => '' };

/* os códigos do export em português corrido */
const CONV_CODE = {
  tipo_nao_suportado:       'tipo de variável não suportado',
  widget:                   'widget de portal',
  client_script_sem_va:     'client script que não roda na VA',
  macro:                    'macro no formulário',
  tipo_com_limitacao:       'tipo com limitação',
  reference_qualifier:      'reference qualifier dinâmico',
  sem_conversational_label: 'pergunta sem conversational label',
  ui_policy_on_load:        'UI policy com on load',
  muitas_perguntas:         'muitas perguntas',
  sim_nao_sem_include_none: 'sim/não sem "include none"'
};
const codeLabel = c => CONV_CODE[c] || c;

/* as três janelas de medição. A de 12 meses é o padrão: o acumulado histórico
   premia item antigo e os 90 dias oscilam demais para decidir prioridade. */
const VOL_WIN = {
  total:    { lbl: 'Desde sempre',      k: 'total' },
  last_12m: { lbl: 'Últimos 12 meses',  k: 'm12' },
  last_90d: { lbl: 'Últimos 90 dias',   k: 'd90' }
};
const volK = () => (VOL_WIN[S.volWin] || VOL_WIN.last_12m).k;
const volOf = i => i._.vol[volK()];

function prepVolConv(i) {
  const V = i.volume || {};
  const C = i.conversational || {};
  const R = C.resumo || {};
  const bloq = arr(C.bloqueadores), avisos = arr(C.avisos);

  i._.vol = {
    // o export traz o campo? (diferente de trazer e estar zerado)
    presente: !!(i.volume && typeof i.volume === 'object'),
    total: num(V.total), m12: num(V.last_12m), d90: num(V.last_90d),
    rank: num(V.rank), share: parseFloat(V.share_pct) || 0,
    campo: V.source_field || '', tabela: V.source_table || '',
    em: V.measured_at || '',
    // sem campo de origem o export não teve como contar: é "não medido", não "zero"
    medido: !!(i.volume && V.source_field)
  };

  i._.conv = {
    // idem: sem veredito, o item não foi avaliado — não é "sem problema"
    avaliado: !!C.veredito,
    veredito: C.veredito || '',
    bloq, avisos,
    perguntas: num(R.perguntas),
    vars: num(R.variaveis_ativas),
    semLabel: num(R.perguntas_sem_conversational_label),
    vazio: !!C.veredito && !num(R.perguntas) && !num(R.variaveis_ativas),
    codes: [...new Set(bloq.concat(avisos).map(b => b.code).filter(Boolean))],
    criterios: C.criterios || '',
    declarado: C.declarado_na_instancia || {}
  };
}

/* ---------- aba Tabelas ----------
   Quais tabelas os itens apontam e quais itens são esses; e, ao lado de cada
   uma, as tabelas de task do mesmo escopo. O que roda nessas tabelas (SLA,
   notificação, report) continua nas abas do entorno — aqui é só o mapa. */

/* linha de uma tabela de task: o nome, como ela se chama na instância e de
   quem herda. A cadeia de herança fica visível porque é ela que sustenta o
   vínculo — sem isso a pessoa teria de acreditar na regra do prefixo. */
function taskRows(list) {
  return `<div class="tbl-scroll"><table class="tbl ttbl">
    <thead><tr><th>Tabela de task</th><th>Nome na instância</th><th>Herda de</th></tr></thead>
    <tbody>${list.map(t => `<tr>
      <td class="mono">${esc(t.name)}${t.direta ? ' <span class="flag map">herda do caso</span>' : ''}</td>
      <td>${esc(t.label || '—')}</td>
      <td class="mono">${esc(t.extends || '—')}</td>
    </tr>`).join('')}</tbody>
  </table></div>`;
}

function tablesPage() {
  const linhas = [...S.tableItems.entries()]
    .map(([t, items]) => ({ t, items }))
    .sort((a, b) => b.items.length - a.items.length);
  const semTabela = S.items.filter(i => !i.table_name);
  if (semTabela.length) linhas.push({ t: '', items: semTabela });

  const max = Math.max(1, ...linhas.map(l => l.items.length));
  const tot = S.items.length;

  const blocos = linhas.map((l, n) => {
    const key = 'tbl:' + (l.t || '(sem tabela)');
    const open = S.openSec.has(key);
    const pct = (l.items.length / max) * 100;
    const share = tot ? ((l.items.length / tot) * 100).toFixed(1) : '0';
    const tasks = S.taskTables.get(l.t) || [];
    return `<div class="tmap-row${open ? ' open' : ''}">
      <button class="tmap-head" data-act="toggle-sec" data-key="${esc(key)}" aria-expanded="${open}">
        ${ICON.chev}
        <span class="nm">${l.t ? `<code>${esc(l.t)}</code>` : '<span class="ign">sem tabela destino</span>'}</span>
        <span class="bar-track">
          <span class="bar-fill" style="width:${pct.toFixed(1)}%"></span>
          <span class="bar-val">${fmt(l.items.length)}</span>
        </span>
        <span class="pc">${share}%</span>
        <span class="tk">${tasks.length ? fmt(tasks.length) + ' task' : ''}</span>
      </button>
      ${open ? `<div class="tmap-items">
        <div class="tmap-grp">Itens que gravam aqui<span class="n">${fmt(l.items.length)}</span></div>
        ${itemPills(l.items)}
        ${tasks.length ? `<div class="tmap-grp">Tabelas de task do mesmo escopo<span class="n">${fmt(tasks.length)}</span></div>
          ${taskRows(tasks)}` : ''}
      </div>` : ''}
    </div>`;
  }).join('');

  const comTask = linhas.filter(l => (S.taskTables.get(l.t) || []).length);
  const nTasks = [...S.taskTables.values()].reduce((s, v) => s + v.length, 0) + S.taskOrfas.length;

  const relacionadas = nTasks ? `
    <div class="page-head" style="margin-top:26px">
      <h2>Tabelas relacionadas</h2>
      <p>As ${fmt(nTasks)} tabelas de task do export, agrupadas pela tabela de caso do mesmo
         escopo da aplicação. É o nome que liga as duas — a coluna <i>herda de</i> está aí
         para conferir.</p>
    </div>
    <div class="tmaps">${comTask.map(l => `<div class="tmap-rel">
      <div class="tmap-rel-h"><code>${esc(l.t)}</code>
        <span class="n">${fmt((S.taskTables.get(l.t) || []).length)} tabela(s) de task</span></div>
      ${taskRows(S.taskTables.get(l.t))}
    </div>`).join('')}
    ${S.taskOrfas.length ? `<div class="tmap-rel">
      <div class="tmap-rel-h"><span class="ign">sem tabela de caso correspondente</span>
        <span class="n">${fmt(S.taskOrfas.length)}</span></div>
      ${taskRows(S.taskOrfas)}
    </div>` : ''}</div>` : '';

  return `<div class="page">
    <div class="page-head">
      <h2>Tabelas de destino</h2>
      <p>Para onde os ${fmt(tot)} itens gravam. ${fmt(linhas.length)} tabela(s) no total —
         clique numa linha para ver os itens e as tabelas de task ligadas a ela.</p>
    </div>
    <div class="tmaps">${blocos}</div>
    ${relacionadas}
  </div>`;
}

/* ---------- aba Volume ----------
   Esta aba existe para comparar, então é tabela e não card: a comparação é o
   produto. As colunas de complexidade e conversacional estão aqui de propósito —
   "qual atacar" não se responde só com volume. */
function volPage(list) {
  if (!S.totals.volPresentes) return semDados('Volume',
    'Este export não traz o bloco <code>volume</code> nos itens. Gere uma exportação mais '
    + 'recente para esta aba ter o que mostrar.');
  const k = volK();
  const win = VOL_WIN[S.volWin] || VOL_WIN.last_12m;
  const T = S.totals;

  const linhas = list.map((i, n) => {
    const v = i._.vol, c = i._.conv, m = convMeta(c.veredito);
    return `<tr>
      <td class="num rk">${fmt(n + 1)}</td>
      <td><button class="pill" data-act="goto" data-id="${esc(i.sys_id)}"
            title="Abrir este item na aba Itens">${esc(i.name)}</button></td>
      <td class="num"><b>${v.medido ? fmt(v[k]) : '<span class="ign">—</span>'}</b></td>
      <td class="num">${v.medido ? fmt(v.total) : '<span class="ign">—</span>'}</td>
      <td class="num">${v.medido ? v.share.toFixed(2) + '%' : '<span class="ign">—</span>'}</td>
      <td><span class="stat ${CX_CLASS[i._.cx.level]}">${esc(i._.cx.level)}</span></td>
      <td>${c.avaliado
        ? `<span class="stat ${m.cls}">${esc(m.lbl)}</span>`
          + (c.vazio ? ' <span class="flag off">form. vazio</span>' : '')
        : '<span class="ign">—</span>'}</td>
      <td class="num">${fmt(c.perguntas)}</td>
    </tr>`;
  }).join('');

  const naoMedidos = S.items.filter(i => !i._.vol.medido).length;

  return `<div class="page">
    <div class="page-head">
      <h2>Volume por item</h2>
      <p>Quantos chamados cada item gerou, para decidir o que atacar primeiro.
         As colunas de complexidade e conversacional estão aqui porque volume
         sozinho não decide: muito volume com muita complexidade é o que dói,
         muito volume com pouca é ganho rápido.</p>
    </div>

    <div class="vol-strip">
      <div class="vs"><div class="l">${esc(win.lbl)}</div><div class="v">${fmt(S.items.reduce((a, i) => a + i._.vol[k], 0))}</div><div class="s">chamados somados</div></div>
      <div class="vs"><div class="l">Concentração</div><div class="v">${T.volTop10}%</div><div class="s">do volume nos 10 maiores</div></div>
      <div class="vs"><div class="l">Bloqueados na VA</div><div class="v">${T.volBloqPct}%</div><div class="s">do volume em ${fmt(T.convBloq)} itens bloqueados</div></div>
      <div class="vs"><div class="l">Sem medição</div><div class="v">${fmt(naoMedidos)}</div><div class="s">itens sem campo de origem</div></div>
    </div>


    <div class="tbl-scroll"><table class="tbl vol-tbl">
      <thead><tr>
        <th>#</th><th>Item</th><th>${esc(win.lbl)}</th><th>Desde sempre</th>
        <th>Share</th><th>Complexidade</th><th>Conversacional</th><th>Perguntas</th>
      </tr></thead>
      <tbody>${linhas || '<tr><td colspan="8"><span class="ign">Nada encontrado.</span></td></tr>'}</tbody>
    </table></div>
  </div>`;
}

/* ---------- aba Conversacional ---------- */
/* uma aba que depende de bloco ausente diz isso, em vez de desenhar zeros */
function semDados(titulo, porque) {
  return `<div class="page">
    <div class="page-head"><h2>${esc(titulo)}</h2></div>
    <div class="note"><div class="t">Sem dado neste arquivo</div>${porque}</div>
  </div>`;
}

function convBanner() {
  const T = S.totals;
  return `<div class="conv-banner">
    <div class="cb-dist">
      ${['apto', 'com_ressalvas', 'bloqueado'].map(v => {
        const m = convMeta(v);
        const n = S.items.filter(i => i._.conv.veredito === v).length;
        const pct = S.items.length ? Math.round((n / S.items.length) * 100) : 0;
        return `<div class="cbi ${m.cls}">
          <div class="n">${fmt(n)}</div>
          <div class="l">${esc(m.lbl)}</div>
          <div class="p">${pct}% dos itens · ${T.volPorVeredito[v]}% do volume</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function convCard(i) {
  const open = S.open.has(i.sys_id);
  const c = i._.conv, v = i._.vol, m = convMeta(c.veredito);

  const lista = (arrr, tipo) => arrr.length
    ? `<div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>O quê</th><th>Detalhe</th><th>Onde</th></tr></thead>
        <tbody>${arrr.map(b => `<tr>
          <td><span class="flag ${tipo === 'bloq' ? 'req' : 'ro'}">${esc(codeLabel(b.code))}</span></td>
          <td>${esc(b.detail || '—')}</td>
          <td>${b.onde ? `<code>${esc(b.onde)}</code>` : '<span class="ign">o item todo</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`
    : emptySec(tipo === 'bloq' ? 'Nenhum bloqueador.' : 'Nenhum aviso.');

  const body = kv([
    ['Veredito', `<span class="stat ${m.cls}">${esc(m.lbl)}</span>`],
    ['Perguntas', fmt(c.perguntas) + (c.vazio ? ' <span class="flag off">formulário vazio</span>' : '')],
    ['Variáveis ativas', fmt(c.vars)],
    ['Sem conversational label', fmt(c.semLabel) + ' de ' + fmt(c.perguntas)],
    ['Volume (12 meses)', v.medido ? fmt(v.m12) : '<span class="ign">não medido</span>'],
    ['Desligado na instância',
      isTrue(c.declarado.make_item_non_conversational) || isTrue(c.declarado.turn_off_nowassist_conversation)
        ? '<span class="no">Sim</span>' : 'Não'],
    ['sys_id', sysid(i.sys_id), true]
  ])
  + `<div class="cond-wrap"><div class="cl">Bloqueadores (${fmt(c.bloq.length)})</div></div>` + lista(c.bloq, 'bloq')
  + `<div class="cond-wrap" style="margin-top:11px"><div class="cl">Avisos (${fmt(c.avisos.length)})</div></div>` + lista(c.avisos, 'aviso')
  + (c.criterios ? note('Critério da avaliação', c.criterios) : '');

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(i.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(i.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(i.name)}</p>
          <div class="en">${esc(i._.cat || '')}</div></div>
        <span class="stat ${m.cls}">${m.ico()}${esc(m.lbl)}</span>
      </div>
      <div class="ch-meta">
        ${c.vazio ? '<span class="pill excl" title="Zero perguntas e zero variáveis ativas — não há formulário para avaliar">formulário vazio</span>' : ''}
        <span class="pill">${fmt(c.perguntas)} pergunta(s)</span>
        <span class="pill" title="Volume nos últimos 12 meses">${v.medido ? fmt(v.m12) + ' em 12m' : 'volume não medido'}</span>
      </div>
      <div class="badges">
        ${badge('var(--critical)', ['bloqueador', 'bloqueadores'], c.bloq.length)}
        ${badge('var(--warning)',  ['aviso', 'avisos'],            c.avisos.length)}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
}

/* ---------- dentro do card do item ---------- */
function volConvSection(i) {
  const v = i._.vol, c = i._.conv, m = convMeta(c.veredito);
  if (!v.presente && !c.avaliado)
    return emptySec('Este export não traz volume nem avaliação de conversacional para os itens.');
  const janelas = v.medido
    ? `<div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>Janela</th><th>Chamados</th></tr></thead>
        <tbody>
          <tr><td>Últimos 90 dias</td><td class="num">${fmt(v.d90)}</td></tr>
          <tr><td>Últimos 12 meses</td><td class="num">${fmt(v.m12)}</td></tr>
          <tr><td>Desde sempre</td><td class="num"><b>${fmt(v.total)}</b></td></tr>
        </tbody></table></div>`
    : emptySec('O export não encontrou por qual campo contar os chamados deste item, então não houve medição — o que é diferente de não ter demanda.');

  return kv([
    ['Posição por volume', v.medido ? `<b>${fmt(v.rank)}º</b> de ${fmt(S.items.length)}` : '<span class="ign">não medido</span>'],
    ['Share do catálogo', v.medido ? v.share.toFixed(2) + '%' : '<span class="ign">—</span>'],
    v.campo ? ['Contado pelo campo', `<code>${esc(v.campo)}</code> em <code>${esc(v.tabela)}</code>`] : null,
    v.em ? ['Medido em', esc(v.em), true] : null,
    ['Conversacional', c.avaliado
      ? `<span class="stat ${m.cls}">${esc(m.lbl)}</span>`
        + (c.vazio ? ' <span class="flag off">formulário vazio</span>' : '')
      : '<span class="ign">não avaliado neste export</span>'],
    c.avaliado ? ['Bloqueadores / avisos', fmt(c.bloq.length) + ' / ' + fmt(c.avisos.length)] : null
  ])
  + janelas
  + (c.bloq.length
      ? `<div class="cond-wrap" style="margin-top:11px"><div class="cl">O que bloqueia na Virtual Agent</div>${
          c.bloq.map(b => `<span class="pill excl" title="${esc(b.detail || '')}${b.onde ? ' — em ' + esc(b.onde) : ''}">${esc(codeLabel(b.code))}</span>`).join(' ')}
        </div>`
      : '')
  + `<p class="env-note" style="margin-top:12px">O detalhe completo, com o que cada
      bloqueador afeta, está na aba <b>Conversacional</b>.</p>`;
}

/* =========================================================
   SERVICE OFFERING

   Cada item traz um bloco `reference_choices`: a variável de referência que o
   formulário apresenta, o qualifier que a filtra e **a lista de ofertas que ela
   devolve** — cada uma com o registro inteiro: grupo de suporte, SLA, regra de
   aprovação, critério de acesso, status operacional.

   É a parte do catálogo que diz o que acontece *depois* do envio, e é por isso
   que ela mora em Informações do Catálogo e não no entorno: a oferta é escolha
   do formulário, não vizinhança da tabela.

   Um formato anterior trazia `reference_choices` dentro da variável, só com o
   texto de cada opção. Ele **não é mais lido**: o formato novo traz o registro,
   o antigo trazia o rótulo, e manter os dois faria a aba significar duas coisas
   diferentes conforme o arquivo. Um export no formato antigo cai no aviso de
   "sem dado nesta aba".
   ========================================================= */
function buildOffers() {
  const m = new Map();

  /* A oferta é amarrada ao item **pelo objeto**: cada opção do bloco do item
     aponta para o seu registro (`S.offOf`), sem passar por sys_id. Há
     levantamentos montados à mão em que a lista vem sem ids nem querys, e
     procurar a oferta pelo id devolvia vazio — o item tinha as ofertas no
     arquivo e a seção aparecia sem nenhuma. O id só serve para reconhecer a
     *mesma* oferta apresentada por itens diferentes; sem id, a oferta é do item
     que a lista e não se funde com a homônima de outro. */
  S.offOf = new WeakMap();
  S.items.forEach((i, ix) => {
    normRc(i);
    arr(i.reference_choices).forEach(b => arr(b.options).forEach(o => {
      const semId = !has(o.sys_id);
      const id = semId
        ? 'semid:' + ix + ':' + b.reference_table + ':' + String(o.name || '').trim().toLowerCase()
        : String(o.sys_id).toLowerCase();
      if (!m.has(id)) m.set(id, Object.assign({}, o, { sys_id: id, _: { usos: [], semId } }));
      m.get(id)._.usos.push({ item: i, bloco: b });
      S.offOf.set(o, m.get(id));
    }));
  });

  S.offers = [...m.values()];
  S.offerById = new Map();
  S.offBySla = new Map();      // nome do SLA (minúsculo) -> ofertas que o apontam

  S.offers.forEach(o => prepOffer(o));
  S.offers.forEach(o => {
    S.offerById.set(o.sys_id, o);
    if (o._.sla) {
      const k = o._.sla.trim().toLowerCase();
      if (!S.offBySla.has(k)) S.offBySla.set(k, []);
      S.offBySla.get(k).push(o);
    }
  });

  S.items.forEach(i => {
    i._.offers = [...new Set(arr(i.reference_choices).flatMap(b => arr(b.options))
      .map(o => S.offOf.get(o)).filter(Boolean))];
    i._.n.offer = i._.offers.length;
  });
}

/* O bloco `reference_choices` na forma que o resto do código lê: uma lista de
   blocos, cada um com `options` (objetos). Quem monta o levantamento à mão às
   vezes escreve só a lista de ofertas — ou ofertas só com o nome, como texto.
   A normalização é feita uma vez, no lugar, e só quando o formato foge. */
function normRc(rec) {
  const l = rec.reference_choices;
  if (!Array.isArray(l) || !l.length) return;
  const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
  const bloco = x => objeto(x) && Array.isArray(x.options);
  const opcao = x => objeto(x) ? x : { name: String(x == null ? '' : x) };

  if (l.every(bloco) && l.every(b => b.options.every(objeto))) return;

  rec.reference_choices = l.some(bloco)
    ? l.filter(bloco).map(b => Object.assign({}, b, { options: b.options.map(opcao) }))
    : [{ reference_table: 'service_offering', link: '', qualifier_mode: '', filter: '',
         variables: [], total: l.length, options: l.map(opcao) }];
}

/* A chave com que uma oferta é reconhecida entre os dois arquivos: o id quando
   há, o nome quando o levantamento veio sem. */
function offChave(o) {
  const semId = (o._ && o._.semId) || !has(o.sys_id);
  return semId ? 'nome:' + String(o.name || '').trim().toLowerCase()
               : String(o.sys_id).toLowerCase();
}

/* O valor (1 = Operational / Installed, OOB) vale em qualquer idioma; o label
   muda com o idioma da instância (Assaí em pt-BR, ABI em inglês). O label só
   decide quando o arquivo não traz o valor (levantamento montado à mão). */
const OPERACIONAL = new Set(['Operacional', 'Operational']);
const INSTALADO = new Set(['Instalado', 'Installed']);

/* Os campos derivados de uma oferta. Fica à parte porque o arquivo do TO BE
   traz o mesmo registro, e as duas telas precisam lê-lo igual. */
function prepOffer(o) {
  if (!o._) o._ = { usos: [] };
  const u = o._.usos;
  o._.itens = [...new Set(u.map(x => x.item))];
  o._.tabela = u[0] ? (u[0].bloco.reference_table || '') : (o._.tabela || '');
  {
    o._.pai = disp(o.parent);
    o._.grupo = disp(o.support_group);
    o._.sla = disp(o.sla);
    o._.crit = disp(o.u_user_criteria);
    /* "operacional" exige as duas coisas: o ServiceNow separa o ciclo de vida
       do registro (install_status) do estado de operação (operational_status) */
    o._.ativa = (o.operational_status === '1' || OPERACIONAL.has(o.operational_status_label))
             && (o.install_status === '1' || INSTALADO.has(o.install_status_label));
    /* levantamento montado à mão traz só o nome: status em branco é "não
       informado", não "fora de operação" — contar como parada inflaria o alerta */
    o._.semStatus = !has(o.operational_status_label) && !has(o.install_status_label);
    o._.aprova = isTrue(o.u_has_approver) || isTrue(o.u_has_approver_group);
    o._.canais = ['u_request', 'u_incident', 'u_manager', 'u_pdv', 'u_casino']
      .filter(k => isTrue(o[k])).map(k => k.replace(/^u_/, ''));
    o._.blob = [o.name, o.number, o.short_description, o._.pai, o._.grupo, o._.sla, o._.tabela]
      .concat(o._.itens.map(x => x.name)).filter(Boolean).join(' ').toLowerCase();
  }
  return o;
}

/* As ofertas que um registro do entorno cita na condição. É o mesmo tipo de
   vínculo que `citeList()` faz com o item: a condição nomeia o sys_id. */
function offsCitadas(rec, campos) {
  if (!S.offerById || !S.offerById.size) return [];
  const txt = campos.map(f => String(rec[f] || '')).join(' ');
  return [...new Set((txt.match(/[0-9a-f]{32}/gi) || []).map(x => x.toLowerCase()))]
    .map(id => S.offerById.get(id)).filter(Boolean);
}

/* ---------- pedaços de tela ---------- */
const offStat = o => o._.semStatus
  ? '<span class="ign">status não informado</span>'
  : o._.ativa
  ? `<span class="stat good">${ICON.check}operacional</span>`
  : `<span class="stat warn">${ICON.warn}${esc(o.operational_status_label || o.install_status_label || 'não operacional')}</span>`;

function offPills(o) {
  const p = [];
  if (o._.grupo)  p.push(`<span class="pill">${esc(o._.grupo)}</span>`);
  if (o._.sla)    p.push(`<span class="pill kind sla">${esc(o._.sla)}</span>`);
  if (o._.aprova) p.push(`<span class="flag ro">${ICON.lock}aprovação</span>`);
  if (o._.crit)   p.push(`<span class="flag req">acesso restrito</span>`);
  return p.join('') || '<span class="ign">—</span>';
}

/* a tabela de ofertas de um bloco, usada no card do item e no card da oferta */
function offTable(lista) {
  if (!lista.length) return emptySec('Nenhuma oferta nesta lista.');
  const rows = lista.slice()
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'))
    .map(o => `<tr>
      <td>${S.offerById.has(o.sys_id)
          ? `<button class="pill" data-act="goto-rec" data-v="offer" data-id="${esc(o.sys_id)}"
              title="Abrir na aba Service Offering">${esc(o.name || '(sem nome)')}</button>`
          : `<span class="pill" title="Esta oferta não está no arquivo do mapeamento carregado">${esc(o.name || '(sem nome)')}</span>`}</td>
      <td class="mono">${esc(o.number || '—')}</td>
      <td>${o._.semStatus ? '<span class="ign">—</span>'
        : o._.ativa ? '<span class="yes">Operacional</span>'
                      : `<span class="no">${esc(o.operational_status_label || '—')}</span>`}</td>
      <td>${esc(o._.grupo || '—')}</td>
      <td>${esc(o._.sla || '—')}</td>
      <td>${o._.aprova ? '<span class="yes">Sim</span>' : '<span class="ign">—</span>'}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>Oferta</th><th>Número</th><th>Status</th><th>Grupo de suporte</th><th>SLA</th><th>Aprovação</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

/* ---------- a seção dentro do card do item ---------- */
function offSection(i) {
  const blocos = arr(i.reference_choices);
  if (!blocos.length) return emptySec('Este item não apresenta nenhuma lista de ofertas.');

  return blocos.map((b, k) => {
    const vars = arr(b.variables);
    const ops = arr(b.options).map(o => S.offOf.get(o)).filter(Boolean);

    const quem = vars.length
      ? vars.map(v => `<tr>
          <td class="mono">${esc(v.name || '—')}</td>
          <td>${v.origin === 'variable_set'
                ? 'variable set: <b>' + esc(disp(v.variable_set)) + '</b>'
                : '<span class="ign">própria do item</span>'}</td>
          <td>${has(v.reference_qual)
                ? '<code class="clamp" title="' + esc(v.reference_qual) + '">' + esc(v.reference_qual) + '</code>'
                : '<span class="ign">sem qualifier</span>'}</td>
        </tr>`).join('')
      : '';

    const body = kv([
      ['Tabela de referência', esc(b.reference_table || '—'), true],
      ['Campo que liga ao item', esc(b.link || '—'), true],
      ['Tipo de filtro', b.qualifier_mode === 'advanced' ? 'script (advanced)' : 'condição (simple)'],
      has(b.filter) ? ['Filtro', '<code class="clamp" title="' + esc(b.filter) + '">' + esc(b.filter) + '</code>'] : null,
      ['Ofertas devolvidas', fmt(arr(b.options).length)
        + (arr(b.options).length !== num(b.total) ? ` <span class="ign">(o export declara ${esc(b.total)})</span>` : '')]
    ])
    + (quem ? `<div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>Variável que apresenta</th><th>Origem</th><th>Reference qualifier</th></tr></thead>
        <tbody>${quem}</tbody></table></div>` : '')
    + offTable(ops);

    const titulo = vars.length === 1 ? vars[0].name : (b.reference_table || 'lista de referência');
    return subCard(i.sys_id + '|rc:' + k, esc(titulo),
      `<code>${esc(b.reference_table)}</code> &middot; ${fmt(arr(b.options).length)} oferta(s)`,
      `<span class="badge" style="--bc:${C.offer}"><span class="dot"></span><b>${
        ops.filter(o => o._.ativa).length}</b> operacionais</span>`,
      body);
  }).join('');
}

/* ---------- o card da aba ---------- */
function offerCard(o) {
  const open = S.open.has(o.sys_id);
  const body = kv([
    ['Número', esc(o.number || '—'), true],
    ['Serviço pai', esc(o._.pai || '—')],
    ['Status operacional', esc(o.operational_status_label || '—')],
    ['Ciclo de vida', esc(o.install_status_label || '—')],
    ['Ambiente', esc(o.used_for || '—')],
    ['Área', esc(o.u_area || '—')],
    ['Grupo de suporte', esc(o._.grupo || '—')],
    o._.sla ? ['SLA', esc(o._.sla)] : null,
    ['Exige aprovação', o._.aprova
      ? 'Sim' + (isTrue(o.u_has_approver_group) ? ' (grupo)' : '')
        + (has(o.u_approval_sequence) ? ' · sequência: ' + esc(o.u_approval_sequence) : '')
      : '<span class="ign">não</span>'],
    o._.crit ? ['Critério de acesso', esc(o._.crit)] : null,
    has(o.u_locations) ? ['Locais', esc(disp(o.u_locations))] : null,
    has(o.u_flow_task) ? ['Flow de task', esc(disp(o.u_flow_task))] : null,
    o._.canais.length ? ['Canais', o._.canais.map(c => `<span class="pill">${esc(c)}</span>`).join('')] : null,
    ['Atualizada em', esc(o.sys_updated_on || '—'), true],
    o._.semId ? ['sys_id', '<span class="ign">o arquivo não traz — a oferta foi lida da lista do item</span>']
              : ['sys_id', sysid(o.sys_id), true]
  ])
  + (has(o.short_description) && o.short_description !== o.name ? note('Descrição', stripHtml(o.short_description)) : '')
  + (has(o.description) ? note('Detalhe', stripHtml(o.description)) : '')
  + `<div class="cond-wrap"><div class="cl">Apresentada por</div>${
      o._.usos.map(u => `<button class="pill" data-act="goto" data-id="${esc(u.item.sys_id)}"
        title="Abrir este item na aba Itens">${esc(u.item.name)}</button>`).join(' ')}</div>`;

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(o.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(o.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(o.name || '(sem nome)')}</p>
          <div class="en">${esc(o._.pai || o._.tabela)}</div></div>
        ${offStat(o)}
      </div>
      <div class="ch-meta">
        <span class="badge" style="--bc:${C.offer}"><span class="dot"></span>${esc(o.number || '—')}</span>
        ${offPills(o)}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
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
function barChart(title, cap, rows, topN, pillFn) {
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
    const un = (r.unit === 'itens' && r.value === 1) ? 'item' : (r.unit || '');
    return `<button class="bar-row" data-act="bar" data-key="${esc(key)}" aria-expanded="${open}">
      ${ICON.chev}
      <div class="cat" title="${esc(r.label)}">${esc(r.label)}</div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${pct.toFixed(1)}%${r.muted ? ';background:#1c5cab' : ''}"></div>
        <span class="bar-val">${fmt(r.value)}</span>
      </div>
      <div class="tip">${esc(r.label)} — <b>${fmt(r.value)}</b> ${esc(un)} (${share}%)</div>
    </button>`
    + (open ? `<div class="bar-detail">${(pillFn || itemPills)(r.items || [])}</div>` : '');
  }).join('');
  return `<div class="chart"><h3>${esc(title)}</h3><p class="cap">${esc(cap)}</p><div class="bars">${bars}</div></div>`;
}

const TILES = [
  { k: 'vars',  c: C.vars,  lbl: 'Variáveis do item',    val: T => T.vars,      sub: T => '+' + fmt(T.vsVars) + ' em variable sets' },
  { k: 'vsets', c: C.vsets, lbl: 'Variable Sets',        val: T => T.vsets,     sub: T => fmt(T.vsetsShared) + ' reaproveitados' },
  { k: 'uip',   c: C.uip,   lbl: 'UI Policies',          val: T => T.uip,       sub: T => '+' + fmt(T.vsUip) + ' em variable sets' },
  { k: 'cs',    c: C.cs,    lbl: 'Client Scripts',       val: T => T.cs,        sub: T => '+' + fmt(T.vsCs) + ' em variable sets' },
  { k: 'flow',  c: C.flow,  lbl: 'Flows acionados',      val: T => T.flows,     sub: T => fmt(T.flowsLive) + ' com execução' },
  { k: 'offer', c: C.offer, lbl: 'Service Offerings',    val: T => T.offers,
    sub: T => T.offers
      ? fmt(T.offerOps) + ' operacionais · ' + fmt(T.offerGrupos) + ' grupos de suporte'
      : 'o export não traz reference_choices' },
  { k: 'crit',  c: C.crit,  lbl: 'Restrições de acesso', val: T => T.critLinks,
    sub: T => fmt(T.itemsRestr) + ' itens restritos' + (T.critDupes ? ' · ' + fmt(T.critDupes) + ' vínculos duplicados' : '') }
];

/* O entorno é outro assunto e fica num grupo à parte, com uma cor só —
   a escala categórica dos componentes não é reordenada nem estendida.
   Clicar leva para a aba, que já é o detalhamento. */
const ENV_TILES = [
  { v:'sla',    ico:() => ICON.clock, lbl:'SLA e OLA',    val:T => T.slas,
    sub:T => fmt(T.sla) + ' SLA · ' + fmt(T.ola) + ' OLA · ' + fmt(T.slasOn) + ' ativos' },
  { v:'notif',  ico:() => ICON.bell,  lbl:'Notificações', val:T => T.notifs,
    sub:T => fmt(T.notifsOn) + ' ativas · ' + fmt(T.notifsCite) + ' citam item' },
  { v:'rep',    ico:() => ICON.chart, lbl:'Reports',      val:T => T.reports,
    sub:T => fmt(T.reportsCite) + ' citam item' },
  { v:'portal', ico:() => ICON.globe, lbl:'Portais',      val:T => T.portals,
    sub:T => T.semPortal ? fmt(T.semPortal) + ' catálogo(s) sem portal' : 'todos os catálogos cobertos' },
];

const ESTR_TILES = [
  { v:'tables', ico:() => ICON.svc,   lbl:'Tabelas de destino', val:T => T.tabelas,
    sub:T => 'para onde os itens gravam' },
  { v:'vol',    ico:() => ICON.chart, lbl:'Volume',             val:T => T.volPresentes ? T.volTotal : 0,
    sub:T => T.volPresentes
      ? 'chamados · ' + T.volTop10 + '% nos 10 maiores'
      : 'o export não traz volume' },
  { v:'conv',   ico:() => ICON.bell,  lbl:'Bloqueados na VA',   val:T => T.convAvaliados ? T.convBloq : 0,
    sub:T => T.convAvaliados
      ? 'itens · ' + T.volBloqPct + '% do volume'
      : 'o export não traz conversacional' }
];

/* Padrões de set do cliente. "ausente" é o ponto de atenção; "variante" é um
   set customizado fazendo o papel do padrão (ex.: "User Data Tix", "Service Data"). */
const PADRAO_ST = {
  ausente:       { lbl: 'fora do padrão', cls: 'req' },
  variante:      { lbl: 'variante',       cls: 'ro'  },
  ok:            { lbl: 'no padrão',      cls: 'map' },
  nao_se_aplica: { lbl: 'não se aplica',  cls: 'off' }
};
const PADRAO_COR = '#d03b3b';

/* os padrões declarados no export, na ordem em que aparecem */
function padroesDoExport() {
  const m = new Map();
  S.items.forEach(i => (i._.padroes || []).forEach(p => {
    if (!m.has(p.id)) m.set(p.id, { id: p.id, set: p.standard_set || {}, n: {} });
    const x = m.get(p.id);
    x.n[p.status] = (x.n[p.status] || 0) + 1;
  }));
  return [...m.values()];
}
const padraoTitulo = p => (p.standard_set && p.standard_set.title) || p.id;
const varTitulos = p => arr(p.variants).map(v => v.title || v.sys_id).join(', ');

/* a marca curta do card e do detalhe */
function padraoFlag(p) {
  const t = padraoTitulo(p);
  if (p.status === 'ausente')
    return `<span class="flag req" title="O item não usa o variable set padrão &quot;${esc(t)}&quot; nem uma variante dele">sem ${esc(t)}</span>`;
  if (p.status === 'variante')
    return `<span class="flag ro" title="Usa um set customizado no lugar do padrão &quot;${esc(t)}&quot;">${esc(t)}: variante ${esc(varTitulos(p))}</span>`;
  return '';
}

/* bloco do detalhe do item: o que vale para ele em cada padrão */
function padroesNota(i) {
  if (!i._.padroes.length) return '';
  const linhas = i._.padroes.map(p => {
    const st = PADRAO_ST[p.status] || { lbl: p.status, cls: 'off' };
    const extra = [
      p.status === 'ausente' ? 'o item não usa o set padrão nem uma variante' : '',
      arr(p.variants).length ? 'variante: ' + varTitulos(p) : '',
      arr(p.applies_because).length && p.status !== 'nao_se_aplica' ? 'vale porque: ' + arr(p.applies_because).join('; ') : ''
    ].filter(Boolean).join(' · ');
    return `<div style="margin-top:4px"><span class="flag ${st.cls}">${esc(st.lbl)}</span> <b>${esc(padraoTitulo(p))}</b>${extra ? ' <span class="ign">' + esc(extra) + '</span>' : ''}</div>`;
  }).join('');
  return `<div class="note${i._.foraPadrao.length ? ' alert' : ''}"><div class="t">Padrões de variable set do cliente${
    i._.foraPadrao.length ? ' — ponto de atenção' : ''}</div>${linhas}</div>`;
}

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

  const envTiles = ENV_TILES.map(t => `<button class="tile env" style="--tc:${C.env}"
      data-act="tab" data-v="${t.v}" title="Abrir a aba ${esc(t.lbl)}">
      ${CARET}
      <div class="lbl">${t.ico()}${esc(t.lbl)}</div>
      <div class="val">${fmt(t.val(T))}</div>
      <div class="sub">${esc(t.sub(T))}</div>
    </button>`).join('');

  const estrTiles = ESTR_TILES.map(t => `<button class="tile env" style="--tc:${C.env}"
      data-act="tab" data-v="${t.v}" title="Abrir a aba ${esc(t.lbl)}">
      ${CARET}
      <div class="lbl">${t.ico()}${esc(t.lbl)}</div>
      <div class="val">${fmt(t.val(T))}</div>
      <div class="sub">${esc(t.sub(T))}</div>
    </button>`).join('');

  const padroes = padroesDoExport();
  const padraoTiles = padroes.map(p => {
    const aplica = S.items.length - (p.n.nao_se_aplica || 0);
    return `<button class="tile" style="--tc:${PADRAO_COR}" data-act="tile" data-k="std:${esc(p.id)}"
      aria-pressed="${S.tile === 'std:' + p.id}" title="Ver os itens fora do padrão">
      ${CARET}
      <div class="lbl"><span class="dot"></span>Sem ${esc(p.set.title || p.id)}</div>
      <div class="val">${fmt(p.n.ausente || 0)}</div>
      <div class="sub">${esc(fmt(p.n.variante || 0) + ' com variante · ' + fmt(p.n.ok || 0) + ' no padrão'
        + (p.n.nao_se_aplica ? ' · vale para ' + fmt(aplica) + ' itens' : ''))}</div>
    </button>`;
  }).join('');
  const padraoAberto = S.tile && S.tile.startsWith('std:');

  const byCat = new Map();
  S.items.forEach(i => {
    const k = i._.cat || '(sem categoria)';
    if (!byCat.has(k)) byCat.set(k, []);
    byCat.get(k).push(i);
  });
  const catChart = barChart('Itens por categoria',
    'Distribuição dos ' + fmt(T.items) + ' itens analisados. Clique numa barra para ver quais são.',
    [...byCat].map(([label, items]) => ({ label, value: items.length, items, unit: 'itens' })), 8);

  /* a volumetria das ofertas: quantas cada item apresenta, com o volume de
     chamados ao lado — é o cruzamento que diz onde a lista pesa de verdade */
  const comOff = S.items.filter(i => i._.n.offer);
  const offChart = comOff.length
    ? barChart('Service offerings por item',
        fmt(T.offers) + ' ofertas em ' + fmt(T.offerItens) + ' itens. Clique numa barra para ver quais são.',
        comOff.slice().sort((a, b) => b._.n.offer - a._.n.offer)
          .map(i => ({ label: i.name, value: i._.n.offer, items: i._.offers, unit: 'ofertas' })), 8,
        ofs => textPills(ofs.map(o => o.name)))
    : '';

  const shared = S.vsets.filter(v => v._.users.length > 1)
    .map(v => ({ label: v.title || v.internal_name, value: v._.users.length, items: v._.users, unit: 'itens' }));
  const sharedChart = shared.length
    ? barChart('Variable Sets mais reaproveitados',
        'Em quantos itens cada conjunto de variáveis aparece. Clique numa barra para ver em quais.', shared, 8)
    : '';

  $('#overview').innerHTML = `
    <div class="ov-head"><h2>Visão geral</h2><div class="ov-head-sp"></div><button class="btn sm xls" data-act="xlsx" title="Baixar .xlsx com item, variáveis, variable sets, UI policies, ações, client scripts e flows"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>Exportar catálogo (.xlsx)</button></div>
    <div class="ov-grid">
      <div class="hero">
        <div class="lbl">Itens de catálogo analisados</div>
        <div class="val">${fmt(T.items)}</div>
        <div class="meta"><b>${fmt(T.cats)}</b> categorias &middot; <b>${fmt(T.catalogs)}</b> catálogo(s)<br>
          <b>${fmt(T.execs)}</b> execuções de flow observadas<br>
          em <b>${fmt(T.tabelas)}</b> tabela(s) de caso${
            T.offers ? '<br><b>' + fmt(T.offerItens) + '</b> itens apresentam service offering'
              + (T.volTotal ? ', com <b>' + Math.round(T.offerVol / T.volTotal * 100) + '%</b> dos chamados' : '')
            : ''}</div>
      </div>
      ${catChart}
    </div>
    <div class="tiles">${tiles}</div>
    ${S.tile && !padraoAberto ? tileDetail(S.tile) : ''}
    ${padroes.length ? `<div class="ov-sub">Padrões do cliente — variable sets que o cliente definiu como padrão (avaliação do levantamento)</div>
    <div class="tiles">${padraoTiles}</div>
    ${padraoAberto ? tileDetail(S.tile) : ''}` : ''}
    <div class="ov-sub">Entorno — o que existe em volta dos itens, nas tabelas de caso</div>
    <div class="tiles">${envTiles}</div>
    <div class="ov-sub">Estrutural — destino, demanda e prontidão para a Virtual Agent</div>
    <div class="tiles">${estrTiles}</div>
    ${offChart ? '<div style="margin-top:14px">' + offChart + '</div>' : ''}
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

  else if (kind === 'offer') {
    title = 'Service offerings por item';
    hint = `${fmt(T.offers)} ofertas, apresentadas por ${fmt(T.offerItens)} itens. `
      + fmt(T.offerOps) + ' estão operacionais e ' + fmt(S.offers.filter(o => !o._.ativa && !o._.semStatus).length) + ' não'
      + (S.offers.some(o => o._.semStatus) ? '; ' + fmt(S.offers.filter(o => o._.semStatus).length) + ' sem status informado.' : '.');
    const comOff = S.items.filter(i => i._.n.offer)
      .slice().sort((a, b) => b._.n.offer - a._.n.offer);
    rows = comOff.map(i => drow(i.name, i._.n.offer,
      textPills(i._.offers.slice()
        .sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'))
        .map(o => o.name + (o._.ativa || o._.semStatus ? '' : ' — não operacional'))),
      i._.vol.medido ? fmt(i._.vol.m12) + ' chamados em 12 meses' : i._.cat)).join('');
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

  else if (kind.startsWith('std:')) {
    const id = kind.slice(4);
    const daqui = S.items.map(i => ({ i, p: i._.padroes.find(p => p.id === id) })).filter(x => x.p);
    const de = st => daqui.filter(x => x.p.status === st).map(x => x.i);
    const t = daqui.length ? padraoTitulo(daqui[0].p) : id;
    const aplica = daqui.filter(x => x.p.status !== 'nao_se_aplica').length;
    title = `Padrão do cliente: variable set "${t}"`;
    hint = `Vale para ${fmt(aplica)} de ${fmt(S.items.length)} itens. ${fmt(de('ausente').length)} não usam o set nem variante, `
      + `${fmt(de('variante').length)} usam um set customizado no lugar e ${fmt(de('ok').length)} seguem o padrão. `
      + 'Avaliação do levantamento contra a regra do cliente, não campo da instância.';
    const porVariante = new Map();
    daqui.filter(x => x.p.status === 'variante').forEach(x => {
      const k = varTitulos(x.p) || '(sem nome)';
      if (!porVariante.has(k)) porVariante.set(k, []);
      porVariante.get(k).push(x.i);
    });
    rows = [
      de('ausente').length ? drow('Fora do padrão', de('ausente').length, itemPills(de('ausente')), `não usam "${t}" nem variante`) : '',
      ...[...porVariante].map(([v, its]) => drow('Variante: ' + v, its.length, itemPills(its), `no lugar de "${t}"`)),
      de('ok').length ? drow('No padrão', de('ok').length, itemPills(de('ok')), `usam "${t}"`) : ''
    ].join('');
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
   EXPORTAÇÃO PARA EXCEL

   Só o catálogo: item, variáveis, variable sets, UI policies, ações de policy,
   client scripts e flows acionados. O entorno (SLA, notificações, reports,
   portais) e a volumetria ficam de fora de propósito — quem usa a planilha está
   remontando formulário, não medindo demanda.

   Um .xlsx é um ZIP de XMLs. Não existe biblioteca aqui por decisão de projeto
   (a tela abre por file://, sem build e sem rede), então o ZIP é montado à mão:
   CRC32, cabeçalho local, diretório central. A compressão usa CompressionStream
   quando o navegador tem, e grava sem compactar quando não tem.
   ========================================================= */

let CRCT;
function crc32(buf) {
  if (!CRCT) {
    CRCT = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      CRCT[n] = c >>> 0;
    }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRCT[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

async function deflateRaw(bytes) {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch (e) { return null; }
}

/* entradas: [{ name, data:Uint8Array }] */
async function zipBytes(entries) {
  const te = new TextEncoder();
  const chunks = [], dir = [];
  let off = 0;

  for (const e of entries) {
    const nm = te.encode(e.name);
    const crc = crc32(e.data);
    const def = await deflateRaw(e.data);
    const comp = (def && def.length < e.data.length) ? def : e.data;
    const method = comp === e.data ? 0 : 8;

    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true);     lh.setUint16(8, method, true);
    lh.setUint16(10, 0, true);         lh.setUint16(12, 0x0021, true);  /* 1980-01-01 */
    lh.setUint32(14, crc, true);
    lh.setUint32(18, comp.length, true); lh.setUint32(22, e.data.length, true);
    lh.setUint16(26, nm.length, true);   lh.setUint16(28, 0, true);

    chunks.push(new Uint8Array(lh.buffer), nm, comp);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);     cd.setUint16(10, method, true);
    cd.setUint16(12, 0, true);         cd.setUint16(14, 0x0021, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, comp.length, true); cd.setUint32(24, e.data.length, true);
    cd.setUint16(28, nm.length, true);
    cd.setUint32(42, off, true);
    dir.push(new Uint8Array(cd.buffer), nm);

    off += 30 + nm.length + comp.length;
  }

  const dirLen = dir.reduce((a, b) => a + b.length, 0);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true);
  eo.setUint16(8, entries.length, true); eo.setUint16(10, entries.length, true);
  eo.setUint32(12, dirLen, true);        eo.setUint32(16, off, true);

  return new Blob(chunks.concat(dir, [new Uint8Array(eo.buffer)]),
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- XML das planilhas ---------- */
const XESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' };
/* o Excel recusa caracteres de controle, e o limite da célula é 32.767 */
const xesc = s => String(s == null ? '' : s).slice(0, 32000)
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
  .replace(/[&<>"]/g, c => XESC[c]);

const COL_A = n => {
  let s = '';
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
};

function sheetXml(cols, rows, faixa) {
  const cel = (c, r, v, s) => {
    const ref = COL_A(c) + r, st = s ? ' s="' + s + '"' : '';
    if (v === '' || v == null) return s ? '<c r="' + ref + '"' + st + '/>' : '';
    return typeof v === 'number' && isFinite(v)
      ? '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>'
      : '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
  };
  const linha = (vals, r, st) => '<row r="' + r + '">'
    + vals.map((v, c) => cel(c, r, v, typeof st === 'function' ? st(c) : st)).join('') + '</row>';

  /* largura pela maior célula vista, com teto — a planilha abre legível */
  const larg = cols.map((c, n) => {
    let w = String(c).length;
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i][n];
      if (v != null) w = Math.max(w, String(v).length);
    }
    return '<col min="' + (n + 1) + '" max="' + (n + 1) + '" width="'
      + Math.min(Math.max(w + 2, 9), 52) + '" customWidth="1"/>';
  }).join('');

  /* com faixa são duas linhas de cabeçalho: a banda mesclada e os nomes */
  const nCab = faixa ? 2 : 1;
  const ult = COL_A(cols.length - 1) + (rows.length + nCab);

  let cab, merge = '';
  if (faixa) {
    const banda = new Array(cols.length).fill('');
    faixa.bandas.forEach(b => { banda[b.ini] = b.lbl; });
    cab = '<row r="1">' + banda.map((v, c) => {
      const b = faixa.bandas.filter(x => c >= x.ini && c <= x.fim)[0];
      return cel(c, 1, v, b ? b.s : 0);
    }).join('') + '</row>' + linha(cols, 2, c => faixa.s[c]);

    const ms = faixa.bandas.filter(b => b.fim > b.ini)
      .map(b => '<mergeCell ref="' + COL_A(b.ini) + '1:' + COL_A(b.fim) + '1"/>');
    if (ms.length) merge = '<mergeCells count="' + ms.length + '">' + ms.join('') + '</mergeCells>';
  } else {
    cab = linha(cols, 1, 1);
  }

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<dimension ref="A1:' + ult + '"/>'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + nCab + '" topLeftCell="A'
    + (nCab + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + '<sheetFormatPr defaultRowHeight="15"/>'
    + '<cols>' + larg + '</cols>'
    + '<sheetData>' + cab + rows.map((v, i) => linha(v, i + nCab + 1, 0)).join('') + '</sheetData>'
    + '<autoFilter ref="A' + nCab + ':' + ult + '"/>'
    + merge
    + '</worksheet>';
}

const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  + '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font>'
  + '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
  + '<font><b/><sz val="11"/><color rgb="FF333333"/><name val="Calibri"/></font></fonts>'
  + '<fills count="9"><fill><patternFill patternType="none"/></fill>'
  + '<fill><patternFill patternType="gray125"/></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF2F4A6B"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF2E75B6"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFED7D31"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFFFE699"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FFA4703F"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF1F7A6B"/><bgColor indexed="64"/></patternFill></fill>'
  + '<fill><patternFill patternType="solid"><fgColor rgb="FF6B4A8A"/><bgColor indexed="64"/></patternFill></fill></fills>'
  + '<borders count="1"><border/></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="13"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="2" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="7" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="7" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'
  + '<xf numFmtId="0" fontId="1" fillId="8" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="0" fontId="1" fillId="8" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
  + '</styleSheet>';

async function workbook(abas) {
  const te = new TextEncoder();
  const n = abas.length;
  const seq = Array.from({ length: n }, (_, k) => k + 1);

  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + seq.map(k => '<Override PartName="/xl/worksheets/sheet' + k + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
    + '</Types>';

  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '</Relationships>';

  const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheets>' + abas.map((a, k) => '<sheet name="' + xesc(a.nome) + '" sheetId="' + (k + 1) + '" r:id="rId' + (k + 1) + '"/>').join('') + '</sheets>'
    + '</workbook>';

  const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + seq.map(k => '<Relationship Id="rId' + k + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + k + '.xml"/>').join('')
    + '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    + '</Relationships>';

  return zipBytes([
    { name: '[Content_Types].xml',        data: te.encode(ct) },
    { name: '_rels/.rels',                data: te.encode(rels) },
    { name: 'xl/workbook.xml',            data: te.encode(wb) },
    { name: 'xl/_rels/workbook.xml.rels', data: te.encode(wbRels) },
    { name: 'xl/styles.xml',              data: te.encode(STYLES) }
  ].concat(abas.map((a, k) => ({
    name: 'xl/worksheets/sheet' + (k + 1) + '.xml',
    data: te.encode(sheetXml(a.cols, a.rows, a.faixa))
  }))));
}

/* ---------- layout de formulário (abas Itens e Variable Sets) ----------
   Uma linha por elemento do formulário, na ordem em que ele aparece, com a
   identidade do dono só na primeira linha do bloco. É a planilha que se lê de
   cima para baixo como quem preenche o formulário, e não um inventário de
   objetos soltos. */

const MULTI = '(Mais de uma Regra de Apresentação)';

/* "Reference [8]" — o rótulo com o código do tipo, que é como o ServiceNow
   identifica o campo quando alguém for recriar o item */
const xlTipo = v => (v.type_label ? v.type_label + (v.type ? ' [' + v.type + ']' : '') : (v.type || ''));

const xlOpcoes = v => arr(v.question_choices).filter(c => !isTrue(c.inactive))
  .sort((a, b) => num(a.order) - num(b.order)).map(c => c.text).join(',');

/* variável afetada -> ações de policy que agem sobre ela, com a policy junto */
function xlAcoes(policies) {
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
function xlCampo(tok) {
  const id = String(tok || '').replace(/^IO:/, '');
  const v = S.varById.get(id);
  return v ? (v.question_text || v.name || id) : id;
}

/* O valor comparado. Numa lista de opções o dado guarda o código ("1", "2") e
   a planilha mostraria um número sem sentido — aqui ele vira o texto da opção. */
function xlValor(tok, campo) {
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
const xlLiga = (cls, f) => cls
  .map((c, k) => (k ? (c.join === 'or' ? ' ou ' : ' e ') : '') + f(c)).join('');

/* As seis colunas de regra de uma variável.

   Com mais de uma policy agindo sobre a mesma variável a linha **não** se
   repete: as colunas de condição viram um aviso. Os três estados ainda são
   resumidos, porque na maioria das vezes as policies concordam — quando não
   concordam (179 das 587 variáveis com duas ou mais ações no export de
   setembro) a célula diz "Sim/Não" em vez de escolher uma. */
function xlRegras(lista) {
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
function xlFlags(v, lista) {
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
const xlVarCols = (v, ofs) => [xlTipo(v), v.question_text || '', v.reference || '',
  v.default_value || '', v.reference_qual || '', v.example_text || '', xlOpcoes(v),
  (ofs && ofs.get(v.sys_id) || []).join(',')];

/* variável -> nomes das ofertas que ela devolve *neste* item */
function xlOfertas(i) {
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

function xlFormItem(i, out, F) {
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

function xlFormVset(vs, out, comp) {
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
const FAIXA_ITEM = {
  bandas: [
    { lbl:'Estrutura do Item', ini:0,  fim:6,  s:5 },
    { lbl:'Service Offering',  ini:7,  fim:9,  s:8 },
    { lbl:'Variáveis',         ini:10, fim:24, s:6 },
    { lbl:'Flows',             ini:25, fim:25, s:1 }
  ],
  s: [2,2,2,2,2,2,2, 7,7,7, 3,3,3,3,3,3,3,3,3, 4,4,4,4,4,4, 1]
};

const FAIXA_VSET = {
  bandas: [
    { lbl:'Estrutura do Variable Set', ini:0, fim:3,  s:5 },
    { lbl:'Variáveis',                 ini:4, fim:17, s:6 }
  ],
  s: [2,2,2,2, 3,3,3,3,3,3,3,3, 4,4,4,4,4,4]
};

const FAIXA_VSET_C = {
  bandas: [
    { lbl:'Estrutura do Variable Set', ini:0, fim:3,  s:5 },
    { lbl:'Variáveis',                 ini:4, fim:14, s:6 }
  ],
  s: FAIXA_VSET.s.slice(0, 15)
};

const COLS_ITEM = ['Tabela','Nome do Item','Descrição Resumida','Descrição','Catálogo','Categoria',
  'Taxonomia','Service Offering','SLA','Grupo de Atribuição',
  'Tipo','Variable Set','Questão','Tabela de Ref.','Valor Padrão','Query',
  'Texto de Exemplo','Opções','Opções da Referência','Obrigatório','Visível','Apenas Leitura',
  'Regras de Apresentação - Campo','Regras de Apresentação - Query',
  'Regras de Apresentação - Valores','Flows acionados'];

const COLS_VSET = ['Título','Nome Interno','Descrição','Ordem','Tipo','Questão','Tabela de Ref.',
  'Valor Padrão','Query','Texto de Exemplo','Opções','Opções da Referência','Obrigatório','Visível','Apenas Leitura',
  'Regras de Apresentação - Campo','Regras de Apresentação - Query',
  'Regras de Apresentação - Valores'];

/* ---------- as abas ---------- */
const SN = v => isTrue(v) ? 'Sim' : 'Não';
const tri3 = v => isTrue(v) ? 'Sim' : v === 'false' ? 'Não' : '—';

/* variable sets do item, na ordem do formulário, com o rótulo de origem.

   Quem resolve o link é a fonte: no mapeamento é o sys_id; no TO CREATE os ids
   foram a zero de propósito e só o título resolve. */
function xlSets(i, F) {
  return arr(i.catalog_variable_sets).slice().sort((a, b) => num(a.order) - num(b.order))
    .map(l => {
      const vs = F.vset(l);
      return { l, vs, origem: vs ? (vs.title || vs.internal_name) : disp(l.variable_set) };
    });
}

function xlPolRow(i, origem, p) {
  return [
    i.name, i.sys_id, origem, p.short_description || '(sem descrição)', num(p.order),
    SN(p.active), isTrue(p.on_load) ? 'Carregamento' : 'Mudança', policyScopes(p),
    p.catalog_conditions_label || p.catalog_conditions || '',
    arr(p.ui_policy_actions).length, p.sys_id || ''
  ];
}

function xlActRows(i, origem, p) {
  return arr(p.ui_policy_actions).slice().sort((a, b) => num(a.order) - num(b.order)).map(a => [
    i.name, i.sys_id, origem, p.short_description || '(sem descrição)', num(a.order),
    a.variable || a.sys_name || '', tri3(a.visible), tri3(a.mandatory), tri3(a.disabled),
    isTrue(a.cleared) ? 'Sim' : '—', a.value || '', a.sys_id || ''
  ]);
}

function xlCsRow(i, origem, c) {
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
function xlAbas(F) {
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

/* entregar um arquivo ao navegador — serve ao .xlsx e ao JSON para criar */
function baixar(nome, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

let exportando = false;
async function exportarExcel(F) {
  if (exportando) return;
  exportando = true;
  toast('Montando a planilha…');
  try {
    const abas = xlAbas(F);
    const blob = await workbook(abas);
    const base = String(F.nome).replace(/[^\w.-]+/g, '-');
    baixar('catalogo-' + base + '-' + new Date().toISOString().slice(0, 10) + '.xlsx', blob);
    toast(fmt(abas.reduce((s, x) => s + x.rows.length, 0)) + ' linhas em ' + abas.length + ' abas');
  } catch (e) {
    toast('Não consegui gerar o arquivo: ' + e.message);
  } finally {
    exportando = false;
  }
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
function renderFilters(shown, totalN, unit) {
  const el = $('#filters');
  // sem oferta nenhuma a aba vira um aviso, e um seletor vazio em cima dele não ajuda
  if (S.view === 'crit' || S.view === 'portal' || S.view === 'tables'
      || (S.view === 'offer' && !S.offers.length)) { el.classList.add('hide'); fsig = ''; return; }
  el.classList.remove('hide');

  const label = `${fmt(shown)} de ${fmt(totalN)} ${unit}`;

  // só reconstrói a barra quando algum controle muda; senão atualiza o contador
  // todo filtro novo precisa entrar aqui, senão o seletor não redesenha quando o valor muda por código
  const sig = [S.view, S.cat, S.catalog, S.cx, S.restr, S.padrao, S.sort, S.vsSort, S.vsType,
    S.flowTable, S.flowExec, S.flowLink, S.flowSort,
    S.tbStatus, S.tbAcao, S.tbCx, S.tbMotivo, S.tbSort,
    S.slaKind, S.slaTable, S.slaActive, S.slaLink, S.slaSort,
    S.nTable, S.nActive, S.nGen, S.nLink, S.nSort,
    S.rTable, S.rType, S.rLink, S.rSort,
    S.offStat, S.offSla, S.offAprov, S.offSort, S.slaOff, S.nOff, S.rOff,
    S.volWin, S.volSort, S.volMed,
    S.convVer, S.convCode, S.convForm, S.convSort,
    S.per, S.open.size > 0].join('|');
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
      ${padroesDoExport().length ? `<select class="sel" data-f="padrao">
        <option value="">Padrões do cliente: todos</option>
        <option value="fora"${S.padrao === 'fora' ? ' selected' : ''}>Fora de algum padrão</option>
        ${padroesDoExport().map(p => ['ausente', 'variante'].map(st => {
          const v = st + ':' + p.id;
          return `<option value="${esc(v)}"${S.padrao === v ? ' selected' : ''}>${st === 'ausente' ? 'Sem' : 'Variante de'} ${esc(p.set.title || p.id)} (${fmt(p.n[st] || 0)})</option>`;
        }).join('')).join('')}
      </select>` : ''}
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
        <option value="vol"${S.sort === 'vol' ? ' selected' : ''}>Maior volume (12 meses)</option>
        <option value="conv"${S.sort === 'conv' ? ' selected' : ''}>Bloqueados na VA primeiro</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      <button class="btn sm" data-f="expandAll">${S.open.size ? 'Recolher tudo' : 'Expandir tudo'}</button>
      ${perSel}`;
  } else if (S.view === 'tobeCat') {
    el.innerHTML = `
      <select class="sel" data-f="tbStatus">
        <option value="">Todos os desfechos</option>
        ${['conversacional', 'dividido', 'analise_humana'].map(k =>
          `<option value="${k}"${S.tbStatus === k ? ' selected' : ''}>Só ${esc(tbSt(k).lbl.toLowerCase())}</option>`).join('')}
      </select>
      <select class="sel" data-f="tbAcao">
        <option value="">Qualquer ação no registro</option>
        ${['alterar', 'criar', 'manter'].map(k =>
          `<option value="${k}"${S.tbAcao === k ? ' selected' : ''}>Tem item que ${esc(tbAc(k).lbl)}</option>`).join('')}
      </select>
      <select class="sel" data-f="tbCx">
        <option value="">Todas as complexidades de hoje</option>
        ${['Alta', 'Média', 'Baixa'].map(l =>
          `<option value="${l}"${S.tbCx === l ? ' selected' : ''}>Hoje é complexidade ${l}</option>`).join('')}
      </select>
      ${motivoSelect()}
      <select class="sel" data-f="tbSort">
        <option value="vol"${S.tbSort === 'vol' ? ' selected' : ''}>Maior volume hoje (12 meses)</option>
        <option value="cx"${S.tbSort === 'cx' ? ' selected' : ''}>Mais complexos hoje</option>
        <option value="cxNew"${S.tbSort === 'cxNew' ? ' selected' : ''}>Mais complexos no TO BE</option>
        <option value="novos"${S.tbSort === 'novos' ? ' selected' : ''}>Mais itens novos</option>
        <option value="vars"${S.tbSort === 'vars' ? ' selected' : ''}>Mais variáveis no TO BE</option>
        <option value="name"${S.tbSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      <button class="btn sm" data-f="expandAll">${S.open.size ? 'Recolher tudo' : 'Expandir tudo'}</button>
      ${perSel}`;
  } else if (S.view === 'offer') {
    el.innerHTML = `
      <select class="sel" data-f="offStat">
        <option value="">Operacionais e não operacionais</option>
        <option value="on"${S.offStat === 'on' ? ' selected' : ''}>Só as operacionais</option>
        <option value="off"${S.offStat === 'off' ? ' selected' : ''}>Só as que não estão operacionais</option>
      </select>
      <select class="sel" data-f="offSla">
        <option value="">Com e sem SLA</option>
        <option value="com"${S.offSla === 'com' ? ' selected' : ''}>Só as que apontam um SLA</option>
        <option value="sem"${S.offSla === 'sem' ? ' selected' : ''}>Só as sem SLA</option>
      </select>
      <select class="sel" data-f="offAprov">
        <option value="">Com e sem aprovação</option>
        <option value="com"${S.offAprov === 'com' ? ' selected' : ''}>Só as que exigem aprovação</option>
        <option value="sem"${S.offAprov === 'sem' ? ' selected' : ''}>Só as sem aprovação</option>
      </select>
      <select class="sel" data-f="offSort">
        <option value="item"${S.offSort === 'item' ? ' selected' : ''}>Item que apresenta</option>
        <option value="name"${S.offSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
        <option value="grupo"${S.offSort === 'grupo' ? ' selected' : ''}>Grupo de suporte</option>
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
      <select class="sel" data-f="flowLink">
        <option value="">Qualquer gatilho</option>
        <option value="item"${S.flowLink === 'item' ? ' selected' : ''}>Só os que nomeiam o item</option>
        <option value="tabela"${S.flowLink === 'tabela' ? ' selected' : ''}>Só os de gatilho na tabela</option>
      </select>
      <select class="sel" data-f="flowSort">
        <option value="items"${S.flowSort === 'items' ? ' selected' : ''}>Mais itens atendidos</option>
        <option value="execs"${S.flowSort === 'execs' ? ' selected' : ''}>Mais execuções</option>
        <option value="name"${S.flowSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  } else if (S.view === 'vol') {
    el.innerHTML = `
      <select class="sel" data-f="volWin">
        ${Object.entries(VOL_WIN).map(([k, w]) =>
          `<option value="${k}"${S.volWin === k ? ' selected' : ''}>${esc(w.lbl)}</option>`).join('')}
      </select>
      <select class="sel" data-f="volSort">
        <option value="vol"${S.volSort === 'vol' ? ' selected' : ''}>Maior volume na janela</option>
        <option value="total"${S.volSort === 'total' ? ' selected' : ''}>Maior volume desde sempre</option>
        <option value="cx"${S.volSort === 'cx' ? ' selected' : ''}>Mais complexos</option>
        <option value="conv"${S.volSort === 'conv' ? ' selected' : ''}>Bloqueados na VA primeiro</option>
        <option value="name"${S.volSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
      </select>
      <select class="sel" data-f="volMed">
        <option value="">Medidos e não medidos</option>
        <option value="sim"${S.volMed === 'sim' ? ' selected' : ''}>Só os medidos</option>
        <option value="nao"${S.volMed === 'nao' ? ' selected' : ''}>Só os sem medição</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>`;
  } else if (S.view === 'conv') {
    const codes = [...new Set(S.items.flatMap(i => i._.conv.codes))]
      .sort((a, b) => codeLabel(a).localeCompare(codeLabel(b), 'pt-BR'));
    el.innerHTML = `
      <select class="sel" data-f="convVer">
        <option value="">Todos os vereditos</option>
        ${['bloqueado', 'com_ressalvas', 'apto'].map(v =>
          `<option value="${v}"${S.convVer === v ? ' selected' : ''}>Só ${esc(convMeta(v).lbl.toLowerCase())}</option>`).join('')}
      </select>
      <select class="sel" data-f="convCode">
        <option value="">Qualquer bloqueador ou aviso</option>
        ${codes.map(c => `<option value="${esc(c)}"${S.convCode === c ? ' selected' : ''}>${esc(codeLabel(c))}</option>`).join('')}
      </select>
      <select class="sel" data-f="convForm">
        <option value="">Com e sem formulário</option>
        <option value="com"${S.convForm === 'com' ? ' selected' : ''}>Só os que têm formulário</option>
        <option value="sem"${S.convForm === 'sem' ? ' selected' : ''}>Só os de formulário vazio</option>
      </select>
      <select class="sel" data-f="convSort">
        <option value="vol"${S.convSort === 'vol' ? ' selected' : ''}>Maior volume (12 meses)</option>
        <option value="bloq"${S.convSort === 'bloq' ? ' selected' : ''}>Mais bloqueadores</option>
        <option value="avisos"${S.convSort === 'avisos' ? ' selected' : ''}>Mais avisos</option>
        <option value="name"${S.convSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
      </select>
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  } else if (S.view === 'sla') {
    const tabelas = [...new Set(S.slas.map(x => x._.table).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    el.innerHTML = `
      <select class="sel" data-f="slaKind">
        <option value="">SLA e OLA</option>
        <option value="SLA"${S.slaKind === 'SLA' ? ' selected' : ''}>Só SLA (com o solicitante)</option>
        <option value="OLA"${S.slaKind === 'OLA' ? ' selected' : ''}>Só OLA (entre times)</option>
      </select>
      <select class="sel" data-f="slaTable">${opts(tabelas, S.slaTable, `Todas as tabelas (${tabelas.length})`)}</select>
      <select class="sel" data-f="slaActive">
        <option value="">Ativos e inativos</option>
        <option value="on"${S.slaActive === 'on' ? ' selected' : ''}>Só ativos</option>
        <option value="off"${S.slaActive === 'off' ? ' selected' : ''}>Só inativos</option>
      </select>
      <select class="sel" data-f="slaLink">
        <option value="">Qualquer vínculo</option>
        <option value="item"${S.slaLink === 'item' ? ' selected' : ''}>Só os que nomeiam item</option>
        <option value="tabela"${S.slaLink === 'tabela' ? ' selected' : ''}>Só os que valem pela tabela</option>
      </select>
      <select class="sel" data-f="slaSort">
        <option value="table"${S.slaSort === 'table' ? ' selected' : ''}>Tabela e nome</option>
        <option value="name"${S.slaSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
        <option value="dur"${S.slaSort === 'dur' ? ' selected' : ''}>Maior duração</option>
        <option value="items"${S.slaSort === 'items' ? ' selected' : ''}>Mais itens nomeados</option>
      </select>
      ${S.offers.length ? `<select class="sel" data-f="slaOff">
        <option value="">Com e sem service offering</option>
        <option value="com"${S.slaOff === 'com' ? ' selected' : ''}>Só os que usam service offering</option>
        <option value="sem"${S.slaOff === 'sem' ? ' selected' : ''}>Só os que não usam</option>
      </select>` : ''}
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  } else if (S.view === 'notif') {
    const tabelas = [...new Set(S.notifs.map(x => x._.table).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const gers = [...new Set(S.notifs.map(x => x._.gen).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    el.innerHTML = `
      <select class="sel" data-f="nTable">${opts(tabelas, S.nTable, `Todas as tabelas (${tabelas.length})`)}</select>
      <select class="sel" data-f="nGen">${opts(gers, S.nGen, 'Qualquer forma de geração')}</select>
      <select class="sel" data-f="nActive">
        <option value="">Ativas e inativas</option>
        <option value="on"${S.nActive === 'on' ? ' selected' : ''}>Só ativas</option>
        <option value="off"${S.nActive === 'off' ? ' selected' : ''}>Só inativas</option>
      </select>
      <select class="sel" data-f="nLink">
        <option value="">Qualquer vínculo</option>
        <option value="item"${S.nLink === 'item' ? ' selected' : ''}>Só as que incluem item</option>
        <option value="exclui"${S.nLink === 'exclui' ? ' selected' : ''}>Só as que excluem item</option>
        <option value="tabela"${S.nLink === 'tabela' ? ' selected' : ''}>Só as que valem pela tabela</option>
      </select>
      <select class="sel" data-f="nSort">
        <option value="table"${S.nSort === 'table' ? ' selected' : ''}>Tabela e nome</option>
        <option value="name"${S.nSort === 'name' ? ' selected' : ''}>Nome (A→Z)</option>
        <option value="items"${S.nSort === 'items' ? ' selected' : ''}>Mais itens nomeados</option>
      </select>
      ${S.offers.length ? `<select class="sel" data-f="nOff">
        <option value="">Com e sem service offering</option>
        <option value="com"${S.nOff === 'com' ? ' selected' : ''}>Só os que usam service offering</option>
        <option value="sem"${S.nOff === 'sem' ? ' selected' : ''}>Só os que não usam</option>
      </select>` : ''}
      <div class="f-spacer"></div>
      <span class="count">${label}</span>
      ${perSel}`;
  } else if (S.view === 'rep') {
    const tabelas = [...new Set(S.reports.map(x => x._.table).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const tipos = [...new Set(S.reports.map(x => x.type).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    el.innerHTML = `
      <select class="sel" data-f="rTable">${opts(tabelas, S.rTable, `Todas as tabelas (${tabelas.length})`)}</select>
      <select class="sel" data-f="rType">${opts(tipos, S.rType, `Todos os tipos (${tipos.length})`)}</select>
      <select class="sel" data-f="rLink">
        <option value="">Qualquer vínculo</option>
        <option value="item"${S.rLink === 'item' ? ' selected' : ''}>Só os que incluem item</option>
        <option value="exclui"${S.rLink === 'exclui' ? ' selected' : ''}>Só os que excluem item</option>
        <option value="tabela"${S.rLink === 'tabela' ? ' selected' : ''}>Só os que valem pela tabela</option>
      </select>
      <select class="sel" data-f="rSort">
        <option value="table"${S.rSort === 'table' ? ' selected' : ''}>Tabela e título</option>
        <option value="name"${S.rSort === 'name' ? ' selected' : ''}>Título (A→Z)</option>
        <option value="items"${S.rSort === 'items' ? ' selected' : ''}>Mais itens nomeados</option>
        <option value="updated"${S.rSort === 'updated' ? ' selected' : ''}>Atualizados por último</option>
      </select>
      ${S.offers.length ? `<select class="sel" data-f="rOff">
        <option value="">Com e sem service offering</option>
        <option value="com"${S.rOff === 'com' ? ' selected' : ''}>Só os que usam service offering</option>
        <option value="sem"${S.rOff === 'sem' ? ' selected' : ''}>Só os que não usam</option>
      </select>` : ''}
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

/* ---------- o código dos scripts ----------
   O export traz o código em `script.source`, ao lado do `script_understanding`.
   Ele aparece numa caixa própria, com botão para copiar: o texto vem do próprio
   <pre>, e não de um atributo, para não duplicar dez mil caracteres no HTML. */
const srcOf = o => (o && typeof o === 'object' && typeof o.source === 'string') ? o.source : '';

function codeBox(titulo, src) {
  if (!has(src)) return '';
  return `<div class="codebox">
    <div class="cb-h"><span>${esc(titulo)}</span>
      <button class="btn sm" data-act="copy-code" title="Copiar o código">Copiar</button></div>
    <pre><code>${esc(src)}</code></pre>
  </div>`;
}

/* ---------- o formulário, como a pessoa o vê ----------
   As variáveis de um item não são uma lista: são um formulário, e o `order`
   controla tudo. Três tipos só existem para dar forma a ele:

     · Início do Contêiner (19) … Divisão (24) … Final do contêiner (20)
       o que vem antes da divisão fica à esquerda, o que vem depois, à direita
     · Pausa (12) — a linha que separa uma estrutura da outra

   Contêiner sem divisão segue o próprio `layout`. O variable set também tem o
   seu: `normal` empilha, `2across` alterna esquerda e direita pela ordem, e
   `2down` põe a primeira metade à esquerda e a segunda à direita. */
const FM_LAYOUT = {
  normal:    'normal',
  '2across': '2 colunas, alternando',
  '2down':   '2 colunas, metade e metade'
};
const fmLayout = l => FM_LAYOUT[l] || FM_LAYOUT.normal;

/* o controle que a pessoa veria, por tipo de variável */
const FM_TIPO = {
  '1': 'check', '7': 'check', '2': 'area', '3': 'radio', '5': 'select', '8': 'ref', '31': 'ref',
  '9': 'date', '10': 'date', '33': 'attach', '11': 'label', '32': 'label'
};

/* A lista plana, na ordem do formulário, vira uma árvore: campos, quebras,
   contêineres (com as colunas já separadas) e variable sets. Um contêiner que
   ficou aberto simplesmente engole o resto — é assim que o formulário se
   comportaria. */
function fmParse(vars) {
  const raiz = { cols: [[]] };
  const pilha = [raiz];
  vars.slice().sort((a, b) => num(a.order) - num(b.order)).forEach(v => {
    const topo = pilha[pilha.length - 1];
    const col = topo.cols[topo.cols.length - 1];
    const t = String(v.type);
    if (t === '19') {
      const c = { v, cols: [[]], split: false };
      col.push({ k: 'cont', c });
      pilha.push(c);
    } else if (t === '24') {
      if (pilha.length > 1) { topo.cols.push([]); topo.split = true; }
    } else if (t === '20') {
      if (pilha.length > 1) pilha.pop();
    } else if (t === 'set') {
      col.push({ k: 'set', l: v.l });
    } else if (t === '12') {
      col.push({ k: 'quebra', v });
    } else {
      col.push({ k: 'campo', v });
    }
  });
  return raiz.cols[0];
}

/* O variable set de um link. No mapeamento só o id vale — um título repetido
   ligaria o set errado. No TO BE o id nem sempre bate, e o título é o que sobra,
   a mesma regra do arquivo para criar. */
function vsetDoLink(l, porTitulo) {
  const porId = S.vsetById.get(rid(l.variable_set));
  if (porId || !porTitulo) return porId || null;
  const t = String(disp(l.variable_set)).trim().toLowerCase();
  return t ? S.vsets.filter(v => String(v.title || v.internal_name).trim().toLowerCase() === t)[0] || null : null;
}

/* `o.tb` liga as marcas do TO BE: variável nova, fora da Virtual Agent, valor
   fixo, regex — e o rótulo conversacional, que é o que a VA pergunta. */
function fmCampo(v, o) {
  const kind = FM_TIPO[String(v.type)] || 'input';
  const q = stripHtml(v.question_text || '') || v.name || '';
  const tb = o && o.tb;
  const marcas = (isTrue(v.hidden) ? '<span class="flag hid">oculto</span>' : '')
    + (isTrue(v.read_only) ? '<span class="flag ro">read-only</span>' : '')
    + (!isTrue(v.active) ? '<span class="flag off">inativo</span>' : '')
    + (tb && !v.origem_sys_id ? '<span class="flag new">nova</span>' : '')
    + (tb && isTrue(v.not_available_conversation) ? '<span class="flag off">fora da VA</span>' : '')
    + (tb && has(v.valor_fixo) ? '<span class="flag map">valor fixo</span>' : '')
    + (tb && has(v.validation_regex) ? '<span class="flag ro">regex</span>' : '');
  const meta = `<div class="fm-m"><code>${esc(v.name || '')}</code><span>${esc(v.type_label || v.type || '')}</span>${marcas}</div>`
    + (tb && has(v.conversational_label)
        ? `<div class="fm-va"><span>VA</span>${esc(v.conversational_label)}</div>` : '');
  const cls = 'fm-f' + (isTrue(v.hidden) || !isTrue(v.active) ? ' dim' : '');

  if (kind === 'label') return `<div class="${cls} fm-lbl"><div class="fm-q">${esc(q)}</div>${meta}</div>`;

  const star = isTrue(v.mandatory) ? '<b class="fm-req" title="obrigatório">*</b>' : '';
  if (kind === 'check') return `<div class="${cls}"><div class="fm-q fm-row"><i class="fm-box"></i>${star}${esc(q)}</div>${meta}</div>`;

  const ch = arr(v.question_choices).filter(c => !isTrue(c.inactive))
    .sort((a, b) => num(a.order) - num(b.order));
  const ctl = {
    input:  '<div class="fm-in"></div>',
    area:   '<div class="fm-in fm-ta"></div>',
    select: '<div class="fm-in fm-sel"><i></i></div>',
    ref:    '<div class="fm-in fm-ref"><i></i></div>',
    date:   '<div class="fm-in fm-date">dd/mm/aaaa</div>',
    attach: '<div class="fm-in fm-att">Anexar arquivo</div>',
    radio:  '<div class="fm-rad">' + (ch.length ? ch.slice(0, 5).map(c =>
              `<span><i></i>${esc(c.text)}</span>`).join('') : '<span><i></i>opções</span>') + '</div>'
  }[kind];
  return `<div class="${cls}"><div class="fm-q">${star}${esc(q)}</div>${ctl}${meta}</div>`;
}

/* O layout do link manda sobre o do set: o TO BE pode trocá-lo item a item. */
function fmSet(l, o) {
  const vs = vsetDoLink(l, o && o.tb);
  const nome = vs ? (vs.title || vs.internal_name) : disp(l.variable_set);
  const lay = l.layout || (vs && vs.layout);
  const corpo = vs ? fmDispor(fmParse(arr(vs.vs_variables)), lay, { tb: false })
                   : '<div class="empty-sec">Este variable set não veio detalhado no arquivo.</div>';
  return `<div class="fm-set">
    <div class="fm-sh"><b>${esc(nome)}</b>
      <span>variable set</span>
      <span class="pill">${esc(fmLayout(lay))}</span>
      ${vs && isMultiRow(vs) ? multiRowPill : ''}
      <span class="o">ordem ${esc(l.order)}</span></div>
    ${corpo}
  </div>`;
}

function fmContainer(c, o) {
  const v = c.v;
  const info = c.split ? c.cols.length + ' colunas (divisão)' : fmLayout(v.layout);
  const corpo = c.split
    ? `<div class="fm-split" style="--n:${c.cols.length}">${c.cols.map(col =>
        `<div class="fm-col">${col.map(n => fmNo(n, o)).join('')}</div>`).join('')}</div>`
    : fmDispor(c.cols[0], v.layout, o);
  return `<div class="fm-cont">
    <div class="fm-ch"><span>contêiner</span><code>${esc(v.name || '')}</code><em>${esc(info)}</em></div>
    ${corpo}
  </div>`;
}

const fmNo = (n, o) => n.k === 'campo' ? fmCampo(n.v, o)
  : n.k === 'quebra' ? '<div class="fm-break"><span>quebra</span></div>'
  : n.k === 'set' ? fmSet(n.l, o)
  : fmContainer(n.c, o);

/* a disposição de uma lista de nós segundo um layout */
function fmDispor(nos, layout, o) {
  if (!nos.length) return '<div class="empty-sec">Vazio.</div>';
  if (layout === '2down') {
    const m = Math.ceil(nos.length / 2);
    return `<div class="fm-split" style="--n:2">
      <div class="fm-col">${nos.slice(0, m).map(n => fmNo(n, o)).join('')}</div>
      <div class="fm-col">${nos.slice(m).map(n => fmNo(n, o)).join('')}</div></div>`;
  }
  return `<div class="${layout === '2across' ? 'fm-across' : 'fm-stack'}">${nos.map(n =>
    `<div class="${n.k === 'campo' ? 'fm-cell' : 'fm-wide'}">${fmNo(n, o)}</div>`).join('')}</div>`;
}

/* a seção de variáveis: o formulário por padrão e a tabela a um clique.
   `sets` são os links de variable set do item, que entram na posição do `order`;
   `layout` é o do variable set quando é ele que está sendo mostrado; `tabela` é
   a tabela a usar (o TO BE tem a sua) e `tb` liga as marcas do TO BE. */
function varsBlock(vars, o) {
  o = o || {};
  const modo = S.varView === 'tabela' ? 'tabela' : 'form';
  const toggle = `<div class="seg" role="group" aria-label="Como mostrar as variáveis">
    <button class="${modo === 'form' ? 'on' : ''}" data-act="var-view" data-v="form">Formulário</button>
    <button class="${modo === 'tabela' ? 'on' : ''}" data-act="var-view" data-v="tabela">Tabela</button></div>`;

  if (modo === 'tabela') return toggle + (o.tabela || varsTable)(vars);

  const itens = vars.concat(arr(o.sets).map(l => ({ type: 'set', order: l.order, l })));
  if (!itens.length) return toggle + emptySec('Nenhuma variável própria — este item usa apenas variable sets.');
  return toggle + `<div class="fm">${fmDispor(fmParse(itens), o.layout, o)}</div>`;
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
      + [['Script se verdadeiro', p.script_true], ['Script se falso', p.script_false]].map(([t, s]) =>
          (understanding(s) ? note(t + ' — o que faz', understanding(s)) : '') + codeBox(t, srcOf(s))).join('')
      + kv([['sys_id', sysid(p.sys_id), true]]);
    return subCard(scope + '|uip:' + (p.sys_id || p._k || p.order), esc(p.short_description || '(sem descrição)'), small, right, body);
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
      + codeBox('Código', srcOf(c.script))
      + kv([['sys_id', sysid(c.sys_id), true]]);
    return subCard(scope + '|cs:' + (c.sys_id || c._k || c.name), esc(c.name || '(sem nome)'), small, '', body);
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
  return section(id, 'vs-vars', C.vars,  'Variáveis',      vs._.n.vars, varsBlock(arr(vs.vs_variables), { layout: vs.layout }))
       + section(id, 'vs-uip',  C.uip,   'UI Policies',    vs._.n.uip,  policiesList(arr(vs.vs_ui_policies), id))
       + section(id, 'vs-cs',   C.cs,    'Client Scripts', vs._.n.cs,   scriptsList(arr(vs.vs_catalog_client_scripts), id));
}

function vsetsList(item, porTitulo) {
  const scope = item.sys_id;
  const links = arr(item.catalog_variable_sets).slice().sort((a, b) => num(a.order) - num(b.order));
  if (!links.length) return emptySec('Nenhum variable set associado.');
  return links.map(l => {
    const vs = vsetDoLink(l, porTitulo);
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

/* ---------- entorno do item ----------
   A seção que cruza o item com as quatro listas novas. O cuidado central é não
   misturar os dois níveis de vínculo: o que nomeia o item na condição e o que
   vale para a tabela de caso inteira são coisas diferentes, e um total somando
   os dois não significaria nada. */
const ENV_KIND = {
  sla: {
    lbl: 'SLA e OLA', view: 'sla', ico: ICON.clock,
    cols: ['Nome', 'Tipo', 'Alvo', 'Duração', 'Ativo'],
    row: s => [s._.kind, esc(s._.alvo), esc(s._.dur || '—'),
               isTrue(s.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
    nome: s => s.name
  },
  notif: {
    lbl: 'Notificações', view: 'notif', ico: ICON.bell,
    cols: ['Nome', 'Dispara', 'Como é gerada', 'Ativa'],
    row: n => [esc(n._.quando), esc(n._.gen),
               isTrue(n.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
    nome: n => n.name
  },
  rep: {
    lbl: 'Reports', view: 'rep', ico: ICON.chart,
    cols: ['Título', 'Tipo', 'Dono'],
    row: r => [esc(r.type || '—'), esc(r._.dono || '—')],
    nome: r => r.title
  }
};

/* o balde da tabela pode ter centenas de registros; a aba dedicada mostra todos */
const ENV_CAP = 40;

function envTable(kind, list) {
  const M = ENV_KIND[kind];
  const mais = list.length - ENV_CAP;
  const rows = list.slice(0, ENV_CAP).map(x => `<tr>
      <td><button class="pill" data-act="goto-rec" data-v="${M.view}" data-id="${esc(x.sys_id)}"
            title="Abrir na aba ${esc(M.lbl)}">${esc(M.nome(x) || '(sem nome)')}</button></td>
      ${M.row(x).map(c => `<td>${c}</td>`).join('')}
    </tr>`).join('');
  return `<div class="tbl-scroll env-scroll"><table class="tbl">
      <thead><tr>${M.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody></table></div>`
    + (mais > 0 ? `<p class="env-more">e mais ${fmt(mais)} — a lista completa está na aba ${esc(M.lbl)}.</p>` : '');
}

function envBloco(titulo, kind, list, vazio) {
  if (!list.length) return vazio ? `<div class="cond-wrap"><div class="cl">${esc(titulo)}</div><span class="ign">${esc(vazio)}</span></div>` : '';
  return `<div class="cond-wrap"><div class="cl">${esc(titulo)} — ${fmt(list.length)}</div></div>` + envTable(kind, list);
}

function envGroup(i, kind) {
  const e = S.env.get(i.sys_id)[kind];
  const M = ENV_KIND[kind];
  const t = i.table_name || '';
  const total = e.cita.length + e.exclui.length + e.tabela.length;

  const partes = [];
  if (e.cita.length)   partes.push(`<b>${fmt(e.cita.length)}</b> nomeia(m) este item`);
  if (e.exclui.length) partes.push(`<b>${fmt(e.exclui.length)}</b> exclui(em) este item`);
  if (e.tabela.length) partes.push(`<b>${fmt(e.tabela.length)}</b> pela tabela`);
  const small = partes.join(' &middot; ') || 'nada encontrado para este item';

  const body = total
    ? envBloco('Nomeiam este item na condição', kind, e.cita, '')
      + envBloco('Excluem este item explicitamente', kind, e.exclui, '')
      + envBloco('Valem para a tabela ' + (t || '—') + ', sem nomear o item', kind, e.tabela, '')
    : emptySec(t
        ? 'Nada nesta categoria alcança a tabela ' + t + '.'
        : 'Este item não declara tabela destino, então não dá para ligar nada a ele.');

  return subCard(i.sys_id + '|env:' + kind,
    M.ico + ' ' + esc(M.lbl), small,
    `<span class="badge${total ? '' : ' zero'}" style="--bc:${C.env}"><span class="dot"></span><b>${fmt(total)}</b></span>`,
    body);
}

function envSection(i) {
  if (!S.env.has(i.sys_id)) return emptySec('Entorno não calculado para este item.');
  const t = i.table_name || '';
  return `<p class="env-note">Notificações, SLAs e reports não pertencem ao item: pertencem à
      tabela de caso em que ele grava${t ? ' (<code>' + esc(t) + '</code>)' : ''}. Por isso a lista separa
      <b>o que nomeia este item na condição</b> do <b>que vale para a tabela inteira</b> —
      somar os dois daria um número que não quer dizer nada.</p>`
    + ['sla', 'notif', 'rep'].map(k => envGroup(i, k)).join('');
}

function envTotal(i) {
  const e = S.env.get(i.sys_id);
  if (!e) return 0;
  return ['sla', 'notif', 'rep'].reduce((a, k) => a + e[k].cita.length + e[k].exclui.length + e[k].tabela.length, 0);
}

/* =========================================================
   card do item
   ========================================================= */
const CX_CLASS = { Alta: 'crit', 'Média': 'warn', Baixa: 'good' };
const CX_COLOR = { Alta: '#d03b3b', 'Média': '#fab219', Baixa: '#0ca30c' };

function cxBadge(cx) {
  return `<span class="stat ${CX_CLASS[cx.level]}" title="Complexidade do item: ${cx.level} — ${cx.score} pontos">${cx.level}</span>`;
}

/* a segunda nota: quantos flows o item aciona por nome. Mesma escala de cor,
   rótulo diferente — são duas perguntas, não duas medidas da mesma coisa. */
function procBadge(p) {
  const t = `Complexidade do processo: ${p.proprios} flow(s) acionado(s) por nome`
    + (p.tabela ? ` · ${p.tabela} de gatilho na tabela, fora da nota` : '');
  return `<span class="stat ${CX_CLASS[p.level]} proc" title="${esc(t)}">${ICON.play}processo ${esc(p.level.toLowerCase())}</span>`;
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
      Os flows não entram nesta nota: viraram a <b>complexidade do processo</b>, no bloco de flows.
    </p>`;
}

/* o cabeçalho do bloco de flows: a nota de processo e de que ela é feita */
function procResumo(p) {
  return `<div class="proc-head">
    ${procBadge(p)}
    <span class="m"><b>${fmt(p.proprios)}</b> flow(s) acionado(s) por nome${
      p.tabela ? ` &middot; <b>${fmt(p.tabela)}</b> com gatilho na tabela, que alcança${p.tabela === 1 ? '' : 'm'} este item sem ser dele` : ''}</span>
  </div>`;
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
  + codeBox('Script de mapeamento (record producer)', srcOf(i.script))
  + (has(i.post_insert_script) ? note('Script pós-inserção', stripHtml(i.post_insert_script)) : '')
  + (has(i.save_script) ? note('Script ao salvar', stripHtml(i.save_script)) : '');

  return `<div class="card-body">
    ${(i._.padroes || []).length ? '<div class="sec-body" style="padding-top:12px">' + padroesNota(i) + '</div>' : ''}
    ${section(id, 'cx', CX_COLOR[i._.cx.level], 'Complexidade ' + i._.cx.level, i._.cx.score, cxSection(i))}
    ${section(id, 'map',   C.vars,  'Mapeamento e identificação', null, mapping)}
    ${section(id, 'vars',  C.vars,  'Variáveis do formulário', i._.n.vars,
        varsBlock(arr(i.catalog_variables), { sets: i.catalog_variable_sets }))}
    ${section(id, 'vsets', C.vsets, 'Variable Sets',           i._.n.vsets, vsetsList(i))}
    ${section(id, 'uip',   C.uip,   'UI Policies',             i._.n.uip,   policiesList(arr(i.catalog_ui_policies), id))}
    ${section(id, 'cs',    C.cs,    'Client Scripts',          i._.n.cs,    scriptsList(arr(i.catalog_client_script), id))}
    ${section(id, 'offer', C.offer, 'Service Offerings',       i._.n.offer, offSection(i))}
    ${section(id, 'flow',  C.flow,  'Flows acionados',         i._.n.flow,  procResumo(i._.cxp) + flowsList(flowsOf(i), i, id))}
    ${section(id, 'crit',  C.crit,  'Restrições de acesso',    i._.n.crit,  critsList(arr(i.catalog_not_available_for), id))}
    ${section(id, 'vol',   C.env,   'Volume e conversacional', i._.vol.medido ? i._.vol.total : null, volConvSection(i))}
    ${section(id, 'env',   C.env,   'Entorno do item',         envTotal(i), envSection(i))}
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
        <div class="cx-par">${cxBadge(i._.cx)}${procBadge(i._.cxp)}</div>
      </div>
      <div class="ch-meta">
        ${(i._.catalogs.length ? i._.catalogs : ['—']).map(c =>
          `<span class="pill svc" title="Service catalog">${ICON.svc}${esc(c)}</span>`).join('')}
        <span class="pill" title="Categoria">${ICON.tag}${esc(i._.cat || 'sem categoria')}</span>
        ${(i._.foraPadrao || []).map(padraoFlag).join('')}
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
        ${f._.cita
          ? `<span class="pill cite" title="A condição do gatilho nomeia ${itens(f._.citados.length)}">nomeia o item</span>`
          : '<span class="pill excl" title="A condição não cita item nenhum: o gatilho vale para a tabela inteira, e os itens abaixo aparecem por gravarem nela">gatilho na tabela</span>'}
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
   cards do entorno (SLA/OLA, notificações, reports, portais)
   ========================================================= */

/* Os itens nomeados na condição. A marca de exclusão não é decoração: sem ela
   a lista afirmaria o contrário do que a condição faz. */
function citePills(cites) {
  if (!cites.length) return '<span class="ign">nenhum item de catálogo nomeado na condição</span>';
  return cites.map(c => {
    const exc = c.mode === 'exc';
    const cls = 'pill' + (exc ? ' excl' : '');
    const tip = exc
      ? 'A condição nomeia este item para EXCLUÍ-LO'
      : 'A condição nomeia este item para incluí-lo';
    const txt = (exc ? '≠ ' : '') + c.label;
    return c.item
      ? `<button class="${cls}" data-act="goto" data-id="${esc(c.item.sys_id)}" title="${esc(tip)} — clique para abrir o item">${esc(txt)}</button>`
      : `<span class="${cls}" title="${esc(tip)} — item fora deste export">${esc(txt)}</span>`;
  }).join(' ');
}

/* As ofertas que este registro do entorno alcança. Dois caminhos, e a tela
   separa: a condição nomear a oferta é vínculo do registro; a oferta apontar
   este SLA pelo nome é o contrário — quem aponta é ela. */
function offBlock(rec) {
  const dir = arr(rec._.offs);
  const inv = arr(rec._.offSla);
  if (!dir.length && !inv.length) return '';
  const pills = l => l.map(o => `<button class="pill" data-act="goto-rec" data-v="offer"
      data-id="${esc(o.sys_id)}" title="Abrir na aba Service Offering">${esc(o.name)}</button>`).join(' ');
  return (dir.length ? `<div class="cond-wrap"><div class="cl">Service offerings nomeadas na condição (${fmt(dir.length)})</div>${pills(dir)}</div>` : '')
       + (inv.length ? `<div class="cond-wrap"><div class="cl">Service offerings que apontam este SLA pelo nome (${fmt(inv.length)})</div>${pills(inv)}</div>` : '');
}

function citeBlock(rec) {
  const c = rec._.cites;
  if (!c.length) return '';
  const label = rec._.nExc
    ? `Itens nomeados na condição — ${fmt(rec._.nInc)} incluído(s), ${fmt(rec._.nExc)} excluído(s)`
    : `Itens nomeados na condição (${fmt(c.length)})`;
  return `<div class="cond-wrap"><div class="cl">${esc(label)}</div>${citePills(c)}</div>`;
}

/* a tabela de caso é o vínculo implícito: vale para todos os itens dela */
function tablePill(t) {
  if (!t) return '<span class="pill">sem tabela</span>';
  const n = (S.tableItems.get(t) || []).length;
  const tip = n ? 'Vale para os ' + fmt(n) + ' itens que gravam nesta tabela'
                : 'Nenhum item analisado grava nesta tabela';
  return `<span class="pill" title="${esc(tip)}"><code>${esc(t)}</code>${n ? ' · ' + itens(n) : ''}</span>`;
}

const onOff = v => isTrue(v)
  ? `<span class="stat good">${ICON.check}ativo</span>`
  : `<span class="stat warn">${ICON.warn}inativo</span>`;

/* marca de citação no cabeçalho do card */
function citeTag(rec) {
  if (!rec._.cites.length) return '';
  const soExc = rec._.nExc && !rec._.nInc;
  return `<span class="pill ${soExc ? 'excl' : 'cite'}">${soExc ? 'exclui' : 'cita'} ${itens(rec._.cites.length)}</span>`;
}

/* ---------- SLA / OLA ---------- */
function slaCard(s) {
  const open = S.open.has(s.sys_id);
  const body = kv([
    ['Tipo', `<b>${esc(s._.kind)}</b>`],
    ['Tabela', esc(s._.table || '—'), true],
    ['Alvo', esc(s._.alvo)],
    ['Duração', s._.dur ? `<b>${esc(s._.dur)}</b>` : '—'],
    ['Calendário', esc(s._.sched || '—')],
    has(s.timezone_source) ? ['Fuso vem de', esc(s.timezone_source), true] : null,
    has(s.relative_duration_works_on) ? ['Duração relativa a', esc(s.relative_duration_works_on)] : null,
    ['Quando cancela', esc(s.when_to_cancel || '—')],
    ['Quando retoma', esc(s.when_to_resume || '—')],
    ['Retroativo', isTrue(s.retroactive) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
    isRef(s.flow) ? ['Flow', esc(disp(s.flow))] : null,
    has(s.sys_updated_on) ? ['Atualizado em', esc(s.sys_updated_on), true] : null,
    ['sys_id', sysid(s.sys_id), true]
  ])
  + condBlock('Inicia quando',   s.start_condition,  s.start_condition_label)
  + condBlock('Pausa quando',    s.pause_condition,  s.pause_condition_label)
  + condBlock('Retoma quando',   s.resume_condition, s.resume_condition)
  + condBlock('Para quando',     s.stop_condition,   s.stop_condition_label)
  + condBlock('Cancela quando',  s.cancel_condition, s.cancel_condition_label)
  + condBlock('Reinicia quando', s.reset_condition,  s.reset_condition)
  + citeBlock(s) + offBlock(s);

  const tip = s._.kind === 'OLA'
    ? 'Acordo operacional interno entre times (OLA)'
    : 'Acordo com quem abriu o chamado (SLA)';

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(s.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(s.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(s.name || '(sem nome)')}</p>
          <div class="en">${esc(s._.table || '')}</div></div>
        ${onOff(s.active)}
      </div>
      <div class="ch-meta">
        <span class="pill kind ${s._.kind === 'OLA' ? 'ola' : 'sla'}" title="${esc(tip)}">${ICON.clock}${esc(s._.kind)}</span>
        ${s._.dur ? `<span class="pill">${esc(s._.dur)} · ${esc(s._.alvo)}</span>` : ''}
        ${tablePill(s._.table)}
        ${citeTag(s)}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
}

/* ---------- notificações ---------- */
function notifCard(n) {
  const open = S.open.has(n.sys_id);
  const body = kv([
    ['Assunto', esc(n.subject || '—')],
    ['Tabela', esc(n._.table || '—'), true],
    ['Como é gerada', esc(n._.gen)],
    ['Dispara', esc(n._.quando)],
    has(n.event_name) ? ['Evento', esc(n.event_name), true] : null,
    ['Destinatários', esc(n._.dest)],
    n._.campos.length ? ['Campos do registro', n._.campos.map(c => `<code>${esc(c)}</code>`).join(' ')] : null,
    isRef(n.category) ? ['Categoria', esc(disp(n.category))] : null,
    isRef(n.template) ? ['Template', esc(disp(n.template))] : null,
    ['Manda para quem gerou', isTrue(n.send_self) ? 'Sim' : 'Não'],
    ['Ordem / peso', esc(n.order || '—') + ' / ' + esc(n.weight || '0')],
    has(n.sys_updated_by) ? ['Atualizado por', esc(n.sys_updated_by)] : null,
    has(n.sys_updated_on) ? ['Atualizado em', esc(n.sys_updated_on), true] : null,
    ['sys_id', sysid(n.sys_id), true]
  ])
  + (n._.adv ? note('Condição avançada (script)', n._.adv) : '')
  + condBlock('Condição', n.condition, n.condition_label)
  + citeBlock(n) + offBlock(n);

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(n.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(n.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(n.name || '(sem nome)')}</p>
          <div class="en">${esc(n.subject || '')}</div></div>
        ${onOff(n.active)}
      </div>
      <div class="ch-meta">
        <span class="pill" title="Como a notificação é gerada">${ICON.bell}${esc(n._.gen)}</span>
        <span class="pill">${esc(n._.quando)}</span>
        ${tablePill(n._.table)}
        ${citeTag(n)}
        ${n._.adv ? '<span class="pill">condição avançada</span>' : ''}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
}

/* ---------- reports ---------- */
function repCard(r) {
  const open = S.open.has(r.sys_id);
  const shared = r._.shared;
  const body = kv([
    ['Tabela', esc(r._.table || '—'), true],
    ['Tipo', esc(r.type || '—')],
    ['Agregação', esc(r.aggregate || '—')],
    has(r.column) ? ['Agrupa por', esc(r.column), true] : null,
    ['Dono', esc(r._.dono || '—')],
    has(r.roles) ? ['Roles', esc(r.roles)] : null,
    ['Publicado', isTrue(r.is_published) ? '<span class="yes">Sim</span>' : 'Não'],
    ['Agendado', isTrue(r.is_scheduled) ? '<span class="yes">Sim</span>' : 'Não'],
    has(r.sys_created_on) ? ['Criado em', esc(r.sys_created_on), true] : null,
    has(r.sys_updated_on) ? ['Atualizado em', esc(r.sys_updated_on), true] : null,
    ['sys_id', sysid(r.sys_id), true]
  ])
  + (r.description ? note('Descrição', stripHtml(r.description)) : '')
  + condBlock('Filtro', r.filter, r.filter_label)
  + citeBlock(r) + offBlock(r)
  + (r._.cols.length
      ? `<div class="cond-wrap"><div class="cl">Colunas (${fmt(r._.cols.length)})</div>${
          r._.cols.map(c => `<span class="pill"><code>${esc(c)}</code></span>`).join(' ')}</div>`
      : '')
  + (shared.length
      ? `<div class="cond-wrap"><div class="cl">Compartilhado com (${fmt(shared.length)})</div>${
          shared.map(x => `<span class="pill">${esc(x.type === 'group' ? 'grupo' : 'usuário')}: ${esc(disp(x))}</span>`).join(' ')}</div>`
      : '');

  return `<article class="card${open ? ' open' : ''}" data-id="${esc(r.sys_id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(r.sys_id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title"><p class="nm">${esc(r.title || '(sem título)')}</p>
          <div class="en">${esc(r._.dono || '')}</div></div>
        <span class="stat mute">${ICON.chart}${esc(r.type || '—')}</span>
      </div>
      <div class="ch-meta">
        ${tablePill(r._.table)}
        ${citeTag(r)}
        ${shared.length ? `<span class="pill">compartilhado com ${fmt(shared.length)}</span>` : '<span class="pill">não compartilhado</span>'}
        ${isTrue(r.is_scheduled) ? '<span class="pill">agendado</span>' : ''}
      </div>
    </button>
    ${open ? `<div class="card-body"><div class="sec-body" style="padding-top:14px">${body}</div></div>` : ''}
  </article>`;
}

/* ---------- portais ----------
   São dois registros. Grid paginado de cards para dois registros não faz
   sentido, então esta aba é uma página: os portais e, principalmente, a
   cobertura — qual catálogo está em qual portal e qual não está em nenhum. */
function portalPage() {
  const cats = arr(S.scope.catalogs);
  const semPortal = arr(S.scope.catalogs_without_portal);

  const cards = S.portals.map(p => {
    const linhas = p._.cats.slice().sort((a, b) => num(a.order) - num(b.order)).map(c => {
      const cat = cats.find(x => x.sys_id === rid(c));
      return `<tr>
        <td>${esc(disp(c))}</td>
        <td class="num">${cat ? fmt(cat.items) : '—'}</td>
        <td>${isTrue(c.active) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'}</td>
        <td class="num">${esc(c.order || '—')}</td>
      </tr>`;
    }).join('');

    const tabela = linhas
      ? `<div class="tbl-scroll"><table class="tbl">
          <thead><tr><th>Catálogo</th><th>Itens</th><th>Mapeamento ativo</th><th>Ordem</th></tr></thead>
          <tbody>${linhas}</tbody></table></div>`
      : emptySec('Nenhum catálogo mapeado neste portal.');

    return `<div class="portal">
      <div class="portal-head">
        <div class="pt">
          <div class="t">${esc(p.title || '(sem título)')}</div>
          <div class="u"><code>/${esc(p.url_suffix || '')}</code></div>
        </div>
        ${isTrue(p.inactive) ? `<span class="stat crit">${ICON.warn}inativo</span>` : `<span class="stat good">${ICON.check}ativo</span>`}
      </div>
      <div class="sec-body" style="padding-top:12px">
        ${kv([
          ['Catálogos mapeados', `<b>${fmt(p._.cats.length)}</b>`
            + (p._.ativos < p._.cats.length ? ` <span class="ign">(${fmt(p._.ativos)} com mapeamento ativo)</span>` : '')],
          ['Tema', esc(disp(p.theme) || '—')],
          ['Página inicial', esc(disp(p.homepage) || '—'), true],
          ['Página de login', esc(disp(p.login_page) || '—'), true],
          ['Exige autenticação', isTrue(p.enable_portal_authentication) ? '<span class="yes">Sim</span>' : '<span class="no">Não</span>'],
          ['Login local', isTrue(p.enable_local_login) ? 'Sim' : 'Não'],
          ['Busca com IA', isTrue(p.enable_ais) ? 'Sim' : 'Não'],
          ['Favoritos', isTrue(p.enable_favorites) ? 'Sim' : 'Não'],
          ['Portal padrão', isTrue(p.default) ? '<span class="yes">Sim</span>' : 'Não'],
          has(p.sys_updated_on) ? ['Atualizado em', esc(p.sys_updated_on), true] : null,
          ['sys_id', sysid(p.sys_id), true]
        ])}
        ${tabela}
      </div>
    </div>`;
  }).join('');

  const cobertura = cats.length
    ? `<div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>Catálogo</th><th>Itens</th><th>Em qual portal</th></tr></thead>
        <tbody>${cats.slice().sort((a, b) => b.items - a.items).map(c => {
          const onde = S.portals.filter(p => p._.cats.some(m => rid(m) === c.sys_id));
          return `<tr>
            <td>${esc(c.title)}</td>
            <td class="num">${fmt(c.items)}</td>
            <td>${onde.length
              ? onde.map(p => {
                  const m = p._.cats.find(x => rid(x) === c.sys_id);
                  return `<span class="pill">${esc(p.title)}${isTrue(m.active) ? '' : ' — mapeamento inativo'}</span>`;
                }).join(' ')
              : '<span class="flag req">nenhum</span>'}</td>
          </tr>`;
        }).join('')}</tbody></table></div>`
    : emptySec('O export não trouxe a lista de catálogos (related_scope.catalogs).');

  return `<div class="page">
    <div class="page-head">
      <h2>Portais</h2>
      <p>${fmt(S.portals.length)} portal(is) no export. Um catálogo só é alcançável pelo usuário se estiver mapeado em algum portal.</p>
    </div>
    ${semPortal.length ? `<div class="note alert">
        <div class="t">${fmt(semPortal.length)} catálogo(s) fora de qualquer portal</div>
        ${semPortal.map(c => esc(c.title) + ' (' + fmt(c.items) + ' itens)').join(' · ')}
      </div>` : ''}
    <div class="portals">${cards || emptySec('Nenhum portal no export.')}</div>
    <div class="page-head" style="margin-top:22px">
      <h2>Cobertura por catálogo</h2>
      <p>Onde cada catálogo aparece.${semPortal.length ? ' ' + fmt(semPortal.length) + ' não aparece(m) em portal nenhum.' : ''}</p>
    </div>
    ${cobertura}
  </div>`;
}

/* =========================================================
   TO BE — o catálogo que vamos construir

   Esta seção lê um SEGUNDO arquivo, gerado depois do mapeamento: para cada
   item mapeado, o que ele vira. Um item pode virar ele mesmo alterado, ser
   dividido em N itens novos, ou ficar como está à espera de análise humana.

   Mora em `file-to-be/`, separado do AS IS de propósito — são dois assuntos, e
   uma lista só faria escolher o arquivo errado.

   O vínculo entre os dois arquivos é o `sys_id` do item original (repetido em
   `novos_itens[].origem_sys_id`). Por isso a seção só existe depois que o
   primeiro arquivo está carregado: sem o AS IS não há de-para, só metade.
   ========================================================= */
const TB_ST = {
  conversacional: { lbl: 'Conversacional', cls: 'good', cap: 'intenção única — vira um item conversacional' },
  dividido:       { lbl: 'Dividido',       cls: 'warn', cap: 'tinha mais de uma intenção e virou mais de um item' },
  analise_humana: { lbl: 'Análise humana', cls: 'crit', cap: 'fica como está até alguém decidir' }
};
const tbSt = s => TB_ST[s] || { lbl: s || '—', cls: 'mute', cap: '' };

const TB_AC = {
  alterar: { lbl: 'altera o item de hoje', cls: 'warn' },
  criar:   { lbl: 'item novo',             cls: 'good' },
  manter:  { lbl: 'fica como está',        cls: 'mute' }
};
const tbAc = a => TB_AC[a] || { lbl: a || '—', cls: 'mute' };

/* ---------- por que ficou em análise humana ----------
   Vem de `itens[].classificacao_humana`, que o conversor grava com
   scripts/classifica-analise-humana.js. Duas leituras:
   - motivos: categorias tiradas do texto do motivo por regra fixa (um item
     pode ter várias); `principal` é a primeira pela ordem de prioridade;
   - componentes: o que o item tem no AS IS (MRVS, custom/macro/widget,
     scripts sem VA Supported, onSubmit), contado no export.
   Arquivo sem esse bloco: a seção simplesmente não aparece. */
const MOT_COR = { destino: '#8a63d2', intencao: 'var(--warning)', logica: 'var(--critical)', dados: '#c77d2e', agravante: 'var(--muted, #888)' };
const COMP = [
  { k: 'mrvs',     lbl: 'Com MRVS (multi-row)',          sub: 'tabela de várias linhas no formulário', f: c => arr(c.mrvs).length > 0 },
  { k: 'custom',   lbl: 'Com custom, macro ou widget',   sub: 'tipo 14/15/17, no item ou em set',      f: c => arr(c.custom).length > 0 },
  { k: 'customIt', lbl: 'Custom no próprio item',        sub: 'não só o u_box_custom do User data',    f: c => (c.custom_no_item || 0) > 0 },
  { k: 'semva',    lbl: 'Com script sem VA Supported',   sub: 'client script ativo, item ou set',      f: c => (c.sem_va || 0) > 0 },
  { k: 'semvaIt',  lbl: 'Script sem VA no próprio item', sub: 'fora dos sets compartilhados',          f: c => (c.sem_va_no_item || 0) > 0 },
  { k: 'onsubmit', lbl: 'Com onSubmit',                  sub: 'validação ou bloqueio no envio',        f: c => (c.onsubmit || 0) > 0 },
  { k: 'vazio',    lbl: 'Sem nenhuma pergunta',          sub: 'nem no item nem nos sets',              f: c => !c.variaveis }
];
function motivoMeta() { return S.tobe && S.tobe.meta && S.tobe.meta.classificacao_humana || null; }
function motivoCat(id) {
  const m = motivoMeta();
  return (m && arr(m.categorias).find(c => c.id === id)) || { id, lbl: id === 'outro' ? 'Outro (sem regra)' : id, grupo: '' };
}
function motivoLbl(id) { return motivoCat(id).lbl; }
function motivoCurto(id) { const c = motivoCat(id); return c.curto || c.lbl; }
function motivoBate(o, f) {
  const c = o._.cls;
  if (!c) return false;
  const [tipo, id] = f.split(':');
  if (tipo === 'p') return c.principal === id;
  if (tipo === 'm') return arr(c.motivos).includes(id);
  if (tipo === 'c') { const x = COMP.find(k => k.k === id); return !!(x && c.componentes && x.f(c.componentes)); }
  return true;
}
function motivoSelect() {
  const m = motivoMeta();
  if (!m) return '';
  const o = (v, t) => `<option value="${esc(v)}"${S.tbMotivo === v ? ' selected' : ''}>${esc(t)}</option>`;
  const cats = arr(m.categorias);
  return `<select class="sel" data-f="tbMotivo">
    <option value="">Análise humana: qualquer motivo</option>
    <optgroup label="Motivo principal">${cats.filter(c => (m.principal || {})[c.id]).map(c => o('p:' + c.id, c.lbl + ' (' + m.principal[c.id] + ')')).join('')}</optgroup>
    <optgroup label="Tem o motivo (entre outros)">${cats.filter(c => c.itens).map(c => o('m:' + c.id, c.lbl + ' (' + c.itens + ')')).join('')}</optgroup>
    <optgroup label="Tem o componente">${COMP.map(k => o('c:' + k.k, k.lbl)).join('')}</optgroup>
  </select>`;
}
function motivoBloco(o) {
  const c = o._.cls;
  if (!c) return '';
  const p = motivoCat(c.principal);
  const outros = arr(c.motivos).filter(id => id !== c.principal);
  const k = c.componentes;
  const comp = k ? [
    arr(k.mrvs).length ? `<b>MRVS:</b> ${esc(arr(k.mrvs).join(', '))}` : '',
    arr(k.custom).length ? `<b>Custom/macro/widget:</b> ${esc(arr(k.custom).map(x => `${x.name} (${x.forma}${x.origem === 'item' ? ', no item' : ', set ' + x.origem})`).join(', '))}` : '',
    `<b>Client scripts sem VA Supported:</b> ${fmt(k.sem_va || 0)} de ${fmt(k.client_scripts || 0)}${k.sem_va_no_item ? ' (' + fmt(k.sem_va_no_item) + ' no item)' : ''}`,
    `<b>onSubmit:</b> ${fmt(k.onsubmit || 0)}`,
    `<b>UI policies:</b> ${fmt(k.ui_policies || 0)}`,
    `<b>Perguntas:</b> ${fmt(k.variaveis || 0)}`
  ].filter(Boolean).join(' &middot; ') : '<span class="ign">item sem correspondência no AS IS</span>';
  return `<div class="note"><div class="t">Classificação do motivo</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px">
      <span class="flag req" title="motivo principal, pela ordem de prioridade">${esc(p.lbl)}</span>
      ${outros.map(id => `<span class="flag ro">${esc(motivoLbl(id))}</span>`).join('')}
    </div>
    <div style="font-size:12px;line-height:1.6">${comp}</div>
  </div>`;
}
function motivoOverview() {
  const m = motivoMeta();
  if (!m) return '';
  const hum = S.tobe.itens.filter(o => o._.cls);
  if (!hum.length) return '';
  const G = m.grupos || {};
  const tile = (k, lbl, val, sub, cor, tip) => `<button class="tile tb" style="--tc:${cor}" data-act="tb-mot" data-k="${esc(k)}"
      aria-pressed="${S.tbMotivo === k}" title="${esc((tip ? tip + ' — ' : '') + 'ver estes itens no de-para')}">
    ${CARET}
    <div class="lbl"><span class="dot"></span>${esc(lbl)}</div>
    <div class="val">${fmt(val)}</div>
    <div class="sub">${esc(sub)}</div>
  </button>`;
  const prin = Object.entries(m.principal || {}).sort((a, b) => b[1] - a[1])
    .map(([id, n]) => { const c = motivoCat(id); return tile('p:' + id, c.curto || c.lbl, n, c.lbl, MOT_COR[c.grupo] || 'var(--critical)', G[c.grupo]); }).join('');
  const rec = barChart('Motivos que se repetem',
    'Quantos itens em análise humana citam cada motivo. Um item pode ter vários. Clique numa barra para ver quais.',
    arr(m.categorias).filter(c => c.itens).map(c => ({
      label: (c.curto || c.lbl) + (c.grupo === 'agravante' ? ' (agravante)' : ''), value: c.itens, unit: 'itens',
      items: hum.filter(o => arr(o._.cls.motivos).includes(c.id)).map(o => o.name)
    })), 0, textPills);
  const comps = COMP.map(k => {
    const n = hum.filter(o => o._.cls.componentes && k.f(o._.cls.componentes)).length;
    return n ? tile('c:' + k.k, k.lbl, n, k.sub, 'var(--c-tobe)') : '';
  }).join('');
  return `<div class="ov-sub">Por que ficaram em análise humana &middot; ${fmt(hum.length)} itens</div>
    <p style="margin:-4px 0 10px;font-size:12px;color:var(--muted, #8b949e)">Motivo principal: o primeiro motivo do item pela ordem de prioridade
      (destino do item → lógica sem conversão → redesenho → cadastro → agravantes). Regra fixa sobre o texto do motivo,
      em ${esc(m.script || 'classifica-analise-humana.js')}. Clique num tile para filtrar o de-para.</p>
    <div class="tiles">${prin}</div>
    <div style="margin-top:14px">${rec}</div>
    <div class="ov-sub">O que esses itens têm (contado no AS IS)</div>
    <div class="tiles">${comps}</div>`;
}

/* ---------- indexação ---------- */
function prepTobe(o, oi) {
  const novos = arr(o.novos_itens);
  const base = S.itemById.get(o.sys_id) || null;

  novos.forEach((n, ni) => {
    const vars = arr(n.catalog_variables);
    const flows = arr(n.flows_relacionados);
    /* UI policies e client scripts novos ainda não têm sys_id — a chave de
       expansão precisa de uma, senão dois blocos novos colidem no mesmo card */
    arr(n.catalog_ui_policies).forEach((p, k) => { if (!p.sys_id) p._k = `nv${oi}.${ni}.p${k}`; });
    arr(n.catalog_client_script).forEach((c, k) => { if (!c.sys_id) c._k = `nv${oi}.${ni}.c${k}`; });

    n._ = {
      origem: o,
      vars,
      novas:    vars.filter(v => !v.origem_sys_id).length,
      comLabel: vars.filter(v => has(v.conversational_label)).length,
      foraVA:   vars.filter(v => isTrue(v.not_available_conversation)).length,
      regex:    vars.filter(v => has(v.validation_regex)).length,
      vsets: arr(n.catalog_variable_sets).length,
      /* perguntas que vêm dos variable sets, resolvidas no arquivo AS IS */
      vsVars: arr(n.catalog_variable_sets).reduce((s, l) => {
        const vs = S.vsetById.get(rid(l.variable_set));
        return s + (vs ? vs._.n.vars : 0);
      }, 0),
      uip:   arr(n.catalog_ui_policies).length,
      cs:    arr(n.catalog_client_script).length,
      conv:  arr(n.conversoes),
      flows,
      ajustes: flows.filter(f => has(f.ajuste)).length,
      frases:  arr(n.frases_exemplo),
      /* O TO BE traz o mesmo bloco `reference_choices` do mapeamento, e mais
         duas decisões: `oferta_fixa` crava uma oferta no item novo (é o que o
         desmembramento faz — o item passa a ser a oferta) e `variavel_oferta`
         diz qual pergunta fazia essa escolha. Quando ela não está mais entre as
         variáveis do formulário novo, a pergunta sumiu — que é o ganho. */
      rc: (normRc(n), arr(n.reference_choices)),
      ofertas: arr(n.reference_choices).flatMap(b => arr(b.options).map(prepOffer)),
      /* "alterar" reaproveita o registro de hoje; "criar" nasce sem sys_id */
      mesmoReg: !!n.sys_id && n.sys_id === o.sys_id,
      renomeia: !!base && has(n.name) && n.name !== base.name
    };
    /* mesma régua do AS IS, inclusive o peso reduzido do que vem de variable set
       compartilhado — é o que permite comparar o antes e o depois */
    /* a oferta cravada: pelo id quando o arquivo o traz, pelo nome quando a
       lista foi montada sem id — o objeto da lista é quem manda */
    const fx = n.oferta_fixa;
    const fxNome = (isRef(fx) ? disp(fx) : (typeof fx === 'string' ? fx : '')).trim().toLowerCase();
    n._.fixaId = isRef(fx) ? rid(fx) : (typeof fx === 'string' ? fx : '');
    n._.fixa = n._.ofertas.filter(o => has(o.sys_id) && n._.fixaId && o.sys_id === n._.fixaId)[0]
      || n._.ofertas.filter(o => fxNome && String(o.name || '').trim().toLowerCase() === fxNome)[0]
      || null;
    n._.varOferta = (n.variavel_oferta && n.variavel_oferta.sys_id) ? n.variavel_oferta : null;
    n._.perguntaSai = !!n._.varOferta && !vars.some(v =>
      v.sys_id === n._.varOferta.sys_id || v.origem_sys_id === n._.varOferta.sys_id);
    n._.cx = complexity(n);
    n._.cxp = processo(flows);
  });

  const vd = novos.reduce((a, n) => a + n._.vars.length, 0);
  const vsd = novos.reduce((a, n) => a + n._.vsets, 0);
  /* para ordenar a lista pelo que fica mais pesado depois */
  const cxMax = novos.reduce((m, n) => Math.max(m, n._.cx.score), 0);
  o._ = {
    base, novos,
    n: novos.length,
    acoes: [...new Set(novos.map(n => n.acao_item))],
    naoUsadas: arr(o.variaveis_nao_utilizadas),
    varsAntes: base ? base._.n.vars : 0,
    varsDepois: vd,
    vsetsDepois: vsd,
    cxMax,
    /* níveis dos itens novos agrupados, para o resumo no cabeçalho do card */
    cxMix: ['Alta', 'Média', 'Baixa']
      .map(l => ({ l, n: novos.filter(n => n._.cx.level === l).length }))
      .filter(x => x.n),
    ajustes: novos.reduce((a, n) => a + n._.ajustes, 0),
    servicos: new Set(novos.flatMap(n => csdmServicos(n).map(a => a.nome))).size,
    ofertasCsdm: novos.reduce((a, n) => a + csdmOfertas(n).length, 0),
    derivAH: novos.filter(n => n.status_conversa === 'analise_humana').length,
    vol: base ? base._.vol : null,
    cls: (o.classificacao_humana && typeof o.classificacao_humana === 'object') ? o.classificacao_humana : null,
    blob: [o.name, tbSt(o.status).lbl, o.motivo,
      o.classificacao_humana ? arr(o.classificacao_humana.motivos).map(motivoLbl).join(' ') : '',
      novos.map(n => `${n.name} ${n.short_description} ${n.table_name} ${n.tema || ''} ${csdmOfertas(n).map(x => x.servico + ' ' + x.nome).join(' ')} ${arr(n.frases_exemplo).join(' ')} ${
        n._.ofertas.map(x => x.name + ' ' + (x.number || '')).join(' ')}`).join(' ')
    ].join(' ').toLowerCase()
  };
}

function ingestToBe(text, name) {
  let data;
  try { data = JSON.parse(text); }
  catch (e) { toast('JSON inválido: ' + e.message); return false; }

  const lista = arr(data && (data.itens ?? data.items));
  if (!lista.length || !lista.some(o => Array.isArray(o.novos_itens))) {
    toast('Este não parece o arquivo do TO BE: falta "itens[].novos_itens".');
    return false;
  }

  lista.forEach(prepTobe);

  const novos = lista.flatMap(o => o._.novos);
  const cont = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  const comBase = lista.filter(o => o._.base);
  /* os itens "manter" trazem o formulário de hoje copiado tal e qual. Contá-los
     como trabalho a fazer inflaria tudo — o trabalho está no que muda. */
  const mudam = novos.filter(n => n.acao_item !== 'manter');
  const vars = mudam.flatMap(n => n._.vars);
  const baseM12 = S.items.reduce((a, i) => a + i._.vol.m12, 0);
  const loteM12 = comBase.reduce((a, o) => a + (o._.base._.vol.medido ? o._.base._.vol.m12 : 0), 0);
  const top20 = S.items.filter(i => i._.vol.medido).slice()
    .sort((a, b) => b._.vol.m12 - a._.vol.m12).slice(0, 20);
  const idsLote = new Set(lista.map(o => o.sys_id));

  S.tobe = {
    raw: data,
    srcName: name || 'to-be.json',
    meta: (data.metadata && typeof data.metadata === 'object') ? data.metadata : {},
    itens: lista,
    novos,
    T: {
      orig: lista.length,
      novos: novos.length,
      st: cont(lista, o => o.status),
      ac: cont(novos, n => n.acao_item),
      semBase: lista.length - comBase.length,
      pendentes: arr((data.metadata || {}).pendentes_sem_spec_valida),
      mudam: mudam.length,
      vars: vars.length,
      varsNovas: vars.filter(v => !v.origem_sys_id).length,
      vsVars: mudam.reduce((s, n) => s + n._.vsVars, 0),
      vsets: new Set(mudam.flatMap(n => arr(n.catalog_variable_sets).map(l => rid(l.variable_set)))).size,
      comLabel: vars.filter(v => has(v.conversational_label)).length,
      descartadas: lista.reduce((a, o) => a + o._.naoUsadas.length, 0),
      ajustes: lista.reduce((a, o) => a + o._.ajustes, 0),
      varsAntes: comBase.reduce((a, o) => a + o._.varsAntes, 0),
      varsDepois: lista.reduce((a, o) => a + o._.varsDepois, 0),
      /* o arquivo do mapeamento pode não trazer volume; zero aqui seria mentira */
      volMedido: !!S.totals.volPresentes && comBase.some(o => o._.base._.vol.medido),
      loteM12, baseM12,
      volPct: baseM12 ? Math.round((loteM12 / baseM12) * 100) : 0,
      /* ofertas: o TO BE cobre um subconjunto do que o mapeamento apresenta —
         o que fica de fora é decisão, não esquecimento, e por isso é contado */
      ofertas: new Set(mudam.flatMap(n => n._.ofertas.map(offChave))).size,
      ofertasAsIs: new Set(S.offers.map(offChave)).size,
      ofertasFora: S.offers.length
        ? new Set(S.offers.filter(o => !new Set(mudam.flatMap(n => n._.ofertas.map(offChave))).has(offChave(o)))
            .map(offChave)).size
        : 0,
      ofertasNaoOp: [...new Map(mudam.flatMap(n => n._.ofertas.map(o => [offChave(o), o]))).values()]
        .filter(o => !o._.ativa && !o._.semStatus).length,
      comFixa: mudam.filter(n => n._.fixa).length,
      semFixa: mudam.filter(n => !n._.fixa && n._.ofertas.length).length,
      comLista: mudam.filter(n => n._.ofertas.length > 1).length,
      perguntasFora: mudam.filter(n => n._.perguntaSai).length,
      cxAlta: comBase.filter(o => o._.base._.cx.level === 'Alta').length,
      noTop20: top20.filter(i => idsLote.has(i.sys_id)).length
    }
  };
  S.tbStatus = ''; S.tbAcao = ''; S.tbMotivo = '';
  S.open.clear(); S.openSec.clear(); S.openSub.clear();
  return true;
}

/* ---------- blocos do TO BE ---------- */
/* o de-para, dito de forma explícita: o que existe hoje, e no que ele vira */
function tbFlowStrip(o) {
  const b = o._.base;
  const hoje = b
    ? `<button class="pill" data-act="goto" data-id="${esc(b.sys_id)}"
         title="Abrir este item na aba Itens de catálogo">${esc(b.name)}</button>
       <div class="cxl">${cxBadge(b._.cx)}</div>
       <div class="m"><code>${esc(b.table_name || '—')}</code> &middot; ${fmt(b._.n.vars)} variáveis próprias
         &middot; ${fmt(b._.n.vsets)} variable sets
         &middot; ${b._.vol.medido ? fmt(b._.vol.m12) + ' chamados em 12 meses' : 'volume não medido'}</div>`
    : `<span class="pill">${esc(o.name)}</span>
       <div class="m"><span class="ign">este sys_id não está no arquivo AS IS carregado</span></div>`;

  const vira = o._.novos.map(n => {
    const a = tbAc(n.acao_item);
    return `<div class="tb-nv">
      <span class="stat ${a.cls}">${esc(a.lbl)}</span>
      ${cxBadge(n._.cx)}
      <span class="nm">${esc(n.name || '(sem nome)')}</span>
      <span class="m"><code>${esc(n.table_name || '—')}</code>
        &middot; ${fmt(n._.vars.length)} variáveis próprias${n._.vsets ? ' + ' + fmt(n._.vsVars) + ' em ' + (n._.vsets === 1 ? '1 variable set' : fmt(n._.vsets) + ' variable sets') : ''}
        &middot; ${fmt(n._.comLabel)} com rótulo conversacional</span>
    </div>`;
  }).join('');

  return `<div class="tb-flow">
    <div class="tb-side">
      <div class="l">Hoje</div>
      ${hoje}
    </div>
    <div class="tb-arrow" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>
      <b>${fmt(o._.n)}</b>
    </div>
    <div class="tb-side">
      <div class="l">Vira</div>
      ${vira}
    </div>
  </div>`;
}

/* a tabela de variáveis do TO BE tem uma coluna que a do AS IS não tem: o
   rótulo conversacional, que é o que a Virtual Agent vai perguntar */
function tbVarsTable(vars) {
  if (!vars.length) return emptySec('Este item não tem variáveis próprias.');
  const rows = vars.slice().sort((a, b) => num(a.order) - num(b.order)).map(v => {
    const marcas = [];
    if (!v.origem_sys_id)                     marcas.push('<span class="flag new">nova</span>');
    if (isTrue(v.mandatory))                  marcas.push('<span class="flag req">obrigatório</span>');
    if (isTrue(v.not_available_conversation)) marcas.push('<span class="flag off">fora da VA</span>');
    if (has(v.valor_fixo))                    marcas.push('<span class="flag map">valor fixo</span>');
    if (has(v.validation_regex))              marcas.push('<span class="flag ro">regex</span>');
    if (!isTrue(v.active))                    marcas.push('<span class="flag off">inativo</span>');
    const ch = arr(v.question_choices).filter(c => !isTrue(c.inactive));
    return `<tr>
      <td class="num">${esc(v.order)}</td>
      <td class="mono">${esc(v.name)}</td>
      <td>${esc(v.question_text || '—')}</td>
      <td>${has(v.conversational_label)
            ? esc(v.conversational_label)
            : '<span class="ign">sem rótulo</span>'}</td>
      <td>${esc(v.type_label || v.type)}${ch.length ? `<br><small style="color:var(--ink-3)">${fmt(ch.length)} opções</small>` : ''}</td>
      <td>${marcas.join('') || '<span class="ign">—</span>'}</td>
    </tr>`;
  }).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>#</th><th>Variável</th><th>Pergunta (formulário)</th><th>Rótulo conversacional</th><th>Tipo</th><th>Marcas</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function tbConvTable(list) {
  const rows = list.map(c => `<tr>
      <td>${esc(c.origem || '—')}</td>
      <td class="mono">${esc(c.tipo || '—')}</td>
      <td>${esc(c.como || '—')}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>O que existia</th><th>Tipo</th><th>Virou</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function tbFlowsTable(list) {
  const rows = list.map(f => `<tr>
      <td>${esc(f.name || '—')}<br>${f.sys_id ? sysid(f.sys_id) : ''}</td>
      <td><code class="clamp" title="${esc(f.trigger_condition || '')}">${esc(f.trigger_condition || '—')}</code></td>
      <td>${has(f.ajuste)
            ? `<span class="flag req">ajustar</span> ${esc(f.ajuste)}`
            : '<span class="ign">segue como está</span>'}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>Flow</th><th>Condição do gatilho</th><th>O que fazer</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function tbNaoUsadas(list) {
  const rows = list.map(v => `<tr>
      <td class="mono">${esc(v.name || '—')}</td>
      <td>${esc(v.motivo || '—')}</td>
    </tr>`).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>Variável</th><th>Por que saiu</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function tbBlock(titulo, n, body) {
  return `<div class="tb-blk"><div class="tb-blk-h">${esc(titulo)}<span class="n">${fmt(n)}</span></div>${body}</div>`;
}

/* corpo de um item novo. Para "manter" não há o que detalhar: o item segue
   sendo o de hoje, e repetir aqui o formulário inteiro seria só ruído. */
/* As ofertas do item novo. O que interessa aqui é outra coisa do que no
   mapeamento: lá a pergunta é "o que esta lista oferece?"; aqui é "esta lista
   ainda existe?". Um item com oferta cravada não pergunta mais nada. */
function tbOfertaBlock(n, scope) {
  if (!n._.rc.length && !n._.fixa) return '';

  const fixa = n._.fixa;
  const lista = n._.ofertas;
  const b = n._.rc[0] || {};

  const cabeca = fixa
    ? kv([
        ['Oferta cravada no item', esc(fixa.name) + (fixa.number ? ' <span class="ign">' + esc(fixa.number) + '</span>' : '')],
        ['Status', fixa._.semStatus ? '<span class="ign">não informado</span>'
                 : fixa._.ativa ? '<span class="yes">Operacional</span>'
                                : '<span class="no">' + esc(fixa.operational_status_label || '—') + '</span>'],
        ['Grupo de suporte', esc(fixa._.grupo || '—')],
        fixa._.sla ? ['SLA', esc(fixa._.sla)] : null,
        ['Exige aprovação', fixa._.aprova ? 'Sim' : '<span class="ign">não</span>'],
        fixa._.crit ? ['Critério de acesso', esc(fixa._.crit)] : null
      ])
    : emptySec(lista.length > 1
        ? 'Nenhuma oferta cravada: o item novo continua perguntando qual é, entre as ' + fmt(lista.length) + ' da lista.'
        : 'Nenhuma oferta cravada neste item.');

  const pergunta = n._.varOferta
    ? `<div class="cond-wrap"><div class="cl">A pergunta que escolhia a oferta</div>
        <span class="pill">` + esc(n._.varOferta.sys_id ? (n._.varOferta.set || 'variável do item') : '—') + `</span>
        ` + (n._.perguntaSai
            ? '<span class="flag new">saiu do formulário novo</span>'
            : '<span class="flag ro">continua no formulário novo</span>') + `</div>`
    : '';

  const meta = n._.rc.length ? kv([
    ['Tabela de referência', esc(b.reference_table || '—'), true],
    ['Tipo de filtro', b.qualifier_mode === 'advanced' ? 'script (advanced)' : 'condição (simple)'],
    ['Ofertas na lista', fmt(lista.length)]
  ]) : '';

  void scope;
  return cabeca + pergunta + meta
    + (lista.length > 1 || !fixa ? offTable(lista) : '');
}

/* ---------- modo CSDM ----------
   Cada item novo atende um ou mais Serviços (cmdb_ci_service, a pergunta
   "Application" do set CSDM Data), cada um com as suas Service Offerings.
   No painel chamamos de "Serviço" para não confundir com o Application do CMDB. */
const OF_ST = {
  existente:  { lbl: 'Existente',  cls: 'good', cap: 'já existe e está ligada a um item' },
  a_vincular: { lbl: 'A vincular', cls: 'warn', cap: 'provavelmente existe no CMDB; casar na leitura da instância' },
  a_criar:    { lbl: 'A criar',    cls: 'mute', cap: 'proposta nova' }
};
const ofSt = s => OF_ST[s] || { lbl: s || '—', cls: 'mute', cap: '' };
const BLQ_LBL = { custom_widget: 'Widget / custom', onsubmit: 'onSubmit', script_sem_va: 'Script sem VA Supported', mrvs: 'Multi-row variable set' };
// critério da análise humana: código ou {outro: 'texto livre'} (formato aceito pelo validador)
function critTxt(c) {
  if (c == null || c === '') return '—';
  if (typeof c !== 'object') return String(c);
  if (c.outro != null) return `Outro: ${c.outro}`;
  return Object.entries(c).map(([k, v]) => `${k}: ${v}`).join('; ');
}
function csdmServicos(n) { return arr(n.csdm && n.csdm.applications); }
function csdmOfertas(n) { return csdmServicos(n).flatMap(a => arr(a.ofertas).map(o => ({ ...o, servico: a.nome }))); }

function tbCsdmBlock(n) {
  const sv = csdmServicos(n);
  if (!sv.length) return '';
  const rows = sv.map(a => arr(a.ofertas).map((o, k) => `<tr>
      ${k === 0 ? `<td rowspan="${arr(a.ofertas).length}"><b>${esc(a.nome)}</b>${a.sys_id ? '<br>' + sysid(a.sys_id) : '<br><span class="ign">a casar no CMDB</span>'}</td>` : ''}
      <td>${esc(o.nome)}${o.sys_id ? '<br>' + sysid(o.sys_id) : ''}</td>
      <td><span class="stat ${ofSt(o.status).cls}" title="${esc(ofSt(o.status).cap)}">${esc(ofSt(o.status).lbl)}</span></td>
      <td>${o.tipo_padrao ? esc(o.tipo_padrao) : '<span class="ign">específica</span>'}</td>
      <td class="mono">${esc(o.origem || '')}</td>
    </tr>`).join('')).join('');
  return `<div class="tbl-scroll"><table class="tbl">
    <thead><tr><th>Serviço</th><th>Service Offering</th><th>Status</th><th>Tipo padrão</th><th>De onde veio</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function tbConversaBlock(n) {
  if (!n.status_conversa) return '';
  const st = tbSt(n.status_conversa);
  const cod = arr(n.bloqueadores_codigo);
  const proprios = cod.filter(b => b.origem !== 'set_padrao');
  const doPadrao = cod.length - proprios.length;
  const linhasCod = proprios.map(b => `<tr><td>${esc(BLQ_LBL[b.code] || b.code)}</td><td>${esc(b.onde || '')}</td><td>${esc(b.origem === 'set' ? 'variable set' : 'item')}</td><td>${esc(b.detalhe || '')}</td></tr>`).join('');
  return kv([
      ['Conversa', `<span class="stat ${st.cls}">${esc(st.lbl)}</span>`],
      n.criterio ? ['Critério', esc(critTxt(n.criterio))] : null,
      ['Bloqueadores do item', proprios.length ? fmt(proprios.length) : '<span class="ign">nenhum</span>'],
      doPadrao ? ['Do set padrão', `${fmt(doPadrao)} <span class="ign">comuns a todos; resolvidos no set</span>`] : null,
      arr(n.sets_padrao_adicionados).length ? ['Sets padrão', esc(arr(n.sets_padrao_adicionados).join(', '))] : null
    ])
    + (n.motivo_derivado ? note('Por que', n.motivo_derivado) : '')
    + (arr(n.bloqueadores).length ? `<div class="cond-wrap"><div class="cl">Bloqueadores e notas (análise)</div>${textPills(arr(n.bloqueadores))}</div>` : '')
    + (linhasCod ? `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Bloqueador (código)</th><th>Onde</th><th>Origem</th><th>Detalhe</th></tr></thead><tbody>${linhasCod}</tbody></table></div>` : '');
}

function tbNovoBody(n, scope) {
  const id = scope + '|' + (n.sys_id || n.name || '');
  const ident = kv([
    ['O que acontece', `<span class="stat ${tbAc(n.acao_item).cls}">${esc(tbAc(n.acao_item).lbl)}</span>`],
    ['Tabela destino', esc(n.table_name || '—'), true],
    ['Classe', n.sys_class_name === 'sc_cat_item_producer' ? 'Record Producer' : esc(n.sys_class_name), true],
    ['Redirecionamento', esc(n.redirect_url || '—'), true],
    has(n.category) ? ['Categoria', esc(disp(n.category))] : null,
    has(n.sc_catalogs) ? ['Service catalog', esc(disp(n.sc_catalogs))] : null,
    isTrue(n.make_item_non_conversational) ? ['Conversacional', '<span class="no">desligado no item</span>'] : null,
    isTrue(n.turn_off_nowassist_conversation) ? ['Now Assist', '<span class="no">desligado no item</span>'] : null,
    ['Complexidade', cxBadge(n._.cx) + ` <span class="ign">${fmt(n._.cx.score)} pontos, pela mesma régua do AS IS</span>`],
    ['Processo', procBadge(n._.cxp) + ` <span class="ign">${fmt(n._.cxp.proprios)} flow(s) por nome${
      n._.cxp.tabela ? ', ' + fmt(n._.cxp.tabela) + ' de tabela' : ''}</span>`],
    n.sys_id ? ['sys_id', sysid(n.sys_id), true] : ['sys_id', '<span class="ign">ainda não existe — será criado</span>'],
    n.origem_sys_id ? ['Veio de', sysid(n.origem_sys_id), true] : null
  ]);

  if (n.acao_item === 'manter') {
    return ident
      + emptySec('Nada muda neste item: ele continua o de hoje. O formulário completo está na aba Itens de catálogo.');
  }

  const u = understanding(n.script);
  return ident
    + (has(n.tema) ? note('Tema', n.tema) : '')
    + (n.status_conversa ? tbBlock('Conversa e bloqueadores', arr(n.bloqueadores_codigo).filter(b => b.origem !== 'set_padrao').length, tbConversaBlock(n)) : '')
    + (csdmServicos(n).length ? tbBlock('CSDM: Serviços e Service Offerings', csdmServicos(n).length, tbCsdmBlock(n)) : '')
    + (has(n.short_description) ? note('Resumo ao usuário', n.short_description) : '')
    + (has(n.description) ? note('Descrição', stripHtml(n.description)) : '')
    + (n._.frases.length
        ? `<div class="cond-wrap"><div class="cl">Frases de exemplo para a Virtual Agent</div>${textPills(n._.frases)}</div>`
        : '')
    + (u ? note('Script de mapeamento (record producer)', u) : '')
    + codeBox('Script de mapeamento (record producer)', srcOf(n.script))
    + tbBlock('Complexidade ' + n._.cx.level, n._.cx.score, cxSection(n))
    + tbBlock('Variáveis do formulário', n._.vars.length,
        varsBlock(n._.vars, { sets: n.catalog_variable_sets, tabela: tbVarsTable, tb: true }))
    + (n._.vsets
        ? tbBlock('Variable Sets', n._.vsets,
            vsetsList({ sys_id: id, catalog_variable_sets: n.catalog_variable_sets }, true))
        : '')
    + (n._.uip ? tbBlock('UI Policies', n._.uip, policiesList(arr(n.catalog_ui_policies), id)) : '')
    + (n._.cs  ? tbBlock('Client Scripts', n._.cs, scriptsList(arr(n.catalog_client_script), id)) : '')
    + (n._.conv.length ? tbBlock('Client scripts convertidos', n._.conv.length, tbConvTable(n._.conv)) : '')
    + (n._.rc.length || n._.fixa
        ? tbBlock('Service Offering', n._.fixa ? 1 : n._.ofertas.length, tbOfertaBlock(n, id))
        : '')
    + (n._.flows.length ? tbBlock('Flows relacionados', n._.flows.length, tbFlowsTable(n._.flows)) : '');
}

function tbCard(o) {
  const id = 'tb:' + o.sys_id;
  const open = S.open.has(id);
  const st = tbSt(o.status);
  const b = o._.base;

  const secoes = o._.novos.map((n, k) => section(id, 'nv' + k,
    n.acao_item === 'criar' ? C.uip : (n.acao_item === 'alterar' ? C.vsets : C.env),
    `${tbAc(n.acao_item).lbl.charAt(0).toUpperCase()}${tbAc(n.acao_item).lbl.slice(1)} — ${n.name || '(sem nome)'}${
      n.status_conversa ? ' · ' + tbSt(n.status_conversa).lbl : ''}${csdmServicos(n).length ? ' · ' + csdmServicos(n).length + (csdmServicos(n).length > 1 ? ' serviços' : ' serviço') : ''}`,
    n.acao_item === 'manter' ? null : n._.vars.length,
    tbNovoBody(n, id + '|nv' + k))).join('');

  const body = `<div class="card-body">
    ${tbFlowStrip(o)}
    ${o.motivo ? note('Por que', o.motivo) : ''}
    ${motivoBloco(o)}
    ${secoes}
    ${o._.naoUsadas.length
      ? section(id, 'nu', C.crit, 'Variáveis de hoje que não entram', o._.naoUsadas.length, tbNaoUsadas(o._.naoUsadas))
      : ''}
  </div>`;

  return `<article class="card tb${open ? ' open' : ''}" data-id="${esc(id)}">
    <button class="card-head" data-act="toggle-item" data-id="${esc(id)}" aria-expanded="${open}">
      <div class="ch-top">
        ${ICON.chev}
        <div class="ch-title">
          <p class="nm">${esc(o.name)}</p>
          <div class="en">${esc(st.cap)}</div>
        </div>
        <span class="stat ${st.cls}">${esc(st.lbl)}</span>
      </div>
      <div class="ch-meta">
        <span class="pill" title="Categoria de hoje">${ICON.tag}${esc(b ? (b._.cat || 'sem categoria') : '—')}</span>
        ${b && b._.vol.medido
          ? `<span class="pill" title="Chamados nos últimos 12 meses">${ICON.chart}${fmt(b._.vol.m12)} em 12 meses</span>`
          : '<span class="pill">volume não medido</span>'}
        <span class="cx-flow" title="Complexidade hoje &rarr; no TO BE, pela mesma régua">
          ${b ? cxBadge(b._.cx) : '<span class="ign">sem item de hoje</span>'}
          <span class="ar">&rarr;</span>
          ${o._.cxMix.map(x => `<span class="stat ${CX_CLASS[x.l]}" title="${x.n} item(ns) ${esc(x.l)} no TO BE">${
            x.n > 1 ? x.n + '&times; ' : ''}${esc(x.l)}</span>`).join('')}
        </span>
      </div>
      <div class="badges">
        ${badge(C.uip,   ['item no TO BE', 'itens no TO BE'], o._.n)}
        ${badge(C.vars,  ['variável própria', 'variáveis próprias'], o._.varsDepois)}
        ${badge(C.vsets, ['variable set', 'variable sets'], o._.vsetsDepois)}
        ${badge(C.crit,  ['variável descartada', 'variáveis descartadas'], o._.naoUsadas.length)}
        ${badge(C.flow,  ['flow a ajustar', 'flows a ajustar'], o._.ajustes)}
        ${o._.servicos ? badge(C.vsets, ['serviço', 'serviços'], o._.servicos)
          + badge(C.uip, ['service offering', 'service offerings'], o._.ofertasCsdm)
          + badge(C.crit, ['item em análise humana', 'itens em análise humana'], o._.derivAH) : ''}
      </div>
    </button>
    ${open ? body : ''}
  </article>`;
}

/* ---------- aba: Informações do Catálogo (o de-para) ---------- */
/* filtro e ordenação ficam aqui; quem desenha é o `render()` comum, para esta
   aba ter barra de filtros, paginação e busca iguais às outras */
function tobeFiltrar() {
  const q = S.q.trim().toLowerCase();
  const list = S.tobe.itens.filter(o => {
    if (S.tbStatus && o.status !== S.tbStatus) return false;
    if (S.tbAcao && !o._.acoes.includes(S.tbAcao)) return false;
    if (S.tbCx && !(o._.base && o._.base._.cx.level === S.tbCx)) return false;
    if (S.tbMotivo && !motivoBate(o, S.tbMotivo)) return false;
    if (q && !o._.blob.includes(q)) return false;
    return true;
  });
  const vol = o => (o._.vol && o._.vol.medido ? o._.vol.m12 : -1);
  const pt = (x, y) => x.name.localeCompare(y.name, 'pt-BR');
  return list.slice().sort({
    vol:   (x, y) => vol(y) - vol(x) || pt(x, y),
    cx:    (x, y) => (y._.base ? y._.base._.cx.score : -1) - (x._.base ? x._.base._.cx.score : -1) || pt(x, y),
    cxNew: (x, y) => y._.cxMax - x._.cxMax || pt(x, y),
    novos: (x, y) => y._.n - x._.n || pt(x, y),
    vars:  (x, y) => y._.varsDepois - x._.varsDepois || pt(x, y),
    name:  pt
  }[S.tbSort] || pt);
}

/* ---------- aba: Visão geral ---------- */
function tbTile(kind, k, lbl, val, sub, cor) {
  return `<button class="tile tb" style="--tc:${cor}" data-act="tb-${kind}" data-k="${esc(k)}"
      aria-pressed="${(kind === 'st' ? S.tbStatus : S.tbAcao) === k}" title="Ver estes itens no de-para">
    ${CARET}
    <div class="lbl"><span class="dot"></span>${esc(lbl)}</div>
    <div class="val">${fmt(val)}</div>
    <div class="sub">${esc(sub)}</div>
  </button>`;
}

/* Resumo do CSDM (arquivo gerado no modo CSDM): Serviços, Service Offerings por
   status e por tipo padrão, conversa x análise humana por item novo, e o que foi
   reapontado para a escolha do CSDM Data. */
function csdmOverview() {
  const ns = S.tobe.novos.filter(n => csdmServicos(n).length);
  if (!ns.length) return '';
  const ofs = ns.flatMap(csdmOfertas);
  const servicos = new Set(ns.flatMap(n => csdmServicos(n).map(a => a.nome)));
  const porSt = k => ofs.filter(o => o.status === k).length;
  const ah = ns.filter(n => n.status_conversa === 'analise_humana');
  const multi = ns.filter(n => csdmServicos(n).length > 1).length;
  const polOf = ns.reduce((a, n) => a + arr(n.catalog_ui_policies).filter(p => /\{oferta:|\{servico:/.test(JSON.stringify(p))).length, 0);
  const reap = ns.reduce((a, n) => a + (JSON.stringify([arr(n.catalog_client_script), arr(n.conversoes)]).split('reapontar_csdm').length - 1), 0);
  const tile = (lbl, val, sub, cor) => `<div class="tile tb" style="--tc:${cor}">
      <div class="lbl"><span class="dot"></span>${esc(lbl)}</div>
      <div class="val">${fmt(val)}</div>
      <div class="sub">${esc(sub)}</div>
    </div>`;
  const tiles = [
    tile('Serviços', servicos.size, 'distintos, pergunta "Application" do CSDM Data', 'var(--c-offer)'),
    tile('Service Offerings', ofs.length, fmt(porSt('existente')) + ' existentes · ' + fmt(porSt('a_vincular')) + ' a vincular · ' + fmt(porSt('a_criar')) + ' a criar', 'var(--c-offer)'),
    tile('Itens com vários serviços', multi, 'de ' + fmt(ns.length) + ': mesmo formulário para mais de um serviço', 'var(--c-tobe)'),
    tile('Itens para a conversa', ns.length - ah.length, 'itens novos conversacionais', 'var(--good)'),
    tile('Itens em análise humana', ah.length, 'bloqueador que não se resolve no item', 'var(--critical)'),
    tile('Lógica reapontada ao CSDM', polOf + reap, fmt(polOf) + ' policies pela oferta/serviço · ' + fmt(reap) + ' scripts a reapontar', 'var(--c-tobe)')
  ].join('');

  const porTipo = new Map();
  ofs.forEach(o => { const k = o.tipo_padrao || 'Específica do serviço'; if (!porTipo.has(k)) porTipo.set(k, []); porTipo.get(k).push(o); });
  const chartTipo = barChart('Service Offerings por tipo padrão',
    'Ofertas genéricas viram "<Serviço> - <Tipo>"; as específicas ficam com o nome próprio. Clique para ver.',
    [...porTipo].map(([label, l]) => ({ label, value: l.length, items: l, unit: 'ofertas' })), 10,
    l => textPills(l.map(o => o.nome)));

  const porBlq = new Map();
  ns.forEach(n => arr(n.bloqueadores_codigo).filter(b => b.origem !== 'set_padrao').forEach(b => {
    const k = BLQ_LBL[b.code] || b.code; if (!porBlq.has(k)) porBlq.set(k, new Set()); porBlq.get(k).add(n);
  }));
  const chartBlq = porBlq.size ? barChart('Bloqueadores calculados por tipo',
    'Itens novos com cada bloqueador próprio (o do set padrão é comum a todos e não entra). Nem todo bloqueador manda para análise humana: muitos são resolvidos com ajuste.',
    [...porBlq].map(([label, set]) => ({ label, value: set.size, items: [...set], unit: 'itens' })), 8,
    l => textPills(l.map(n => n.name))) : '';

  const linhasAh = ah.map(n => `<tr>
      <td>${esc(n._.origem.name)}</td><td><b>${esc(n.name)}</b></td>
      <td class="mono">${esc(critTxt(n.criterio))}</td>
      <td>${esc(n.motivo_derivado || '')}</td></tr>`).join('');
  const tabAh = ah.length ? `<div class="tbl-scroll" style="margin-top:14px"><table class="tbl">
      <thead><tr><th>Item de hoje</th><th>Item novo em análise humana</th><th>Critério</th><th>Por quê</th></tr></thead>
      <tbody>${linhasAh}</tbody></table></div>` : '';

  return `<div class="ov-sub">CSDM: Serviços e Service Offerings</div>
    <div class="tiles">${tiles}</div>
    <div style="margin-top:14px">${chartTipo}</div>
    ${chartBlq ? '<div style="margin-top:14px">' + chartBlq + '</div>' : ''}
    ${tabAh}`;
}

function tobeOvPage() {
  const T = S.tobe.T, M = S.tobe.meta;

  /* Modo CSDM: o status do item de hoje (conversacional/dividido/análise humana) diz só COMO ele foi desmembrado.
     Se vira conversa é decidido em cada item novo (status_conversa). Contar "conversacional" pelo status do item
     de hoje deixa de fora os divididos que viram conversa e inclui os de item único que ficaram em análise humana. */
  const modoCsdm = M.modo === 'csdm' || S.tobe.novos.some(n => n.status_conversa);
  const capCsdm = { conversacional: 'não precisou dividir: vira um item novo', dividido: 'virou mais de um item novo', analise_humana: 'o item inteiro fica para decisão' };
  let convTiles = '';
  if (modoCsdm) {
    const porOrig = new Map();
    S.tobe.novos.forEach(n => { const k = n.origem_sys_id || (n._.origem && n._.origem.sys_id); if (!porOrig.has(k)) porOrig.set(k, []); porOrig.get(k).push(n); });
    const g = { todos: 0, parte: 0, nenhum: 0 };
    S.tobe.itens.forEach(o => {
      const ns = porOrig.get(o.sys_id) || [];
      const c = ns.filter(n => n.status_conversa === 'conversacional').length;
      g[ns.length && c === ns.length ? 'todos' : c ? 'parte' : 'nenhum']++;
    });
    const nc = S.tobe.novos.filter(n => n.status_conversa === 'conversacional').length;
    const nt = S.tobe.novos.length;
    const t = (lbl, val, sub, cor) => `<div class="tile tb" style="--tc:${cor}">
      <div class="lbl"><span class="dot"></span>${esc(lbl)}</div><div class="val">${fmt(val)}</div><div class="sub">${esc(sub)}</div></div>`;
    convTiles = [
      t('Itens de hoje 100% em conversa', g.todos, 'todos os itens novos que saem dele são conversacionais', 'var(--good)'),
      t('Itens de hoje em conversa em parte', g.parte, 'parte dos itens novos vai para análise humana', 'var(--warning)'),
      t('Itens de hoje sem conversa', g.nenhum, 'nenhum item novo conversacional', 'var(--critical)'),
      t('Itens novos conversacionais', nc, 'de ' + fmt(nt) + ' itens novos (' + (nt ? Math.round(nc / nt * 100) : 0) + '%); ' + fmt(nt - nc) + ' em análise humana', 'var(--good)')
    ].join('');
  }
  const stTiles = ['conversacional', 'dividido', 'analise_humana'].map(k =>
    tbTile('st', k, modoCsdm && k === 'conversacional' ? 'Item único' : tbSt(k).lbl, T.st[k] || 0, modoCsdm ? capCsdm[k] : tbSt(k).cap,
      k === 'conversacional' ? 'var(--good)' : (k === 'dividido' ? 'var(--warning)' : 'var(--critical)'))).join('');

  const acTiles = ['alterar', 'criar', 'manter'].map(k =>
    tbTile('ac', k, { alterar: 'Alterar o item de hoje', criar: 'Criar item novo', manter: 'Manter como está' }[k],
      T.ac[k] || 0,
      { alterar: 'mesmo sys_id, formulário refeito', criar: 'nasce do desmembramento', manter: 'nenhuma mudança' }[k],
      'var(--c-tobe)')).join('');

  const trabalho = [
    { lbl: 'Variáveis a montar', val: T.vars, sub: fmt(T.varsNovas) + ' criadas do zero, nos ' + fmt(T.mudam) + ' itens que mudam' },
    { lbl: 'Variable Sets reusados', val: T.vsets, sub: 'trazem mais ' + fmt(T.vsVars) + ' perguntas' },
    { lbl: 'Rótulos conversacionais', val: T.comLabel, sub: 'de ' + fmt(T.vars) + ' variáveis próprias' },
    { lbl: 'Variáveis descartadas', val: T.descartadas, sub: 'saem do formulário de hoje' },
    { lbl: 'Flows a revisar', val: T.ajustes, sub: 'itens com flow/workflow ligado ao item de hoje: conferir se lê variáveis que mudaram' }
  ].map(t => `<div class="tile tb" style="--tc:var(--c-tobe)">
      <div class="lbl"><span class="dot"></span>${esc(t.lbl)}</div>
      <div class="val">${fmt(t.val)}</div>
      <div class="sub">${esc(t.sub)}</div>
    </div>`).join('');

  const porTabela = new Map();
  S.tobe.novos.forEach(n => {
    const k = n.table_name || '(sem tabela)';
    if (!porTabela.has(k)) porTabela.set(k, []);
    porTabela.get(k).push(n);
  });
  const chartTab = barChart('Itens do TO BE por tabela de destino',
    'Para onde os ' + fmt(T.novos) + ' itens novos gravam. Clique numa barra para ver quais são.',
    [...porTabela].map(([label, ns]) => ({ label, value: ns.length, items: ns, unit: 'itens' })), 8,
    ns => textPills(ns.map(n => n.name)));

  /* Service Offering no TO BE. A pergunta aqui é diferente da do mapeamento:
     lá se quer saber o que a lista oferece, aqui se quer saber se a lista ainda
     existe — item com oferta cravada não pergunta mais nada ao usuário. */
  const ofertas = T.ofertas ? [
    { lbl: 'Ofertas cobertas', val: T.ofertas,
      sub: T.ofertasAsIs
        ? 'de ' + fmt(T.ofertasAsIs) + ' no mapeamento · ' + fmt(T.ofertasFora) + ' ficam de fora'
        : 'o mapeamento carregado não traz ofertas' },
    { lbl: 'Itens com oferta cravada', val: T.comFixa,
      sub: 'de ' + fmt(T.mudam) + ' itens que mudam — o item passa a ser a oferta' },
    { lbl: 'Perguntas de oferta eliminadas', val: T.perguntasFora,
      sub: 'a variável que escolhia a oferta sai do formulário' },
    { lbl: 'Ainda escolhem na lista', val: T.comLista,
      sub: 'item novo com mais de uma oferta para o usuário decidir' },
    { lbl: 'Ofertas não operacionais', val: T.ofertasNaoOp,
      sub: 'entre as cobertas, seguem fora de operação' }
  ].map(t => `<div class="tile tb" style="--tc:var(--c-offer)">
      <div class="lbl"><span class="dot"></span>${esc(t.lbl)}</div>
      <div class="val">${fmt(t.val)}</div>
      <div class="sub">${esc(t.sub)}</div>
    </div>`).join('') : '';

  /* por grupo de suporte: é o que diz quem vai atender o catálogo novo */
  const porGrupo = new Map();
  S.tobe.novos.filter(n => n.acao_item !== 'manter').forEach(n => (n._.fixa ? [n._.fixa] : n._.ofertas)
    .forEach(o => {
      const k = o._.grupo || '(sem grupo)';
      if (!porGrupo.has(k)) porGrupo.set(k, []);
      porGrupo.get(k).push(n);
    }));
  const chartGrupo = porGrupo.size
    ? barChart('Itens do TO BE por grupo de suporte da oferta',
        'Quem atende o que o catálogo novo gera. Clique numa barra para ver os itens.',
        [...porGrupo].map(([label, ns]) => ({ label, value: ns.length, items: ns, unit: 'itens' })), 8,
        ns => textPills([...new Set(ns.map(n => n.name))]))
    : '';

  const porCat = new Map();
  S.tobe.itens.filter(o => o._.base).forEach(o => {
    const k = o._.base._.cat || '(sem categoria)';
    if (!porCat.has(k)) porCat.set(k, []);
    porCat.get(k).push(o._.base);
  });
  const chartCat = barChart('Itens do lote por categoria de hoje',
    'De onde saíram os ' + fmt(T.orig) + ' itens mapeados. Clique numa barra para ver quais são.',
    [...porCat].map(([label, items]) => ({ label, value: items.length, items, unit: 'itens' })), 8);

  const pend = T.pendentes.length ? `
    <div class="ov-sub">Ficaram de fora deste arquivo</div>
    <div class="tb-pend">${T.pendentes.map(p => `<div class="tb-pend-row">
      <span class="nm">${esc(p.name || '—')}</span>
      <span class="m">lote ${esc(p.lote || '—')} &middot; ${esc(p.motivo || '')}</span>
    </div>`).join('')}</div>` : '';

  return `<div class="page">
    <div class="ov-head"><h2>Visão geral do TO BE</h2></div>
    <div class="ov-grid">
      <div class="hero tb">
        <div class="lbl">Itens mapeados neste arquivo</div>
        <div class="val">${fmt(T.orig)} <span class="to">&rarr; ${fmt(T.novos)}</span></div>
        <div class="meta">
          ${T.volMedido
            ? `<b>${fmt(T.loteM12)}</b> chamados em 12 meses, <b>${T.volPct}%</b> da base<br>
               <b>${fmt(T.noTop20)}</b> dos 20 itens de maior volume estão aqui<br>`
            : '<span class="ign">o arquivo do mapeamento carregado não traz volume</span><br>'}
          <b>${fmt(T.cxAlta)}</b> deles são de complexidade Alta hoje
          ${T.semBase ? `<br><span class="ign">${fmt(T.semBase)} sem correspondência no AS IS carregado</span>` : ''}
        </div>
      </div>
      ${chartTab}
    </div>

    ${convTiles ? `<div class="ov-sub">Conversa depois do CSDM (decidido em cada item novo)</div>
    <div class="tiles">${convTiles}</div>` : ''}
    <div class="ov-sub">${convTiles ? 'Como cada item mapeado foi desmembrado' : 'O que aconteceu com cada item mapeado'}</div>
    <div class="tiles">${stTiles}</div>

    <div class="ov-sub">O que acontece com o registro no ServiceNow</div>
    <div class="tiles">${acTiles}</div>

    <div class="ov-sub">Tamanho do trabalho</div>
    <div class="tiles">${trabalho}</div>

    ${ofertas ? '<div class="ov-sub">Service Offering — o que o item passa a atender</div>'
      + '<div class="tiles">' + ofertas + '</div>' : ''}

    ${csdmOverview()}

    ${motivoOverview()}

    ${chartGrupo ? '<div style="margin-top:14px">' + chartGrupo + '</div>' : ''}
    <div style="margin-top:14px">${chartCat}</div>
    ${pend}
    ${M.descricao ? `<p class="tb-src">${esc(M.descricao)}${M.gerado_em ? ' &middot; gerado em ' + esc(quando(M.gerado_em)) : ''}</p>` : ''}
  </div>`;
}

/* ---------- escolha do arquivo do TO BE ---------- */
/* a lista da pasta é assíncrona e o render é síncrono: busca uma vez, guarda
   em S.tbLib e redesenha quando chegar. 'lendo' impede pedir de novo. */
function tobePickPage() {
  if (S.tbLib === undefined) {
    S.tbLib = 'lendo';
    libList('tobe').then(f => {
      S.tbLib = f;
      if (S.view === 'tobeOv' || S.view === 'tobeCat') render();
    });
  }

  let lista;
  if (S.tbLib === 'lendo') lista = '<div class="lib-off">procurando arquivos…</div>';
  else if (S.tbLib === null) lista = `<div class="lib-off">
      <b>A lista da pasta não está disponível assim.</b>
      Para escolher entre os arquivos de <code>file-to-be/</code>, sirva a pasta com
      <code>node server.js</code>. O botão abaixo funciona de qualquer forma.</div>`;
  else if (!S.tbLib.length) lista = `<div class="lib-off">A pasta <code>file-to-be/</code> está vazia.
      Importe o arquivo abaixo — ele fica guardado lá para as próximas vezes.</div>`;
  else lista = `<div class="lib-head">${fmt(S.tbLib.length)} arquivo(s) em <code>file-to-be/</code> &middot; mais recente primeiro</div>
    <div class="lib">${S.tbLib.map(f => `
      <button class="lib-row" data-act="tb-open" data-k="${esc(f.name)}" title="Abrir ${esc(f.name)}">
        <span class="nm">${esc(f.name)}</span>
        <span class="mt">${esc(quando(f.mtime))}</span>
        <span class="sz">${esc(tam(f.size))}</span>
      </button>`).join('')}</div>`;

  return `<div class="page">
    <div class="page-head">
      <h2>TO BE</h2>
      <p>Esta seção lê um segundo arquivo: o que cada item mapeado vira.
         Ele fica em <code>file-to-be/</code>, separado do arquivo do mapeamento.</p>
    </div>
    <div class="tb-pick">
      ${lista}
      <div class="drop tb-drop">
        <button class="btn primary" data-act="tb-import">Importar o JSON do TO BE</button>
        <div class="hint">o AS IS carregado é <b>${esc(S.srcName)}</b> — o de-para se apoia nele</div>
      </div>
    </div>
  </div>`;
}

/* Qual arquivo está aberto e o botão de trocar. Vive só na visão geral: no
   de-para ela ficava espremida entre a barra de filtros grudada no topo e o
   primeiro card, e repetir a mesma informação em duas abas vizinhas não paga o
   espaço que custa. */
function tbBar() {
  return `<div class="tb-bar">
    <span class="l">TO BE</span>
    <code>${esc(S.tobe.srcName)}</code>
    <span class="m">${itens(S.tobe.T.orig)} mapeado${S.tobe.T.orig === 1 ? '' : 's'} &rarr; ${fmt(S.tobe.T.novos)} no TO BE &middot;
      sobre <b>${esc(S.srcName)}</b></span>
    <button class="btn sm" data-act="tb-create"
      title="Gerar o catálogo novo em file-to-create/, sem id próprio e com os ids citados trocados por {nome}">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/></svg>
      Gerar arquivo para criar
    </button>
    <button class="btn sm" data-act="tb-xlsx"
      title="Baixar a planilha do comparativo: qual item e qual service offering era, e no que virou">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
      Exportar comparativo (.xlsx)
    </button>
    <button class="btn sm" data-act="tb-clear">Trocar arquivo</button>
  </div>`;
}

/* a visão geral é página inteira, com a barra do arquivo no topo; o de-para
   entra na lista comum, com filtro, paginação e "expandir tudo" como qualquer
   outra aba — e por isso não passa por aqui */
function tobePage() {
  if (!S.tobe) return tobePickPage();
  return tbBar() + tobeOvPage();
}

/* =========================================================
   ARQUIVO PARA CRIAR

   O TO BE descreve o que fazer com cada item de hoje. Este arquivo é outra
   coisa: o catálogo novo já separado para ser criado, no mesmo formato de
   entrada que o mapeamento usa.

   Duas regras o definem:

   · **Fica de fora o que está em análise humana.** Quem vai para revisão ainda
     não é item. No arquivo do Natura os 74 itens em `analise_humana` são
     exatamente os 74 `novos_itens` com `acao_item: "manter"` — a segunda guarda
     existe mesmo assim, porque copiar um "manter" criaria um duplicado do item
     que já está no ar.

   · **O que vai ser criado não carrega id de ninguém.** O registro ainda não
     existe, então o próprio `sys_id` sai em branco — do item, das variáveis, das
     UI policies e suas ações, dos client scripts, dos links de variable set.
     Mas o item **lembra do que apontava**: onde havia o id de *outra* coisa que
     também vai ser recriada (uma variável numa condição, o item num gatilho),
     o id é trocado pelo nome entre chaves — `IO:{v_tipo}=1`, `item={Nome do item}`.
     Quem for criar resolve o nome para o id novo. Nas referências
     `{_display_value, __text}` some só o `__text`; o nome continua.

   · **O que já existe fica como está.** As service offerings — o bloco
     `reference_choices`, `oferta_fixa`, o SLA e o grupo de atribuição — são as
     mesmas, não são recriadas, e por isso mantêm cada `sys_id`. O mesmo vale
     para os flows de `flows_relacionados`: o registro existe, e ele é copiado sem
     mexer em nada — nem no sys_id, nem no gatilho.
     Um id que o mapeamento não reconhece como coisa a recriar (grupo, usuário,
     tabela, oferta citada numa condição) também fica: trocá-lo por nome seria
     inventar.

   · **O `origem_sys_id` é sempre o id de verdade.** É a única ponte do item novo
     para o de hoje, então não é limpo nem trocado por nome: no item vem o sys_id
     do item de origem (forçado pelo item do TO BE que o originou) e, em cada
     variável, o da variável de hoje.

   O que acima é "já existe" tem uma chave cada, escolhida no modal do botão —
   todas ligadas por padrão, e o modal volta a ligá-las toda vez que abre:

   · **Manter Variable Set.** Ligado, o variable set é tratado como existente: o
     bloco `variable_sets` sai intacto, o link do item aponta para o sys_id do set
     (o do próprio link, que é registro novo, segue em branco) e o id do set ou de
     uma variável dele, citado numa condição ou numa ação, fica como id.
     Desligado, é limpo como o resto.
   · **Manter Service Offerings.** Desligado, a oferta é limpa como o resto: sai o
     sys_id e o __text de cada referência dentro do bloco, e o id dela numa
     condição vira {nome}.
   · **Manter Catalog Available For** / **Manter Catalog Not Available For.**
     Ligado, a lista (`catalog_available_for` / `catalog_not_available_for`) sai
     como veio, com todas as referências. Desligado, sai limpa: sem sys_id e sem
     o __text das referências (user criteria, item), com o _display_value.
   ========================================================= */

/* um id solto no meio do texto. Sem trava depois dele: a condição codificada gruda o
   operador no id (`IO:<id>ANYTHING`, `<id>CHANGES`) e A, C, E são hex. */
const HEX_SOLTO = /(?<![0-9a-f])[0-9a-f]{32}/gi;
const TEM_HEX = /(?<![0-9a-f])[0-9a-f]{32}/i;

/* id -> rótulo, de tudo no mapeamento que o catálogo novo vai recriar: itens,
   variáveis, variable sets e as variáveis deles, UI policies, client scripts,
   flows. O bloco `reference_choices` fica de fora de propósito: as service
   offerings não são recriadas, então o id delas nunca vira nome — a menos que
   a chave Manter Service Offerings esteja desligada, e então entram aqui.
   Com Manter Variable Set ligado, os sets e as variáveis deles ficam de fora. */
function nomesDoMapeamento(op) {
  const m = new Map();
  const visita = v => {
    if (Array.isArray(v)) { v.forEach(visita); return; }
    if (!v || typeof v !== 'object') return;
    const id = String(v.sys_id || '').toLowerCase();
    const rotulo = v.internal_name || v.name || v.short_description;
    if (HEX32.test(id) && typeof rotulo === 'string' && rotulo.trim() && !m.has(id)) m.set(id, rotulo.trim());
    Object.keys(v).forEach(k => { if (k !== '_' && k !== 'reference_choices' && k !== 'volume') visita(v[k]); });
  };
  visita(S.items);
  if (!op.manterVset) visita(S.vsets);
  if (!op.manterOfertas) S.offers.forEach(o => {
    const id = String(o.sys_id || '').toLowerCase();
    if (!o._.semId && HEX32.test(id) && has(o.name) && !m.has(id)) m.set(id, String(o.name).trim());
  });
  return m;
}

/* o que a chave Manter Variable Set deixa como está: o id de cada set e de cada
   variável dele */
function idsDosSets() {
  const s = new Set();
  S.vsets.forEach(vs => {
    s.add(String(vs.sys_id || '').toLowerCase());
    arr(vs.vs_variables).forEach(v => s.add(String(v.sys_id || '').toLowerCase()));
  });
  s.delete('');
  return s;
}

/* troca, no texto, cada id que `nome` conhece por `{rótulo}`; os outros ficam */
const trocaIds = (s, nome) => String(s).replace(HEX_SOLTO, h => {
  const r = nome(h.toLowerCase());
  return r ? '{' + r + '}' : h;
});

/* Um campo que guarda só o ponteiro para outra coisa: `catalog_variable` ("IO:<id>"),
   `cat_variable`. Vira `IO:{nome}` / `{nome}`. Sem nome para o id,
   a ação de UI policy ainda tem o da variável ao lado (`variable`); sem isso, vazio. */
function ligacao(val, dono, nome, fica) {
  if (typeof val !== 'string' || !val) return '';
  const r = trocaIds(val, nome);
  if (!TEM_HEX.test(r)) return r;
  if (fica && !(r.match(HEX_SOLTO) || []).some(h => !fica(h.toLowerCase()))) return r;
  if (dono && typeof dono.variable === 'string' && dono.variable)
    return val.replace(HEX_SOLTO, () => '{' + dono.variable + '}');
  const sobra = r.replace(HEX_SOLTO, '');
  return /^(IO:)?$/.test(sobra) ? '' : sobra;
}

/* Copia o bloco `reference_choices` sem mexer nas ofertas — nem no sys_id delas,
   nem nos ids que elas guardam —, e trata só o que é do formulário novo: a
   variável que apresenta a lista (o id dela vira nome), o set dela (some o
   __text) e o qualifier, que é uma condição. */
function ofertasDoItem(rc, ctx) {
  /* ofertas mantidas: copia como veio; desligada a chave, limpa como o resto */
  const copia = x => ctx.manterOfertas ? comIds(x) : semIds(x, ctx);
  return arr(rc).map(b => {
    const c = copia(b);
    if (Array.isArray(b.variables)) c.variables = b.variables.map(x => Object.assign(copia(x), {
      sys_id: ligacao(x.sys_id, x, ctx.nome, ctx.fica),
      variable_set: isRef(x.variable_set)
        ? { _display_value: x.variable_set._display_value || '', __text: ctx.manterVset ? x.variable_set.__text || '' : '' }
        : x.variable_set,
      reference_qual: typeof x.reference_qual === 'string' ? trocaIds(x.reference_qual, ctx.nome) : x.reference_qual
    }));
    return c;
  });
}

/* Como semIds, mas preservando os identificadores. Serve ao bloco das ofertas,
   onde todo id aponta para um registro que **já existe**. */
function comIds(v) {
  if (Array.isArray(v)) return v.map(comIds);
  if (!v || typeof v !== 'object') return v;
  const out = {};
  Object.keys(v).forEach(k => { if (k !== '_') out[k] = comIds(v[k]); });
  return out;
}

/* ctx = { nome, fica, manterVset, manterOfertas, manterDisponivel,
   manterNaoDisponivel }: `nome` resolve para o nome que a coisa terá no catálogo
   novo; `fica` diz se um id é de coisa mantida (set e variável de set, com Manter
   Variable Set) e portanto não vira nome. */
function semIds(v, ctx) {
  if (Array.isArray(v)) return v.map(x => semIds(x, ctx));
  if (typeof v === 'string') return trocaIds(v, ctx.nome);
  if (!v || typeof v !== 'object') return v;
  if (isRef(v)) return { _display_value: v._display_value || '', __text: '' };

  const out = {};
  Object.keys(v).forEach(k => {
    const x = v[k];
    if (k === '_') return;                       // cache da tela, não é dado do arquivo
    if (k === 'reference_choices') { out[k] = ofertasDoItem(x, ctx); return; }
    /* o flow já existe e não é mexido: sys_id e gatilho seguem como vieram */
    if (k === 'flows_relacionados') { out[k] = comIds(x); return; }
    if (k === 'oferta_fixa' && ctx.manterOfertas) { out[k] = comIds(x); return; }
    if (k === 'sys_id') { out[k] = ''; return; }
    if (k === 'origem_sys_id') { out[k] = x; return; }
    if (k === 'catalog_available_for' && ctx.manterDisponivel) { out[k] = comIds(x); return; }
    if (k === 'catalog_not_available_for' && ctx.manterNaoDisponivel) { out[k] = comIds(x); return; }
    if (k === 'catalog_variable' || k === 'cat_variable') { out[k] = ligacao(x, v, ctx.nome, ctx.fica); return; }
    if (k === 'variavel_oferta' && x && typeof x === 'object')
      { out[k] = Object.assign(semIds(x, ctx), { sys_id: ligacao(x.sys_id, x, ctx.nome, ctx.fica) }); return; }
    out[k] = semIds(x, ctx);
  });
  return out;
}

/* As chaves do modal; todas ligadas por padrão. */
const CRIAR_PADRAO = { manterVset: true, manterOfertas: true, manterDisponivel: true, manterNaoDisponivel: true };

function paraCriar(op) {
  op = Object.assign({}, CRIAR_PADRAO, op);
  const T = S.tobe;
  const itens = [], fora = [];
  const entra = o => o.status !== 'analise_humana';
  const vira = n => n.acao_item !== 'manter';

  /* O link para o variable set só é resolvível **enquanto o sys_id existe**, e
     ele está prestes a ir a zero. Então resolvemos aqui e deixamos no lugar o
     título do set que existe de verdade no mapeamento: o TO BE costuma propor
     outro nome ("Informações pessoais" para o que está lá como "My personal
     information"), e quem for criar o item precisa achar o set, não a proposta.
     O nome proposto continua no arquivo do TO BE. */
  const porTitulo = new Map(S.vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const resolve = l => S.vsetById.get(rid(l.variable_set))
    || porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase())
    || null;
  const sets = new Map();
  const velho = (g => id => g.get(id) || '')(nomesDoMapeamento(op));
  const setIds = op.manterVset ? idsDosSets() : new Set();
  const fica = id => setIds.has(id);
  const chaves = { fica, manterVset: op.manterVset, manterOfertas: op.manterOfertas,
    manterDisponivel: op.manterDisponivel, manterNaoDisponivel: op.manterNaoDisponivel };

  T.itens.forEach(o => {
    if (!entra(o)) {
      fora.push({ name: o.name, status: o.status, motivo: o.motivo || 'em análise humana' });
      return;
    }
    arr(o.novos_itens).forEach(n => {
      if (!vira(n)) {
        fora.push({ name: n.name, status: o.status, motivo: 'acao_item "manter" — o item de hoje segue como está' });
        return;
      }
      /* o `origem_sys_id` do item é o sys_id do item de origem, sempre — o do
         TO BE que o originou, e não o que o arquivo trouxer. O nome fica ao lado. */
      /* quem o item novo é, para o que ele cita: o item de origem passa a ser
         ele mesmo, e as variáveis dele, as de hoje com o nome de agora */
      const local = new Map();
      if (has(o.sys_id)) local.set(String(o.sys_id).toLowerCase(), n.name || o.name);
      arr(n.catalog_variables).forEach(v => [v.sys_id, v.origem_sys_id].forEach(id => {
        if (has(id) && v.name) local.set(String(id).toLowerCase(), v.name);
      }));
      const ctx = Object.assign({ nome: id => local.get(id) || velho(id) }, chaves);

      const limpo = semIds(Object.assign({}, n, { origem_name: o.name },
        has(o.sys_id) ? { origem_sys_id: o.sys_id } : {}), ctx);

      /* O que a oferta cravada determina — quem atende e em que prazo — sobe
         para o topo do item. Está dentro de `reference_choices`, mas quem vai
         criar o registro não deveria ter de cavar o bloco para achar. Os ids
         ficam pela mesma razão do bloco: apontam para registros que já existem. */
      const fx = n._.fixa;
      if (fx) {
        const id = x => op.manterOfertas ? x : '';
        limpo.service_offering = { _display_value: fx.name || '', __text: id(fx.sys_id || '') };
        limpo.sla = isRef(fx.sla)
          ? { _display_value: disp(fx.sla), __text: id(rid(fx.sla)) } : '';
        limpo.support_group = isRef(fx.support_group)
          ? { _display_value: disp(fx.support_group), __text: id(rid(fx.support_group)) } : '';
      }

      /* semIds preserva a ordem dos arrays, então o k-ésimo link limpo é o
         k-ésimo link original — é por aí que o set resolvido volta */
      const orig = arr(n.catalog_variable_sets);
      arr(limpo.catalog_variable_sets).forEach((l, k) => {
        const vs = resolve(orig[k] || {});
        if (!vs) {
          if (op.manterVset && isRef(orig[k] && orig[k].variable_set)) l.variable_set = comIds(orig[k].variable_set);
          return;
        }
        if (isRef(l.variable_set)) {
          l.variable_set._display_value = vs.title || vs.internal_name;
          if (op.manterVset) l.variable_set.__text = vs.sys_id;
        }
        if (!sets.has(vs.sys_id)) sets.set(vs.sys_id, vs);
      });

      itens.push(limpo);
    });
  });

  return {
    metadata: {
      gerado_em: new Date().toISOString(),
      gerado_por: 'Catalog Mapping',
      fonte_to_be: T.srcName,
      fonte_mapeamento: S.srcName,
      descricao: 'Catálogo novo separado para criação, no formato de entrada do mapeamento. '
        + 'O que vai ser criado não leva id de ninguém; os flows, que já existem, levam'
        + (op.manterOfertas ? ', e as service offerings também' : '')
        + (op.manterVset ? ', e os variable sets também' : '')
        + (op.manterDisponivel ? ', e o catalog_available_for também' : '')
        + (op.manterNaoDisponivel ? ', e o catalog_not_available_for também' : '') + '.',
      opcoes: {
        manter_variable_set: op.manterVset, manter_service_offerings: op.manterOfertas,
        manter_catalog_available_for: op.manterDisponivel,
        manter_catalog_not_available_for: op.manterNaoDisponivel
      },
      regras: [
        'Fora os itens em analise_humana — vão para revisão antes de virar item.',
        'Fora os novos_itens com acao_item "manter" — o item de hoje segue como está.',
        'O sys_id do item, das variáveis, das UI policies e suas ações, dos client scripts e dos '
          + 'links de variable set sai em branco, e o __text das referências também; o _display_value fica.',
        'Onde havia o id de outra coisa que também vai ser recriada — numa condição, num gatilho, '
          + 'em catalog_variable, cat_variable —, o id é trocado pelo nome entre '
          + 'chaves: IO:{nome_da_variavel}, item={Nome do item}. Quem cria resolve o nome para o id novo.',
        'O nome do variable set em cada link é o do set que existe no mapeamento, '
          + 'não o nome proposto pelo TO BE — é por ele que o set é achado.',
        'A troca vale para catalog_conditions, catalog_conditions_label, reference_qual, '
          + 'pendencia_humana, conversoes e qualquer texto que cite o id.',
        'origem_sys_id vem sempre com o sys_id de verdade: no item, o do item de origem; em cada '
          + 'variável, o da variável de hoje. Nunca é limpo nem trocado por nome.',
        'Id que o mapeamento não reconhece como coisa a recriar (service offering, grupo, usuário, '
          + 'tabela) fica como está dentro das condições.',
        op.manterOfertas
          ? 'Manter Service Offerings LIGADO: o bloco reference_choices — ofertas, SLA, grupos — e oferta_fixa '
            + 'não são recriados e mantêm todo sys_id. Dentro do bloco só a lista de variáveis que apresentam '
            + 'a oferta é do formulário novo: o sys_id dela vira {nome} e o __text do variable set sai.'
          : 'Manter Service Offerings DESLIGADO: o bloco reference_choices, oferta_fixa e o service_offering, '
            + 'sla e support_group do topo são limpos como o resto — sai o sys_id e o __text das referências, '
            + 'e o id da oferta citado numa condição vira {nome da oferta}.',
        ...[['catalog_available_for', 'Manter Catalog Available For', op.manterDisponivel],
            ['catalog_not_available_for', 'Manter Catalog Not Available For', op.manterNaoDisponivel]]
          .map(([k, nome, on]) => on
            ? nome + ' LIGADO: ' + k + ' sai como veio, com todo sys_id e todas as referências.'
            : nome + ' DESLIGADO: ' + k + ' sai limpo — sem sys_id e sem o __text das referências.'),
        op.manterVset
          ? 'Manter Variable Set LIGADO: o bloco variable_sets sai intacto, com todo sys_id; o link do item '
            + 'aponta para o sys_id do set (o sys_id do próprio link segue em branco) e o id do set ou de uma '
            + 'variável dele, citado numa condição ou numa ação, fica como id em vez de virar {nome}.'
          : 'Manter Variable Set DESLIGADO: os variable sets, as variáveis deles e as referências a eles '
            + 'são limpos como o resto.',
        'Os flows de flows_relacionados já existem e são copiados sem alteração: sys_id e trigger_condition ficam como vieram.',
        'A configuração do formulário vai como veio, sem alteração: o order de cada variável, os tipos '
          + 'que dão forma (Início do Contêiner 19, Divisão 24, Final 20, Pausa 12), o layout de contêineres '
          + 'e de variable sets (normal, 2across, 2down) e o layout e a ordem de cada link de variable set.',
        'service_offering, sla e support_group no topo do item são derivados de oferta_fixa, '
          + 'para não ser preciso cavar o bloco reference_choices.'
      ],
      totais: {
        itens: itens.length,
        itens_mapeados: T.itens.length,
        ignorados: fora.length,
        variable_sets: sets.size
      },
      ignorados: fora
    },
    itens,
    variable_sets: [...sets.values()].map(vs =>
      op.manterVset ? comIds(vs) : semIds(vs, Object.assign({ nome: velho }, chaves))),
    user_criteria: [],
    notifications: [], slas: [], reports: [], portals: [],
    related_scope: {}
  };
}

let gerando = false;
async function gerarParaCriar(op) {
  if (!S.tobe || gerando) return;
  gerando = true;
  toast('Montando o arquivo…');
  try {
    const obj = paraCriar(op);
    const text = JSON.stringify(obj, null, 2);
    const base = S.tobe.srcName.replace(/\.json$/i, '').replace(/[^\w.\- ]+/g, '-');
    const nome = 'criar-' + base + '-' + new Date().toISOString().slice(0, 10) + '.json';
    const quanto = fmt(obj.itens.length) + ' itens';

    /* com servidor o arquivo vai para a pasta; sem servidor, cai para o
       download — a mesma regra do resto da tela, ninguém fica sem */
    if (SERVIDO) {
      const r = await fetch(BUCKET.create.api + '/' + encodeURIComponent(nome), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: text
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { toast(quanto + ' em ' + BUCKET.create.label + j.name); return; }
      toast('Não gravei na pasta: ' + (j.error || 'erro') + ' — vou baixar.');
    }
    baixar(nome, new Blob([text], { type: 'application/json' }));
    toast(quanto + ' — baixado como ' + nome);
  } catch (e) {
    toast('Não consegui gerar: ' + e.message);
  } finally {
    gerando = false;
  }
}

/* =========================================================
   TO CREATE

   A mesma planilha da visão geral, mas lendo o catálogo a criar em vez do
   mapeamento. O arquivo não existe em disco aqui: é o mesmo objeto que o botão
   "Gerar arquivo para criar" grava, montado uma vez e guardado no TO BE
   carregado — trocar o arquivo do TO BE joga fora o cache junto.
   ========================================================= */
function toCreate() {
  if (!S.tobe) return null;
  if (!S.tobe.criar) S.tobe.criar = paraCriar();
  return S.tobe.criar;
}

/* Os itens que ficaram de fora. É a aba que alguém precisa ler antes de rodar
   a criação: são os que seguem para revisão, com o motivo que o TO BE deu e o
   tamanho que eles têm hoje. */
function abaAnaliseHumana() {
  const rows = S.tobe.itens.filter(o => o.status === 'analise_humana').map(o => {
    const b = o._.base;
    return [
      o.name || '', o.sys_id || '', o.motivo || '',
      o._.cls ? motivoLbl(o._.cls.principal) : '',
      o._.cls ? arr(o._.cls.motivos).map(motivoLbl).join('; ') : '',
      o._.cls && o._.cls.componentes ? arr(o._.cls.componentes.mrvs).join('; ') : '',
      o._.cls && o._.cls.componentes ? arr(o._.cls.componentes.custom).map(c => `${c.name} (${c.forma}, ${c.origem})`).join('; ') : '',
      o._.cls && o._.cls.componentes ? o._.cls.componentes.sem_va : '',
      o._.cls && o._.cls.componentes ? o._.cls.componentes.onsubmit : '',
      [...new Set(arr(o.novos_itens).map(n => n.acao_item))].join(', '),
      b ? b._.n.vars : '', b ? b._.n.uip : '', b ? b._.n.cs : '',
      b ? b._.cx.level : '', b ? b._.cx.score : '', b ? b._.cxp.level : '',
      b && b._.vol.medido ? b._.vol.m12 : '',
      b ? 'Sim' : 'Não'
    ];
  });
  return {
    nome: 'Análise Humana', rows,
    cols: ['Item de hoje', 'sys_id do item de hoje', 'Motivo da revisão',
      'Motivo principal', 'Motivos (categorias)', 'MRVS', 'Custom / macro / widget',
      'Client scripts sem VA Supported', 'onSubmit',
      'Ação prevista no TO BE', 'Variáveis hoje', 'UI policies hoje',
      'Client scripts hoje', 'Complexidade do item', 'Pontuação',
      'Complexidade do processo', 'Chamados em 12 meses', 'Está no mapeamento']
  };
}

/* A fonte do TO CREATE.

   Dois ajustes que o arquivo gerado obriga: o link do item para o variable set
   só resolve **pelo título**, porque os ids foram a zero de propósito; e o
   reaproveitamento é contado aqui mesmo, entre os itens a criar, já que o
   `_.users` do mapeamento fala de outro catálogo. */
function fonteCriar() {
  const c = toCreate();
  const itens = arr(c.itens);
  const vsets = arr(c.variable_sets);
  const porTitulo = new Map(vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const vsetDe = l => porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase()) || null;

  const usos = new Map();
  itens.forEach(i => new Set(arr(i.catalog_variable_sets).map(l => {
    const vs = vsetDe(l); return vs ? vs.internal_name : null;
  }).filter(Boolean)).forEach(k => usos.set(k, (usos.get(k) || 0) + 1)));

  return {
    nome: 'criar-' + S.tobe.srcName.replace(/\.json$/i, ''),
    itens, vsets,
    vset: vsetDe,
    usos: vs => usos.get(vs.internal_name) || 0,
    flows: i => arr(i.flows_relacionados),
    motor: () => '',
    itemById: new Map(),
    abas: [abaAnaliseHumana()]
  };
}

function fonteAsIs() {
  return {
    nome: S.srcName.replace(/\.json$/i, ''),
    itens: S.items,
    vsets: S.vsets,
    vset: l => S.vsetById.get(rid(l.variable_set)) || null,
    usos: vs => (vs._ ? vs._.users.length : 0),
    flows: i => flowsOf(i),
    motor: (i, f) => arr(i.triggered_workflows).indexOf(f) >= 0 ? 'Workflow' : 'Flow Designer',
    itemById: S.itemById,
    abas: []
  };
}

/* =========================================================
   COMPARATIVO

   A planilha de quem precisa explicar o de-para: para cada item de hoje, no
   que ele virou — e o mesmo para cada service offering. Não é a de quem vai
   criar (essa é a do TO CREATE), e por isso entram também os itens que ficam
   como estão e os que esperam análise humana: o de-para só está completo se
   todo item de hoje aparece nele.

   O vínculo de uma oferta com a sua origem é o `sys_id`; quando o levantamento
   veio sem id, é o nome, dentro do mesmo item de origem. Oferta de hoje sem par
   no TO BE saiu do catálogo novo; oferta do TO BE sem par é nova.
   ========================================================= */
const cmpOpcoes = r => arr(r && r.reference_choices).flatMap(b => arr(b.options));
const cmpNome = x => String(x.name || '').trim().toLowerCase();
const cmpId = x => has(x.sys_id) ? String(x.sys_id).toLowerCase() : '';

/* o texto de uma coluna `custom`: lista vira vírgula, objeto vira JSON */
const cmpVal = v => Array.isArray(v) ? v.join(', ')
  : (v && typeof v === 'object' ? JSON.stringify(v) : (v == null ? '' : String(v)));

/* A categoria acima desta, de cima para baixo: "Sistemas e Aplicações > Pedido".
   Serve a uma referência com `parent` aninhado e à entrada de `categorias_novas`,
   que tem o mesmo formato. */
function cmpPai(ref) {
  const nomes = [];
  for (let p = ref && ref.parent; isRef(p); p = p.parent) nomes.unshift(disp(p));
  return nomes.join(' > ');
}

/* as ofertas de um item de hoje contra as dos itens em que ele virou */
function cmpPares(o) {
  const asis = cmpOpcoes(o._.base);
  const usada = new Set(), pares = [], resto = [];

  o._.novos.forEach(n => cmpOpcoes(n).forEach(b => {
    const a = cmpId(b) ? asis.filter(x => cmpId(x) === cmpId(b))[0] : null;
    if (a) { usada.add(a); pares.push({ a, b, n }); } else resto.push({ b, n });
  }));
  resto.forEach(({ b, n }) => {
    const a = asis.filter(x => !usada.has(x) && cmpNome(x) === cmpNome(b))[0] || null;
    if (a) usada.add(a);
    pares.push({ a, b, n });
  });
  asis.filter(x => !usada.has(x)).forEach(a => pares.push({ a, b: null, n: null }));
  return pares;
}

const cmpMudou = (a, b) => [
  cmpNome(a) !== cmpNome(b) ? 'nome' : '',
  disp(a.sla) !== disp(b.sla) ? 'SLA' : '',
  disp(a.support_group) !== disp(b.support_group) ? 'grupo de atribuição' : '',
  disp(a.parent) !== disp(b.parent) ? 'service' : '',
  JSON.stringify(a.custom || {}) !== JSON.stringify(b.custom || {}) ? 'custom' : ''
].filter(Boolean);

/* Monta uma vez por TO BE carregado e pendura em `S.tobe.cmp` e em `n._.cmp`.
   `chaves` são as colunas de `custom` na ordem em que aparecem. */
function cmpPrep() {
  const T = S.tobe;
  if (T.cmp) return T.cmp;

  const cats = new Map();
  arr(T.raw && T.raw.categorias_novas).forEach(c =>
    cats.set(String((c.origem_item || {}).sys_id || '') + '|' + String(c.name || '').trim().toLowerCase(), c));

  const chaves = [], vistas = new Set(), pares = [];
  const origens = T.itens.slice().sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));

  origens.forEach(o => {
    const hum = o.status === 'analise_humana';
    const ps = cmpPares(o);
    ps.forEach(p => {
      p.o = o;
      p.mudou = p.a && p.b ? cmpMudou(p.a, p.b) : [];
      p.sit = hum ? 'Em análise humana' : !p.b ? 'Fora do TO BE' : !p.a ? 'Nova'
        : (p.mudou.length ? 'Alterada' : 'Mantida');
      if (p.b && p.b.custom && typeof p.b.custom === 'object')
        Object.keys(p.b.custom).forEach(k => { if (!vistas.has(k)) { vistas.add(k); chaves.push(k); } });
    });
    pares.push.apply(pares, ps);

    o._.novos.forEach(n => {
      const nome = disp(n.category).trim().toLowerCase();
      const nova = cats.get(String(o.sys_id || '') + '|' + nome);
      n._.cmp = {
        era: o.name || '',
        acao: tbAc(n.acao_item).lbl + ' · ' + tbSt(o.status).lbl,
        pai: (isRef(n.category) && n.category.parent) ? cmpPai(n.category) : cmpPai(nova),
        cat: disp(n.category),
        par: new Map(ps.filter(p => p.n === n && p.b).map(p => [p.b, p]))
      };
    });
  });

  return (T.cmp = { chaves, pares, origens });
}

/* uma linha por item que vai ser: o de-para dos itens */
function abaDeParaItens(C) {
  const rows = [];
  C.origens.forEach(o => {
    const b = o._.base;
    const era = [o.name || '', tbSt(o.status).lbl, o.motivo || '',
      b ? cmpPai(b.category) : '', b ? disp(b.category) : ''];
    const antes = [b ? b._.n.vars : '', b ? b._.n.offer : '', b ? b._.cx.level : ''];

    if (!arr(o._.novos).length) { rows.push(era.concat(['', '', '', ''], antes, ['', '', ''])); return; }
    o._.novos.forEach(n => rows.push(era.concat(
      [n.name || '', n._.cmp.acao, n._.cmp.pai, n._.cmp.cat], antes,
      [n._.vars.length, n._.ofertas.length, n._.cx.level])));
  });
  return {
    nome: 'De-Para Itens', rows,
    cols: ['Item que era', 'Situação no TO BE', 'Motivo', 'Subcategoria que era', 'Categoria que era',
      'Item que vai ser', 'O que acontece', 'Subcategoria que vai ser', 'Categoria que vai ser',
      'Variáveis que era', 'Service Offerings que era', 'Complexidade que era',
      'Variáveis que vai ser', 'Service Offerings que vai ser', 'Complexidade que vai ser'],
    faixa: {
      bandas: [
        { lbl:'Item que era',     ini:0,  fim:4,  s:5 },
        { lbl:'Item que vai ser', ini:5,  fim:8,  s:10 },
        { lbl:'Antes',            ini:9,  fim:11, s:6 },
        { lbl:'Depois',           ini:12, fim:14, s:12 }
      ],
      s: [2,2,2,2,2, 9,9,9,9, 3,3,3, 11,11,11]
    }
  };
}

/* uma linha por par: a service offering de hoje e a que ela virou */
function abaDeParaOfertas(C) {
  const rows = C.pares.map(p => {
    const a = p.a || {}, b = p.b || {};
    return [
      p.o.name || '', disp(a.parent), a.name || '', disp(a.sla), disp(a.support_group),
      p.n ? p.n.name || '' : '', disp(b.parent), b.name || '', disp(b.sla), disp(b.support_group),
      p.sit, p.mudou.join(', ')
    ];
  });
  return {
    nome: 'De-Para Service Offering', rows,
    cols: ['Item que era', 'Service que era', 'Service Offering que era', 'SLA que era', 'Grupo que era',
      'Item que vai ser', 'Service que vai ser', 'Service Offering que vai ser', 'SLA que vai ser', 'Grupo que vai ser',
      'Situação', 'O que mudou'],
    faixa: {
      bandas: [
        { lbl:'Que era',     ini:0, fim:4, s:5 },
        { lbl:'Que vai ser', ini:5, fim:9, s:10 },
        { lbl:'Resultado',   ini:10, fim:11, s:8 }
      ],
      s: [2,2,2,2,2, 9,9,9,9,9, 7,7]
    }
  };
}

/* O formulário do item que vai ser, no layout da planilha da visão geral com
   o que o comparativo acrescenta: de onde veio, a subcategoria, a service
   offering de hoje ao lado da nova, e as colunas `custom` depois dos flows. */
function xlFormComp(n, out, F) {
  const c = n._.cmp;
  const acoes = xlAcoes(n.catalog_ui_policies);
  const elem = arr(n.catalog_variables).map(v => ({ ord: num(v.order), v }))
    .concat(arr(n.catalog_variable_sets).map(l => ({ ord: num(l.order), set: l })))
    .sort((x, y) => x.ord - y.ord);

  const dono = [c.era, c.acao, n.name || '', n.table_name || '', stripHtml(n.short_description),
    stripHtml(n.description), disp(n.sc_catalogs), c.pai, c.cat, disp(n.taxonomy_topic)];
  const nada = new Array(dono.length).fill('');
  const flows = F.flows(n).map(f => f.name).filter(Boolean).join(', ');
  const ofs = xlOfertas(n);
  const K = F.customKeys;
  const vazios = q => new Array(q).fill('');
  const ofertas = cmpOpcoes(n).slice().sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));

  let k = 0;
  const linha = (meio, custom) =>
    out.push((k ? nada : dono).concat(meio, [k++ ? '' : flows], custom || vazios(K.length)));

  ofertas.forEach(b => {
    const p = c.par.get(b) || {};
    linha([disp(b.parent), p.a ? p.a.name || '' : '', b.name || '', p.sit || '', disp(b.sla), disp(b.support_group)]
      .concat(vazios(12)), K.map(key => cmpVal(b.custom && b.custom[key])));
  });

  if (!elem.length && !ofertas.length) { linha(vazios(18)); return; }

  elem.forEach(e => {
    if (e.set) {
      const vs = F.vset(e.set);
      linha(vazios(6).concat(['Variable Set', vs ? vs.internal_name : disp(e.set.variable_set)], vazios(10)));
    } else {
      const v = xlVarCols(e.v, ofs);
      linha(vazios(6).concat([v[0], ''], v.slice(1),
        xlFlags(e.v, acoes.get(e.v.sys_id) || acoes.get(e.v.name))));
    }
  });
}

function fonteComparar() {
  const C = cmpPrep();
  const itens = C.origens.flatMap(o => o._.novos);

  /* o set do novo item se acha pelo id e, quando o TO BE o rebatizou, pelo título */
  const porTitulo = new Map(S.vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const vset = l => S.vsetById.get(rid(l.variable_set))
    || porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase()) || null;

  const usos = new Map(), vsets = new Map();
  itens.forEach(n => new Set(arr(n.catalog_variable_sets).map(vset).filter(Boolean)).forEach(vs => {
    vsets.set(vs.sys_id, vs);
    usos.set(vs.internal_name, (usos.get(vs.internal_name) || 0) + 1);
  }));

  const K = C.chaves;
  const nd = 10;                      // colunas de identidade, antes da oferta
  return {
    nome: 'comparativo-' + S.tobe.srcName.replace(/\.json$/i, ''),
    itens, vsets: [...vsets.values()],
    vset,
    usos: vs => usos.get(vs.internal_name) || 0,
    flows: n => arr(n.flows_relacionados),
    motor: () => '',
    itemById: new Map(),
    semOrdem: true, semRegras: true,
    formItem: xlFormComp, customKeys: K,
    itensCols: ['Item que era', 'O que acontece', 'Item que vai ser', 'Tabela', 'Descrição Resumida',
      'Descrição', 'Catálogo', 'Subcategoria', 'Categoria', 'Taxonomia',
      'Service', 'Service Offering que era', 'Service Offering que vai ser', 'Situação', 'SLA', 'Grupo de Atribuição',
      'Tipo', 'Variable Set', 'Questão', 'Tabela de Ref.', 'Valor Padrão', 'Query',
      'Texto de Exemplo', 'Opções', 'Opções da Referência', 'Obrigatório', 'Visível', 'Apenas Leitura',
      'Flows acionados'].concat(K),
    itensFaixa: {
      bandas: [
        { lbl:'De → Para',         ini:0,  fim:2,  s:10 },
        { lbl:'Estrutura do Item', ini:3,  fim:nd - 1, s:5 },
        { lbl:'Service Offering',  ini:nd, fim:nd + 5, s:8 },
        { lbl:'Variáveis',         ini:nd + 6, fim:nd + 17, s:6 },
        { lbl:'Flows',             ini:nd + 18, fim:nd + 18, s:1 }
      ].concat(K.length ? [{ lbl:'Custom', ini:nd + 19, fim:nd + 18 + K.length, s:12 }] : []),
      s: [9,9,9, 2,2,2,2,2,2,2, 7,7,7,7,7,7, 3,3,3,3,3,3,3,3,3, 4,4,4, 1].concat(K.map(() => 11))
    },
    antes: [abaDeParaItens(C), abaDeParaOfertas(C)],
    abas: []
  };
}

/* ---------- a página ---------- */
function tcTile(lbl, val, sub) {
  return `<div class="tile tb" style="--tc:var(--c-tocreate)">
    <div class="lbl"><span class="dot"></span>${esc(lbl)}</div>
    <div class="val">${fmt(val)}</div>
    <div class="sub">${esc(sub)}</div>
  </div>`;
}

/* O vazio é próprio, e não a tela de escolha do TO BE: aquela se intitula
   "TO BE" e busca a lista da pasta por conta própria, com um re-render que só
   vale para as abas do TO BE — aqui ela ficaria presa em "procurando
   arquivos". E não há arquivo a escolher nesta aba, só uma dependência. */
function tcVazio() {
  return `<div class="page">
    <div class="page-head">
      <h2>TO CREATE</h2>
      <p>Esta aba não lê arquivo nenhum: ela é o TO BE já filtrado e com os
         identificadores em branco. Carregue o TO BE primeiro.</p>
    </div>
    <div class="tb-pick">
      <div class="lib-off">Nenhum arquivo de TO BE carregado — sem ele não há o que criar.</div>
      <div class="drop tb-drop">
        <button class="btn primary" data-act="grupo" data-g="tobe">Ir para o TO BE</button>
      </div>
    </div>
  </div>`;
}

function tocreatePage() {
  const c = toCreate();
  const M = c.metadata, lista = arr(c.itens);
  const porAcao = k => lista.filter(i => i.acao_item === k).length;
  const soma = f => lista.reduce((a, i) => a + f(i), 0);
  const vars = soma(i => arr(i.catalog_variables).length);
  const comLabel = soma(i => arr(i.catalog_variables).filter(v => has(v.conversational_label)).length);

  const fora = arr(M.ignorados);
  const listaFora = fora.length
    ? `<div class="tb-blk"><div class="h">Ficaram de fora &middot; ${itens(fora.length)}</div>
        <div class="tbl-scroll"><table class="tbl">
        <thead><tr><th>Item de hoje</th><th>Motivo</th></tr></thead>
        <tbody>${fora.slice(0, 40).map(x => `<tr>
          <td>${esc(x.name || '(sem nome)')}</td><td>${esc(x.motivo || '—')}</td></tr>`).join('')}
        </tbody></table></div>
        ${fora.length > 40 ? `<div class="empty-sec">e mais ${fmt(fora.length - 40)} — a lista inteira sai na aba <b>Análise Humana</b> do Excel.</div>` : ''}
      </div>`
    : `<div class="tb-blk"><div class="h">Ficaram de fora</div>
        <div class="empty-sec">Nenhum item foi para análise humana neste arquivo — todos os ${itens(S.tobe.T.orig)} mapeados viraram item a criar.</div></div>`;

  return `<div class="tb-bar tc">
      <span class="l">TO CREATE</span>
      <code>${esc(S.tobe.srcName)}</code>
      <span class="m">${itens(lista.length)} a criar &middot; de ${itens(S.tobe.T.orig)} mapeado(s) &middot;
        sobre <b>${esc(S.srcName)}</b></span>
      <button class="btn sm" data-act="tc-xlsx" title="Baixar a planilha do catálogo a criar, no mesmo modelo da visão geral">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
        Exportar para Excel
      </button>
    </div>

    <div class="ov-head"><h2>TO CREATE &middot; visão geral</h2></div>

    <div class="hero tb tc">
      <div class="lbl">Itens de catálogo a criar</div>
      <div class="val">${fmt(lista.length)}</div>
      <div class="meta">de <b>${fmt(S.tobe.T.orig)}</b> itens mapeados &middot;
        <b>${fmt(fora.length)}</b> em análise humana ficaram de fora<br>
        todo identificador vai em branco: os registros ainda não existem</div>
    </div>

    <div class="tiles">
      ${tcTile('Itens novos', porAcao('criar'), 'nascem do desmembramento de um item de hoje')}
      ${tcTile('Itens reescritos', porAcao('alterar'), 'o item de hoje, com o formulário refeito')}
      ${tcTile('Variáveis a montar', vars, fmt(comLabel) + ' com rótulo conversacional')}
      ${tcTile('Variable Sets citados', arr(c.variable_sets).length, 'trazidos do mapeamento junto com o arquivo')}
      ${tcTile('Frases de exemplo', soma(i => arr(i.frases_exemplo).length), 'o que a pessoa diria à Virtual Agent')}
      ${tcTile('Flows a conferir', soma(i => arr(i.flows_relacionados).length), 'gatilhos herdados do item de origem')}
    </div>

    <div class="tb-blk"><div class="h">Como este arquivo foi montado</div>
      <div class="sec-body">${kv([
        ['Fonte do TO BE', esc(M.fonte_to_be), true],
        ['Fonte do mapeamento', esc(M.fonte_mapeamento), true],
        ['Regras aplicadas', arr(M.regras).map(x => esc(x)).join('<br>')]
      ])}</div>
    </div>

    ${listaFora}`;
}

/* =========================================================
   NAVEGAÇÃO EM DOIS NÍVEIS

   Doze abas numa fileira só não se lê. O primeiro nível são quatro seções; o
   segundo, as abas de dentro da seção corrente. `S.view` continua sendo a folha
   — a seção é derivada dela, e não um estado separado que pudesse dessincronizar.

   Para acrescentar uma aba: uma entrada em VIEWS e o nome dela na seção certa
   em GRUPOS. O resto (botão, contador, roteamento) sai de graça.
   ========================================================= */
const VIEWS = {
  overview: { lbl: 'Visão geral',        n: () => null },
  itens:    { lbl: 'Itens de catálogo',  n: () => S.items.length },
  vsets:    { lbl: 'Variable Sets',      n: () => S.vsets.length },
  flows:    { lbl: 'Flows',              n: () => S.flows.length },
  crit:     { lbl: 'User Criteria',      n: () => S.crits.length },
  sla:      { lbl: 'SLA / OLA',          n: () => S.slas.length },
  notif:    { lbl: 'Notificações',       n: () => S.notifs.length },
  rep:      { lbl: 'Reports',            n: () => S.reports.length },
  portal:   { lbl: 'Portais',            n: () => S.portals.length },
  offer:    { lbl: 'Service Offering',   n: () => S.offers.length },
  tables:   { lbl: 'Tabelas',            n: () => S.tableItems.size },
  vol:      { lbl: 'Volume',             n: () => S.items.length },
  conv:     { lbl: 'Conversacional',     n: () => S.totals.convBloq || 0 },
  tobeOv:   { lbl: 'Visão geral',        n: () => null },
  tobeCat:  { lbl: 'Informações do Catálogo', n: () => S.tobe ? S.tobe.T.novos : null },
  tcOv:     { lbl: 'Visão geral',         n: () => null }
};

const GRUPOS = [
  { k: 'overview',   lbl: 'Visão geral',             views: ['overview'] },
  { k: 'catalogo',   lbl: 'Informações do Catálogo', views: ['itens', 'vsets', 'offer', 'flows', 'crit'] },
  { k: 'entorno',    lbl: 'Entorno',                 views: ['sla', 'notif', 'rep', 'portal'] },
  { k: 'estrutural', lbl: 'Estrutural',              views: ['tables', 'vol', 'conv'] },
  /* o TO BE lê outro arquivo e por isso tem cor própria na barra */
  { k: 'tobe',       lbl: 'TO BE',                   views: ['tobeOv', 'tobeCat'], cls: 'tobe' },
  /* o TO CREATE não lê arquivo nenhum: é o TO BE já filtrado e sem ids */
  { k: 'tocreate',   lbl: 'TO CREATE',               views: ['tcOv'], cls: 'tocreate' }
];

const grupoDe = view => (GRUPOS.find(g => g.views.includes(view)) || GRUPOS[0]);

/* Os botões são montados uma vez por arquivo carregado, não a cada render:
   recriá-los tiraria o foco do teclado de quem navega por Tab. Depois disso
   só o estado de seleção muda. */
function buildTabs() {
  $('#tabs').innerHTML = GRUPOS.map(g =>
    `<button class="tab${g.cls ? ' ' + g.cls : ''}" role="tab" data-act="grupo" data-g="${esc(g.k)}" aria-selected="false">
      ${esc(g.lbl)}${g.views.length > 1 && g.k !== 'tobe' ? `<span class="gn">${g.views.length}</span>` : ''}
    </button>`).join('');

  $('#subtabs').innerHTML = GRUPOS.filter(g => g.views.length > 1).map(g =>
    `<div class="subrow${g.cls ? ' ' + g.cls : ''} hide" data-g="${esc(g.k)}">${g.views.map(v => {
      const n = VIEWS[v].n();
      return `<button class="subtab" role="tab" data-act="tab" data-v="${esc(v)}" aria-selected="false">
        ${esc(VIEWS[v].lbl)}${n == null ? '' : `<span class="n">${fmt(n)}</span>`}
      </button>`;
    }).join('')}</div>`).join('');
}

function syncTabs() {
  const g = grupoDe(S.view);
  $('#tabs').querySelectorAll('.tab').forEach(b =>
    b.setAttribute('aria-selected', String(b.dataset.g === g.k)));
  $('#subtabs').querySelectorAll('.subrow').forEach(row =>
    row.classList.toggle('hide', row.dataset.g !== g.k));
  $('#subtabs').classList.toggle('hide', g.views.length < 2);
  $('#subtabs').querySelectorAll('.subtab').forEach(b =>
    b.setAttribute('aria-selected', String(b.dataset.v === S.view)));
  syncSticky();
}

/* trocar de aba, por qualquer caminho — o tile da visão geral também passa aqui */
function irPara(view) {
  if (!VIEWS[view]) return;
  S.view = view;
  S.lastView[grupoDe(view).k] = view;
  S.page = 1;
  S.open.clear();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* clicar na seção volta para a última aba que estava aberta nela */
function irParaGrupo(k) {
  const g = GRUPOS.find(x => x.k === k);
  if (!g) return;
  irPara(S.lastView[k] && g.views.includes(S.lastView[k]) ? S.lastView[k] : g.views[0]);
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
    if (S.padrao === 'fora' && !i._.foraPadrao.length) return false;
    if (S.padrao && S.padrao !== 'fora') {
      const [st, id] = S.padrao.split(':');
      if (!i._.padroes.some(p => p.id === id && p.status === st)) return false;
    }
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
    execs:   (a, b) => b._.execs - a._.execs,
    vol:     (a, b) => (b._.vol.medido - a._.vol.medido) || b._.vol.m12 - a._.vol.m12,
    conv:    (a, b) => (CONV_ORD[a._.conv.veredito] - CONV_ORD[b._.conv.veredito]) || b._.vol.m12 - a._.vol.m12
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

/* A lista de cada aba num lugar só: filtro, ordenação, como desenhar o card e
   o rótulo do contador. Fica fora do render porque "ir para este registro"
   precisa saber em que página ele cai antes de a página ser desenhada. */
function viewData(view) {
  const q = S.q.trim().toLowerCase();
  const pt = (a, b) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

  if (view === 'itens') {
    return { total: S.items.length, list: sortItems(filterItems()), card: i => itemCard(i, q), unit: 'itens' };
  }

  if (view === 'vsets') {
    const list = S.vsets.filter(v => {
      if (q && !v._.blob.includes(q)) return false;
      if (S.vsType === 'multi' && !isMultiRow(v)) return false;
      if (S.vsType === 'single' && isMultiRow(v)) return false;
      return true;
    }).slice().sort({
      usage: (a, b) => b._.users.length - a._.users.length || pt(a.title, b.title),
      name:  (a, b) => pt(a.title, b.title),
      vars:  (a, b) => b._.n.vars - a._.n.vars
    }[S.vsSort]);
    return { total: S.vsets.length, list, card: vsetCard, unit: 'variable sets' };
  }

  if (view === 'flows') {
    const list = S.flows.filter(f => {
      if (q && !f._.blob.includes(q)) return false;
      if (S.flowTable && f.trigger_table !== S.flowTable) return false;
      if (S.flowExec === 'com' && !f._.execs) return false;
      if (S.flowExec === 'sem' && f._.execs) return false;
      if (S.flowLink === 'item' && !f._.cita) return false;
      if (S.flowLink === 'tabela' && f._.cita) return false;
      return true;
    }).slice().sort({
      items: (a, b) => b._.items.length - a._.items.length || pt(a.name, b.name),
      execs: (a, b) => b._.execs - a._.execs,
      name:  (a, b) => pt(a.name, b.name)
    }[S.flowSort]);
    return { total: S.flows.length, list, card: flowCard, unit: 'flows' };
  }

  if (view === 'tobeCat') {
    if (!S.tobe) return { total: 0, list: [], card: tbCard, unit: 'itens' };
    return { total: S.tobe.itens.length, list: tobeFiltrar(), card: tbCard, unit: 'itens' };
  }

  if (view === 'vol') {
    const k = volK();
    const list = S.items.filter(i => {
      if (q && !i._.blob.includes(q)) return false;
      if (S.volMed === 'sim' && !i._.vol.medido) return false;
      if (S.volMed === 'nao' && i._.vol.medido) return false;
      return true;
    }).slice().sort({
      // o não medido vai sempre para o fim: ele não é um zero, é uma lacuna
      vol:   (a, b) => (b._.vol.medido - a._.vol.medido) || b._.vol[k] - a._.vol[k],
      total: (a, b) => (b._.vol.medido - a._.vol.medido) || b._.vol.total - a._.vol.total,
      cx:    (a, b) => b._.cx.score - a._.cx.score,
      conv:  (a, b) => (CONV_ORD[a._.conv.veredito] - CONV_ORD[b._.conv.veredito]) || b._.vol[k] - a._.vol[k],
      name:  (a, b) => pt(a.name, b.name)
    }[S.volSort]);
    return { total: S.items.length, list, card: null, unit: 'itens' };
  }

  if (view === 'conv') {
    const list = S.items.filter(i => {
      const c = i._.conv;
      if (q && !i._.blob.includes(q)) return false;
      if (S.convVer && c.veredito !== S.convVer) return false;
      if (S.convCode && !c.codes.includes(S.convCode)) return false;
      if (S.convForm === 'com' && c.vazio) return false;
      if (S.convForm === 'sem' && !c.vazio) return false;
      return true;
    }).slice().sort({
      vol:    (a, b) => b._.vol.m12 - a._.vol.m12 || pt(a.name, b.name),
      bloq:   (a, b) => b._.conv.bloq.length - a._.conv.bloq.length || b._.vol.m12 - a._.vol.m12,
      avisos: (a, b) => b._.conv.avisos.length - a._.conv.avisos.length || b._.vol.m12 - a._.vol.m12,
      name:   (a, b) => pt(a.name, b.name)
    }[S.convSort]);
    return { total: S.items.length, list, card: convCard, unit: 'itens' };
  }

  if (view === 'sla') {
    const list = S.slas.filter(x => {
      if (q && !x._.blob.includes(q)) return false;
      if (S.slaKind && x._.kind !== S.slaKind) return false;
      if (S.slaTable && x._.table !== S.slaTable) return false;
      if (S.slaActive === 'on' && !isTrue(x.active)) return false;
      if (S.slaActive === 'off' && isTrue(x.active)) return false;
      if (S.slaOff === 'com' && !x._.usaOff) return false;
      if (S.slaOff === 'sem' && x._.usaOff) return false;
      if (S.slaLink === 'item' && !x._.cites.length) return false;
      if (S.slaLink === 'tabela' && x._.cites.length) return false;
      return true;
    }).slice().sort({
      table: (a, b) => pt(a._.table, b._.table) || pt(a.name, b.name),
      name:  (a, b) => pt(a.name, b.name),
      // a duração é um datetime a partir de 1970-01-01, então ordena como texto
      dur:   (a, b) => String(b.duration || '').localeCompare(String(a.duration || '')),
      items: (a, b) => b._.cites.length - a._.cites.length || pt(a.name, b.name)
    }[S.slaSort]);
    return { total: S.slas.length, list, card: slaCard, unit: 'SLA/OLA' };
  }

  if (view === 'notif') {
    const list = S.notifs.filter(x => {
      if (q && !x._.blob.includes(q)) return false;
      if (S.nTable && x._.table !== S.nTable) return false;
      if (S.nGen && x._.gen !== S.nGen) return false;
      if (S.nActive === 'on' && !isTrue(x.active)) return false;
      if (S.nActive === 'off' && isTrue(x.active)) return false;
      if (S.nOff === 'com' && !x._.usaOff) return false;
      if (S.nOff === 'sem' && x._.usaOff) return false;
      if (S.nLink === 'item' && !x._.nInc) return false;
      if (S.nLink === 'exclui' && !x._.nExc) return false;
      if (S.nLink === 'tabela' && x._.cites.length) return false;
      return true;
    }).slice().sort({
      table: (a, b) => pt(a._.table, b._.table) || pt(a.name, b.name),
      name:  (a, b) => pt(a.name, b.name),
      items: (a, b) => b._.cites.length - a._.cites.length || pt(a.name, b.name)
    }[S.nSort]);
    return { total: S.notifs.length, list, card: notifCard, unit: 'notificações' };
  }

  if (view === 'offer') {
    const nomeDoItem = o => (o._.itens[0] || {}).name || '';
    const list = S.offers.filter(o => {
      if (q && !o._.blob.includes(q)) return false;
      if (S.offStat === 'on' && !o._.ativa) return false;
      if (S.offStat === 'off' && (o._.ativa || o._.semStatus)) return false;
      if (S.offSla === 'com' && !o._.sla) return false;
      if (S.offSla === 'sem' && o._.sla) return false;
      if (S.offAprov === 'com' && !o._.aprova) return false;
      if (S.offAprov === 'sem' && o._.aprova) return false;
      return true;
    }).slice().sort({
      item:  (a, b) => pt(nomeDoItem(a), nomeDoItem(b)) || pt(a.name, b.name),
      name:  (a, b) => pt(a.name, b.name),
      grupo: (a, b) => pt(a._.grupo, b._.grupo) || pt(a.name, b.name)
    }[S.offSort]);
    return { total: S.offers.length, list, card: offerCard, unit: 'ofertas' };
  }

  if (view === 'rep') {
    const list = S.reports.filter(x => {
      if (q && !x._.blob.includes(q)) return false;
      if (S.rTable && x._.table !== S.rTable) return false;
      if (S.rType && x.type !== S.rType) return false;
      if (S.rOff === 'com' && !x._.usaOff) return false;
      if (S.rOff === 'sem' && x._.usaOff) return false;
      if (S.rLink === 'item' && !x._.nInc) return false;
      if (S.rLink === 'exclui' && !x._.nExc) return false;
      if (S.rLink === 'tabela' && x._.cites.length) return false;
      return true;
    }).slice().sort({
      table:   (a, b) => pt(a._.table, b._.table) || pt(a.title, b.title),
      name:    (a, b) => pt(a.title, b.title),
      items:   (a, b) => b._.cites.length - a._.cites.length || pt(a.title, b.title),
      updated: (a, b) => String(b.sys_updated_on || '').localeCompare(String(a.sys_updated_on || ''))
    }[S.rSort]);
    return { total: S.reports.length, list, card: repCard, unit: 'reports' };
  }

  const list = S.crits.filter(c => !q
    || (c.name || '').toLowerCase().includes(q)
    || understanding(c.script).toLowerCase().includes(q));
  return { total: S.crits.length, list, card: critCard, unit: 'user criteria' };
}

function render() {
  syncTabs();

  // páginas sem lista paginada: a visão geral do TO BE, a escolha do arquivo,
  // portais e tabelas. O de-para segue pelo caminho comum, com filtros e páginas.
  /* o TO CREATE depende do TO BE: sem ele, manda carregar primeiro */
  if (S.view === 'tcOv') {
    $('#overview').classList.add('hide');
    $('.search').classList.add('hide');
    $('#filters').classList.add('hide');
    $('#list').classList.add('no-filters');
    $('#list').innerHTML = S.tobe ? tocreatePage() : tcVazio();
    $('#pager').innerHTML = '';
    fsig = '';
    return;
  }

  if (S.view === 'tobeOv' || (S.view === 'tobeCat' && !S.tobe)) {
    $('#overview').classList.add('hide');
    // a busca só serve no de-para, que é uma lista; a visão geral não filtra
    $('.search').classList.toggle('hide', S.view === 'tobeOv');
    $('#filters').classList.add('hide');
    $('#list').classList.add('no-filters');
    $('#list').innerHTML = tobePage();
    $('#pager').innerHTML = '';
    fsig = '';
    return;
  }

  if (S.view === 'portal' || S.view === 'tables') {
    $('#overview').classList.add('hide');
    $('.search').classList.remove('hide');
    $('#filters').classList.add('hide');
    $('#list').classList.add('no-filters');
    $('#list').innerHTML = S.view === 'tables' ? tablesPage() : portalPage();
    $('#pager').innerHTML = '';
    fsig = '';
    return;
  }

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

  const d = viewData(S.view);
  const list = d.list, cardFn = d.card, totalN = d.total;

  renderFilters(list.length, totalN, d.unit);
  $('#list').classList.toggle('no-filters', $('#filters').classList.contains('hide'));

  // Volume compara, e comparação se faz em tabela: uma página só, sem cards
  if (S.view === 'vol') {
    $('#list').innerHTML = volPage(list);
    $('#pager').innerHTML = '';
    return;
  }

  const per = S.view === 'crit' ? 9999 : S.per;
  const pages = Math.max(1, Math.ceil(list.length / per));
  if (S.page > pages) S.page = pages;
  const slice = list.slice((S.page - 1) * per, S.page * per);

  if (S.view === 'offer' && !S.offers.length) {
    $('#list').innerHTML = semDados('Service Offering',
      'Nenhum item deste export traz o bloco <code>reference_choices</code> — a lista de ofertas que '
      + 'um campo de referência devolve, com o registro de cada uma. Só aparece em exportações que o incluem; '
      + 'o formato antigo, que trazia só o rótulo da opção dentro da variável, não é mais lido.');
    $('#pager').innerHTML = '';
    return;
  }

  if (S.view === 'conv' && !S.totals.convAvaliados) {
    $('#list').innerHTML = semDados('Conversacional',
      'Este export não traz o bloco <code>conversational</code> nos itens. Gere uma exportação '
      + 'mais recente para esta aba ter o que mostrar.');
    $('#pager').innerHTML = '';
    return;
  }

  const banner = S.view === 'conv' ? convBanner() : '';
  $('#list').innerHTML = slice.length
    ? banner + `<div class="grid">${slice.map(cardFn).join('')}</div>`
    : `<div class="no-res"><div class="big">Nada encontrado</div>Ajuste a busca ou limpe os filtros.</div>`;

  $('#pager').innerHTML = pagerHtml(list.length, S.page, per);
}

function renderAll() {
  fsig = '';
  $('#srcName').textContent = S.srcName + ' · ' + fmt(S.items.length) + ' itens';
  buildTabs();
  render();
}

/* =========================================================
   eventos
   ========================================================= */
/* Leva para um registro em qualquer aba, já aberto e na página certa.
   Os filtros da aba de destino são limpos: sem isso o registro poderia
   estar fora da lista corrente e o clique não levaria a lugar nenhum. */
function gotoRecord(view, id) {
  S.view = view;
  S.lastView[grupoDe(view).k] = view;
  S.q = '';
  $('#q').value = ''; $('#qClear').classList.add('hide');
  if (view === 'itens') { S.cat = ''; S.catalog = ''; S.cx = ''; S.restr = ''; S.padrao = ''; }
  if (view === 'sla')   { S.slaKind = ''; S.slaTable = ''; S.slaActive = ''; S.slaLink = ''; }
  if (view === 'notif') { S.nTable = ''; S.nActive = ''; S.nGen = ''; S.nLink = ''; }
  if (view === 'rep')   { S.rTable = ''; S.rType = ''; S.rLink = ''; }
  if (view === 'conv')  { S.convVer = ''; S.convCode = ''; S.convForm = ''; }

  const per = view === 'crit' ? 9999 : S.per;
  const pos = viewData(view).list.findIndex(x => x.sys_id === id);
  S.page = pos < 0 ? 1 : Math.floor(pos / per) + 1;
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
}

/* O clipboard moderno exige contexto seguro, e abrir o index.html direto do disco
   (file://) não é um — e mesmo em contexto seguro a API pode recusar. Nos dois casos
   cai para o textarea escondido + execCommand. */
function copiarTexto(txt) {
  const velho = () => new Promise((ok, no) => {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta); ta.select();
    let r = false;
    try { r = document.execCommand('copy'); } catch (e) { /* cai no no() */ }
    ta.remove();
    r ? ok() : no();
  });
  if (navigator.clipboard && window.isSecureContext)
    return navigator.clipboard.writeText(txt).catch(velho);
  return velho();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;

  if (act === 'copy') {
    e.stopPropagation();
    navigator.clipboard.writeText(t.dataset.val).then(() => toast('sys_id copiado'), () => toast('Não consegui copiar'));
    return;
  }
  if (act === 'copy-code') {
    e.stopPropagation();
    const pre = t.closest('.codebox').querySelector('pre');
    copiarTexto(pre.textContent).then(() => toast('Código copiado'), () => toast('Não consegui copiar'));
    return;
  }
  if (act === 'var-view') { S.varView = t.dataset.v === 'tabela' ? 'tabela' : 'form'; render(); return; }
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
  if (act === 'tab')   { irPara(t.dataset.v); return; }
  if (act === 'xlsx')     { exportarExcel(fonteAsIs()); return; }
  if (act === 'tc-xlsx')  { exportarExcel(fonteCriar()); return; }
  if (act === 'tb-st' || act === 'tb-ac') {
    const f = act === 'tb-st' ? 'tbStatus' : 'tbAcao';
    S[f] = S[f] === t.dataset.k ? '' : t.dataset.k;
    S.view === 'tobeCat' ? render() : irPara('tobeCat');
    return;
  }
  if (act === 'tb-open')   { usarDaPasta(t.dataset.k, 'tobe'); return; }
  if (act === 'tb-import') { $('#file2').click(); return; }
  if (act === 'tb-create') {
    document.querySelectorAll('#dlgCriar input[type=checkbox]').forEach(c => { c.checked = true; });   // sempre abre tudo ligado
    $('#dlgCriar').showModal();
    return;
  }
  if (act === 'criar-cancela') { $('#dlgCriar').close(); return; }
  if (act === 'criar-ok') {
    const op = {
      manterVset: $('#opVset').checked, manterOfertas: $('#opOfertas').checked,
      manterDisponivel: $('#opDisp').checked, manterNaoDisponivel: $('#opNaoDisp').checked
    };
    $('#dlgCriar').close();
    gerarParaCriar(op);
    return;
  }
  if (act === 'tb-xlsx')   { if (S.tobe) exportarExcel(fonteComparar()); return; }
  if (act === 'tb-clear')  { S.tobe = null; S.tbLib = undefined; S.tbStatus = ''; S.tbAcao = ''; S.tbMotivo = ''; render(); return; }
  if (act === 'tb-mot') {
    S.tbMotivo = S.tbMotivo === t.dataset.k ? '' : t.dataset.k;
    S.tbStatus = '';
    S.view === 'tobeCat' ? render() : irPara('tobeCat');
    return;
  }
  if (act === 'grupo') { irParaGrupo(t.dataset.g); return; }
  if (act === 'goto')     { gotoRecord('itens', t.dataset.id); return; }
  if (act === 'goto-rec') { gotoRecord(t.dataset.v, t.dataset.id); return; }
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
  else if (S.view === 'tobeCat') (S.tobe ? S.tobe.itens : []).forEach(o => S.open.add('tb:' + o.sys_id));
  else S.items.forEach(i => S.open.add(i.sys_id));
  S.openSec.clear();
  S.openSub.clear();
  render();
});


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

/* =========================================================
   biblioteca de arquivos (pasta file/)

   Uma página estática não lista pasta nem grava arquivo — é restrição do
   navegador, não escolha de projeto. Quando a pasta é servida por
   `node server.js`, a tela de abertura mostra o que há em file/ e guarda lá o
   que for importado. Aberta por duplo clique (file://), a página continua
   funcionando pelo seletor e pelo arrastar; só a lista não aparece.

   Nada é guardado no localStorage: o export atual passa de 20 MB e o teto do
   navegador é ~5 MB, então a gravação falhava calada e a página voltava vazia
   sem dizer por quê. Agora ela sempre abre na escolha do arquivo.
   ========================================================= */
let SERVIDO = false;

const tam = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

const quando = iso => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR',
    { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/* as duas pastas: 'file' é o mapeamento (AS IS), 'tobe' é o catálogo novo */
const BUCKET = {
  file: { api: 'api/files', dir: 'file/',       label: 'file/' },
  tobe: { api: 'api/tobe',  dir: 'file-to-be/', label: 'file-to-be/' },
  /* só de escrita: é a saída do botão "Gerar arquivo para criar" */
  create: { api: 'api/tocreate', dir: 'file-to-create/', label: 'file-to-create/' }
};

async function libList(b) {
  const B = BUCKET[b] || BUCKET.file;
  try {
    const r = await fetch(B.api, { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    SERVIDO = true;
    return arr(j.files);
  } catch (e) {
    SERVIDO = false;
    return null;   // null = sem servidor; [] = servidor com a pasta vazia
  }
}

function renderLib(files) {
  const el = $('#lib');
  if (files === null) {
    el.innerHTML = `<div class="lib-off">
      <b>A lista da pasta não está disponível assim.</b>
      Para escolher entre os arquivos já salvos em <code>file/</code> — e para que os
      importados fiquem guardados lá — sirva a pasta com <code>node server.js</code> e abra
      <code>http://localhost:8080</code>. O botão abaixo continua funcionando de qualquer forma.
    </div>`;
    return;
  }
  if (!files.length) {
    el.innerHTML = `<div class="lib-off">A pasta <code>file/</code> está vazia.
      Importe um JSON abaixo — ele fica guardado lá para as próximas vezes.</div>`;
    return;
  }
  el.innerHTML = `<div class="lib-head">${fmt(files.length)} arquivo(s) em <code>file/</code> &middot; mais recente primeiro</div>
    <div class="lib">${files.map(f => `
      <button class="lib-row" data-lib="${esc(f.name)}" title="Abrir ${esc(f.name)}">
        <span class="nm">${esc(f.name)}</span>
        <span class="mt">${esc(quando(f.mtime))}</span>
        <span class="sz">${esc(tam(f.size))}</span>
      </button>`).join('')}</div>`;
}

async function boot() {
  $('#lib').innerHTML = '<div class="lib-off">procurando arquivos…</div>';
  renderLib(await libList('file'));
}

async function usarDaPasta(name, b) {
  const B = BUCKET[b] || BUCKET.file;
  toast('Abrindo ' + name + '…');
  try {
    const r = await fetch(B.dir + encodeURIComponent(name), { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const text = await r.text();
    if (b === 'tobe') { if (ingestToBe(text, name)) render(); }
    else if (ingest(text, name)) show();
  } catch (e) {
    toast('Não consegui abrir ' + name);
  }
}

/* o importado também vai para a pasta, para ir acumulando. O servidor não
   sobrescreve: "mapa.json" vira "mapa (2).json" — a limpeza é manual, de
   propósito. */
async function guardarNaPasta(name, text, b) {
  const B = BUCKET[b] || BUCKET.file;
  if (!SERVIDO) return;
  try {
    const r = await fetch(B.api + '/' + encodeURIComponent(name), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: text
    });
    const j = await r.json().catch(() => ({}));
    toast(r.ok ? 'Guardado em ' + B.label + j.name : 'Não guardei na pasta: ' + (j.error || 'erro'));
  } catch (e) {
    toast('Não consegui guardar na pasta.');
  }
}

function loadFile(file, b) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    const text = r.result;
    if (b === 'tobe') {
      if (!ingestToBe(text, file.name)) return;
      render();
    } else {
      if (!ingest(text, file.name)) return;
      show();
    }
    guardarNaPasta(file.name, text, b);
  };
  r.onerror = () => toast('Não consegui ler o arquivo.');
  r.readAsText(file, 'utf-8');
}

function show() {
  $('#empty').classList.add('hide');
  $('#app').classList.remove('hide');
  renderAll();
  syncSticky();
}

function voltarParaEscolha() {
  $('#app').classList.add('hide');
  $('#empty').classList.remove('hide');
  window.scrollTo({ top: 0 });
  boot();
}

$('#lib').addEventListener('click', e => {
  const b = e.target.closest('[data-lib]');
  if (b) usarDaPasta(b.dataset.lib);
});
$('#pick').addEventListener('click', () => $('#file').click());
$('#reload').addEventListener('click', voltarParaEscolha);
$('#file').addEventListener('change', e => {
  loadFile(e.target.files[0]);
  e.target.value = '';   // permite recarregar o mesmo arquivo depois de editá-lo
});
$('#file2').addEventListener('change', e => {
  loadFile(e.target.files[0], 'tobe');
  e.target.value = '';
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

/* a página sempre abre na escolha do arquivo */
boot();

})();
