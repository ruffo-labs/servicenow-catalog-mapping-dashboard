// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { buildFlows, computeTotals, prepItem, prepVset } from './complexidade';
import { buildRelated } from './entorno';
import { buildOffers } from './ofertas';
import { S } from './state';
import { ErroDeArquivo, arr, has, itens, rid } from './utils';

/* =========================================================
   carregamento / indexação
   ========================================================= */
export function ingest(text, name) {
  let data;
  try { data = JSON.parse(text); }
  catch (e) { throw new ErroDeArquivo('JSON inválido: ' + e.message); }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ErroDeArquivo('Formato inesperado: o JSON precisa ser um objeto com a lista "itens".');
  }
  const items = arr(data.itens ?? data.items ?? data.catalog_items);
  if (!items.length) throw new ErroDeArquivo('Não encontrei a lista "itens" no JSON.');

  S.raw = data;
  S.srcName = name || 'exportacao.json';
  S.view = 'overview'; S.tile = null; S.barOpen.clear(); S.vsType = '';
  S.lastView = { catalogo:'itens', entorno:'sla', estrutural:'tables', tobe:'tobeOv', tocreate:'tcOv' };
  S.tobe = null; S.tbLib = undefined;
  S.tbStatus = ''; S.tbAcao = ''; S.tbCx = ''; S.tbSort = 'vol';
  S.flowTable = ''; S.flowExec = ''; S.flowLink = ''; S.flowSort = 'items';
  S.volWin = 'last_12m'; S.volSort = 'vol'; S.volMed = '';
  S.convVer = ''; S.convCode = ''; S.convForm = ''; S.convSort = 'vol';
  S.slaKind = ''; S.slaTable = ''; S.slaActive = ''; S.slaLink = ''; S.slaSort = 'table';
  S.nTable = ''; S.nActive = ''; S.nGen = ''; S.nLink = ''; S.nSort = 'table';
  S.rTable = ''; S.rType = ''; S.rLink = ''; S.rSort = 'table';
  S.offStat = ''; S.offSla = ''; S.offAprov = ''; S.offSort = 'item';
  S.slaOff = ''; S.nOff = ''; S.rOff = '';
  S.page = 1; S.q = ''; S.cat = ''; S.catalog = ''; S.cx = '';
  S.restr = '';
  S.open.clear(); S.openSec.clear(); S.openSub.clear();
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
