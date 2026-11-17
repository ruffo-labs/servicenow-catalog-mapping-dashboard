// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { S } from './state';

/* =========================================================
   condições codificadas do ServiceNow -> legível
   ========================================================= */
export const OPS = [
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

export function splitOp(tok) {
  let best = null;
  for (const [sym, label, arity] of OPS) {
    const i = tok.indexOf(sym);
    if (i <= 0) continue;
    if (!best || i < best.i || (i === best.i && sym.length > best.sym.length)) best = { i, sym, label, arity };
  }
  if (!best) return { field: tok, op: '', value: '' };
  return { field: tok.slice(0, best.i), op: best.label, value: tok.slice(best.i + best.sym.length), arity: best.arity };
}

export function parseCond(str) {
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

export const HEX32 = /^[0-9a-f]{32}$/i;

/* resolve um sys_id para algo legível, em qualquer entidade conhecida */
export function resolveId(id) {
  if (!HEX32.test(id)) return null;
  const it = S.itemById.get(id);          if (it) return { label: it.name, kind: 'item' };
  const v  = S.varById.get(id);           if (v)  return { label: v.name || v.question_text, kind: 'var' };
  const vs = S.vsetById.get(id);          if (vs) return { label: vs.title, kind: 'vset' };
  const uc = S.critById.get(id);          if (uc) return { label: uc.name, kind: 'crit' };
  return null;
}

export function fieldLabel(f) {
  let name = f.replace(/^IO:/, '');
  const r = resolveId(name);
  if (r) return r.label;
  return name;
}

export function valueLabel(v) {
  if (v === '') return '';
  return v.split(',').map(part => {
    const r = resolveId(part.trim());
    return r ? r.label : part;
  }).join(', ');
}
