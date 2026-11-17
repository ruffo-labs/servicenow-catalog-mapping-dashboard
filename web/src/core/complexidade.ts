// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { S } from './state';
import { arr, disp, has, isRef, isTrue, itens, num, rid, stripHtml, understanding } from './utils';
import { codeLabel, prepVolConv } from './volconv';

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
export const CX = {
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
export function shareFactor(vsetId) {
  const n = (S.vsetUsage.get(vsetId) || []).length || 1;
  if (n <= 1) return 1;
  const pct = n / Math.max(1, S.items.length);
  return pct > 0.6 ? 0.1 : pct > 0.25 ? 0.25 : 0.5;
}

export const isMacroVar = v => !!(isRef(v.macro) || isRef(v.sp_widget));

export const isDynRef   = v => String(v.reference_qual || '').includes('javascript');

export const isAjax     = s => CX.ajaxRe.test(understanding(s.script));

export const r1 = n => Math.round(n * 10) / 10;

export function complexity(i) {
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
export function processo(lista) {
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
export function prepItem(i) {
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

export function flowsOf(i) { return arr(i.triggered_flow_designers).concat(arr(i.triggered_workflows)); }

/* O mesmo flow aparece uma vez por item que o dispara. Aqui ele vira um registro
   só, guardando de quais itens veio.

   Atenção à contagem: o export mede execuções ora com escopo "item" (só as
   daquele item), ora com escopo "table" (todas da tabela). O mesmo flow pode
   então chegar com números diferentes conforme o item. Guardamos o maior como
   total do flow e preservamos a medição de cada item, para a divergência ficar
   visível em vez de virar um número escolhido a esmo. */
export function buildFlows() {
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

export function prepVset(vs) {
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

export function computeTotals() {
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
